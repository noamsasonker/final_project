using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using Microsoft.Extensions.Caching.Memory;
using Rivo.Shared;

namespace FinalProject.Services;

// שרת סוקטים ישיר (TcpListener) בפורט 5555 עם מפתח RSA קבוע ותהליכון לכל לקוח
public class TcpWalletServer : BackgroundService
{
    public const int Port = 5555;
    private const int MaxConnections = 50;
    private const string RsaKeyFile = "rsa_key.xml";

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IMemoryCache _cache;
    private readonly ILogger<TcpWalletServer> _logger;
    private readonly RSA _serverRsa;

    private TcpListener? _listener;
    private int _activeConnections = 0;

    private readonly Dictionary<int, TcpClientHandler> _connectedClients = new();
    private readonly object _clientsLock = new();

    public TcpWalletServer(IServiceScopeFactory scopeFactory, IMemoryCache cache, ILogger<TcpWalletServer> logger)
    {
        _scopeFactory = scopeFactory;
        _cache = cache;
        _logger = logger;
        _serverRsa = LoadOrCreateRsaKey();
    }

    // טעינת מפתח RSA קבוע מקובץ מקומי (מוחרג מ-Git) לצורך הגנה מ-MITM
    private RSA LoadOrCreateRsaKey()
    {
        RSA rsa = RSA.Create(2048);
        if (File.Exists(RsaKeyFile))
        {
            rsa.FromXmlString(File.ReadAllText(RsaKeyFile));
        }
        else
        {
            File.WriteAllText(RsaKeyFile, rsa.ToXmlString(true));
        }
        string fp = CryptoHelper.GetPublicKeyFingerprint(rsa.ExportSubjectPublicKeyInfo());
        _logger.LogInformation("TCP RSA Public Key Fingerprint (SHA-256): {Fingerprint}", fp);
        return rsa;
    }

    /// <summary>
    /// מפעילה את לולאת ההאזנה לחיבורים נכנסים על גבי תהליכון רקע נפרד
    /// </summary>
    protected override Task ExecuteAsync(CancellationToken stoppingToken)
    {
        Thread serverThread = new Thread(() => RunAcceptLoop(stoppingToken)) { IsBackground = true };
        serverThread.Start();
        return Task.CompletedTask;
    }

    // מאזינה לחיבורי TCP נכנסים, מגבילה לעד 50 לקוחות במקביל (Interlocked) ומקצה Thread לכל לקוח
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

                var handler = new TcpClientHandler(client, _scopeFactory, _cache, this, _serverRsa);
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

    // רישום לקוח מחובר וניתוק חיבור קודם של אותו משתמש (טיפול בהתחברות כפולה)
    public void RegisterClient(int userId, TcpClientHandler handler)
    {
        TcpClientHandler? oldHandler = null;
        lock (_clientsLock)
        {
            if (_connectedClients.TryGetValue(userId, out var existing) && existing != handler)
            {
                oldHandler = existing;
            }
            _connectedClients[userId] = handler;
        }
        oldHandler?.ForceDisconnect("התחברות חדשה מלקוח אחר בוצעה בחשבון זה");
    }

    /// <summary>
    /// מסירה לקוח שהתנתק מאוסף הלקוחות הפעילים בצורה מסונכרנת (lock)
    /// </summary>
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

    public void DecrementConnectionCount() => Interlocked.Decrement(ref _activeConnections);

    /// <summary>
    /// דוחפת התראה בזמן אמת (NOTIFY) למשתמש מחובר ב-TCP כשמתקבלת עבורו העברת כסף
    /// </summary>
    public void NotifyUser(int userId, string message)
    {
        TcpClientHandler? target = null;
        lock (_clientsLock)
        {
            _connectedClients.TryGetValue(userId, out target);
        }

        target?.SendEncryptedResponse(new SocketResponse
        {
            Type = "NOTIFY",
            Success = true,
            Message = message
        });
    }
}
