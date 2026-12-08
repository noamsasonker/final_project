using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Rivo.Shared;

namespace RivoTcpClient;

class Program
{
    private const string ServerHost = "127.0.0.1";
    private const int ServerPort = 5555;

    private static long _seq = 0;
    private static readonly object _syncLock = new();
    private static readonly Dictionary<string, SocketResponse> _responses = new();
    private static readonly AutoResetEvent _responseSignal = new(false);

    static void Main()
    {
        Console.OutputEncoding = Encoding.UTF8;
        Console.InputEncoding = Encoding.UTF8;
        Console.WriteLine("=== Rivo Encrypted TCP Client ===");

        try
        {
            using TcpClient client = new TcpClient(ServerHost, ServerPort);
            using NetworkStream stream = client.GetStream();

            byte[]? aesKey = PerformKeyExchange(stream);
            if (aesKey == null)
            {
                Console.WriteLine("שגיאה בהחלפת המפתחות או אימות זהות השרת נכשל.");
                return;
            }
            Console.WriteLine("ערוץ מוצפן ומאומת (RSA-2048 + AES-256-GCM) הוקם בהצלחה!");

            if (!PerformLogin(stream, aesKey)) return;

            bool running = true;

            // תהליכון האזנה שמנתב תשובות לפי RequestId ומדפיס התראות NOTIFY בזמן אמת
            new Thread(() =>
            {
                try
                {
                    while (running && client.Connected)
                    {
                        byte[]? packet = SocketProtocol.ReceivePacket(stream);
                        if (packet == null) break;

                        string json = Encoding.UTF8.GetString(CryptoHelper.DecryptAesGcm(packet, aesKey));
                        var resp = JsonSerializer.Deserialize<SocketResponse>(json);
                        if (resp == null) continue;

                        if (resp.Type == "NOTIFY")
                        {
                            Console.WriteLine("\n[התראה בזמן אמת] " + resp.Message);
                            Console.Write("> ");
                        }
                        else if (!string.IsNullOrEmpty(resp.RequestId))
                        {
                            lock (_syncLock) { _responses[resp.RequestId] = resp; }
                            _responseSignal.Set();
                        }
                    }
                }
                catch { }
            }) { IsBackground = true }.Start();

            // תהליכון Keepalive שולח PING כל 45 שניות כדי שהחיבור לא יתנתק מחוסר פעילות
            new Thread(() =>
            {
                while (running && client.Connected)
                {
                    Thread.Sleep(45_000);
                    if (!running || !client.Connected) break;
                    try { SendRequest(stream, aesKey, "PING", ""); } catch { break; }
                }
            }) { IsBackground = true }.Start();

            while (running && client.Connected)
            {
                Console.WriteLine("\n1. בדיקת יתרה | 2. העברת כסף | 3. התנתקות");
                Console.Write("> ");
                string? choice = Console.ReadLine();

                if (choice == "1")
                {
                    var resp = SendAndWait(stream, aesKey, "BALANCE", "");
                    Console.WriteLine(resp?.Message ?? "אין תגובה מהשרת");
                }
                else if (choice == "2")
                {
                    Console.Write("שם משתמש/אימייל של הנמען: ");
                    string recipient = Console.ReadLine() ?? "";
                    Console.Write("סכום (₪): ");
                    if (!decimal.TryParse(Console.ReadLine(), out decimal amount) || amount <= 0)
                    {
                        Console.WriteLine("סכום לא תקין.");
                        continue;
                    }
                    Console.Write("הערה: ");
                    string note = Console.ReadLine() ?? "";
                    string payload = JsonSerializer.Serialize(new { Recipient = recipient, Amount = amount, Note = note });
                    var resp = SendAndWait(stream, aesKey, "TRANSFER", payload);
                    Console.WriteLine(resp?.Message ?? "אין תגובה מהשרת");
                }
                else if (choice == "3")
                {
                    SendRequest(stream, aesKey, "LOGOUT", "");
                    running = false;
                    break;
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("שגיאת תקשורת: " + ex.Message);
        }
    }

    // החלפת מפתחות עם אימות טביעת אצבע SHA-256 (Pinning) נגד MITM
    private static byte[]? PerformKeyExchange(NetworkStream stream)
    {
        byte[]? handshake = SocketProtocol.ReceivePacket(stream);
        if (handshake == null) return null;

        var msg = JsonSerializer.Deserialize<SocketResponse>(Encoding.UTF8.GetString(handshake));
        if (msg == null || msg.Type != "KEY_EXCHANGE") return null;

        byte[] serverPublicKey = Convert.FromBase64String(msg.Data);
        string actualFingerprint = CryptoHelper.GetPublicKeyFingerprint(serverPublicKey);

        // אימות מול טביעת האצבע השמורה (מונע התחזות של תוקף ב-MITM)
        string? expectedFingerprint = Environment.GetEnvironmentVariable("RIVO_SERVER_FINGERPRINT");
        if (!string.IsNullOrWhiteSpace(expectedFingerprint) &&
            !string.Equals(actualFingerprint, expectedFingerprint.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            Console.WriteLine("אזהרת אבטחה: טביעת האצבע של מפתח השרת אינה תואמת!");
            return null;
        }

        using RSA rsa = RSA.Create();
        rsa.ImportSubjectPublicKeyInfo(serverPublicKey, out _);

        byte[] aesKey = RandomNumberGenerator.GetBytes(32);
        SocketProtocol.SendPacket(stream, rsa.Encrypt(aesKey, RSAEncryptionPadding.OaepSHA256));

        byte[]? confirm = SocketProtocol.ReceivePacket(stream);
        if (confirm == null) return null;

        var confirmMsg = JsonSerializer.Deserialize<SocketResponse>(Encoding.UTF8.GetString(CryptoHelper.DecryptAesGcm(confirm, aesKey)));
        return confirmMsg != null && confirmMsg.Success ? aesKey : null;
    }

    private static bool PerformLogin(NetworkStream stream, byte[] aesKey)
    {
        Console.Write("שם משתמש או אימייל: ");
        string username = Console.ReadLine() ?? "";
        Console.Write("סיסמה: ");
        string password = Console.ReadLine() ?? "";

        string reqId = SendRequest(stream, aesKey, "LOGIN", JsonSerializer.Serialize(new { Username = username, Password = password }));
        byte[]? respPacket = SocketProtocol.ReceivePacket(stream);
        if (respPacket == null) return false;

        var resp = JsonSerializer.Deserialize<SocketResponse>(Encoding.UTF8.GetString(CryptoHelper.DecryptAesGcm(respPacket, aesKey)));
        if (resp == null || !resp.Success)
        {
            Console.WriteLine("התחברות נכשלה: " + (resp?.Message ?? "שגיאה"));
            return false;
        }

        Console.WriteLine(resp.Message + " | יתרה: ₪" + resp.Data);
        return true;
    }

    // שולח בקשה מוצפנת עם מספר רצף עולה (Seq) ומזהה ייחודי (RequestId) נגד Replay
    private static string SendRequest(NetworkStream stream, byte[] aesKey, string type, string payload)
    {
        string reqId = Guid.NewGuid().ToString("N");
        long seq = Interlocked.Increment(ref _seq);
        var req = new SocketRequest { Type = type, RequestId = reqId, Seq = seq, Payload = payload };
        byte[] encrypted = CryptoHelper.EncryptAesGcm(SocketProtocol.ToJsonBytes(req), aesKey);
        lock (_syncLock) { SocketProtocol.SendPacket(stream, encrypted); }
        return reqId;
    }

    // שולח בקשה וממתין לתשובה התואמת בדיוק לאותו RequestId ממילון התשובות
    private static SocketResponse? SendAndWait(NetworkStream stream, byte[] aesKey, string type, string payload)
    {
        string reqId = SendRequest(stream, aesKey, type, payload);
        DateTime deadline = DateTime.UtcNow.AddSeconds(5);
        while (DateTime.UtcNow < deadline)
        {
            lock (_syncLock)
            {
                if (_responses.Remove(reqId, out var found)) return found;
            }
            _responseSignal.WaitOne(200);
        }
        return null;
    }
}
