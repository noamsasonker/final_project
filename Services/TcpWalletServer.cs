using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;

namespace FinalProject.Services;

// שרת סוקטים ישיר (TcpListener) שרץ במקביל לשרת האתר ומאזין בפורט 5555
public class TcpWalletServer : BackgroundService
{
    public const int Port = 5555;
    private const int MaxConnections = 50;

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<TcpWalletServer> _logger;
    private readonly RSA _serverRsa;

    private TcpListener? _listener;
    private int _activeConnections = 0;

    // מילון ששומר את הלקוחות המחוברים כרגע לפי מזהה משתמש, עם lock לגישה מקבילית בטוחה
    private readonly Dictionary<int, TcpClientHandler> _connectedClients = new();
    private readonly object _clientsLock = new();

    public TcpWalletServer(IServiceScopeFactory scopeFactory, ILogger<TcpWalletServer> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
        _serverRsa = RSA.Create(2048);
    }

    protected override Task ExecuteAsync(CancellationToken stoppingToken)
    {
        Thread serverThread = new Thread(() => RunAcceptLoop(stoppingToken));
        serverThread.IsBackground = true;
        serverThread.Start();
        return Task.CompletedTask;
    }

    private void RunAcceptLoop(CancellationToken stoppingToken)
    {
        try
        {
            _listener = new TcpListener(IPAddress.Any, Port);
            _listener.Start();
            _logger.LogInformation("TCP Encrypted Wallet Server listening on port {Port}", Port);

            while (!stoppingToken.IsCancellationRequested)
            {
                if (!_listener.Pending())
                {
                    Thread.Sleep(50);
                    continue;
                }

                TcpClient client = _listener.AcceptTcpClient();
                if (Interlocked.Increment(ref _activeConnections) > MaxConnections)
                {
                    Interlocked.Decrement(ref _activeConnections);
                    try { client.Close(); } catch { }
                    continue;
                }

                var handler = new TcpClientHandler(client, _scopeFactory, this, _serverRsa);
                handler.Start();
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning("TCP Server stopped: {Message}", ex.Message);
        }
        finally
        {
            try { _listener?.Stop(); } catch { }
        }
    }

    public void RegisterClient(int userId, TcpClientHandler handler)
    {
        lock (_clientsLock)
        {
            _connectedClients[userId] = handler;
        }
    }

    public void UnregisterClient(int userId, TcpClientHandler handler)
    {
        lock (_clientsLock)
        {
            if (_connectedClients.TryGetValue(userId, out var existing) && existing == handler)
            {
                _connectedClients.Remove(userId);
            }
        }
    }

    public void DecrementConnectionCount()
    {
        Interlocked.Decrement(ref _activeConnections);
    }

    // שליחת התראה בזמן אמת ללקוח המחובר דרך סוקט TCP
    public void NotifyUser(int userId, string message)
    {
        TcpClientHandler? target = null;
        lock (_clientsLock)
        {
            _connectedClients.TryGetValue(userId, out target);
        }

        if (target != null)
        {
            target.SendEncryptedResponse(new SocketResponse
            {
                Type = "NOTIFY",
                Success = true,
                Message = message
            });
        }
    }
}
