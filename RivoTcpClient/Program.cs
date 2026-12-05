using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace RivoTcpClient;

// מבנה בקשה ותשובה זהים לפרוטוקול השרת
public class SocketRequest
{
    public string Type { get; set; } = string.Empty;
    public string RequestId { get; set; } = string.Empty;
    public string Payload { get; set; } = string.Empty;
}

public class SocketResponse
{
    public string Type { get; set; } = string.Empty;
    public string RequestId { get; set; } = string.Empty;
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Data { get; set; } = string.Empty;
}

class Program
{
    private const string ServerHost = "127.0.0.1";
    private const int ServerPort = 5555;
    private const int NonceSize = 12;
    private const int TagSize = 16;

    private static readonly object _printLock = new();

    static void Main(string[] args)
    {
        Console.OutputEncoding = Encoding.UTF8;
        Console.InputEncoding = Encoding.UTF8;

        Console.WriteLine("=== Rivo Encrypted TCP Client ===");
        Console.WriteLine("מתחבר לשרת בכתובת " + ServerHost + ":" + ServerPort + "...");

        try
        {
            using TcpClient client = new TcpClient(ServerHost, ServerPort);
            using NetworkStream stream = client.GetStream();

            // שלב 1: החלפת מפתחות RSA -> AES
            byte[]? aesKey = PerformKeyExchange(stream);
            if (aesKey == null)
            {
                Console.WriteLine("שגיאה בהחלפת המפתחות מול השרת.");
                return;
            }

            Console.WriteLine("הערוץ המוצפן (RSA + AES-256-GCM) הוקם בהצלחה!");

            // שלב 2: התחברות המשתמש
            if (!PerformLogin(stream, aesKey))
            {
                return;
            }

            // שלב 3: תהליכון רקע שמאזין להתראות בזמן אמת מהשרת (כגון העברה נכנסת)
            bool running = true;
            AutoResetEvent responseEvent = new AutoResetEvent(false);
            SocketResponse? lastResponse = null;

            Thread listenerThread = new Thread(() =>
            {
                try
                {
                    while (running && client.Connected)
                    {
                        byte[]? encryptedPacket = ReceivePacket(stream);
                        if (encryptedPacket == null)
                        {
                            break;
                        }

                        byte[] plainBytes = DecryptAesGcm(encryptedPacket, aesKey);
                        string json = Encoding.UTF8.GetString(plainBytes);
                        var resp = JsonSerializer.Deserialize<SocketResponse>(json);
                        if (resp == null) continue;

                        if (resp.Type == "NOTIFY")
                        {
                            lock (_printLock)
                            {
                                Console.WriteLine();
                                Console.WriteLine("[התראה בזמן אמת] " + resp.Message);
                                Console.Write("> ");
                            }
                        }
                        else
                        {
                            lastResponse = resp;
                            responseEvent.Set();
                        }
                    }
                }
                catch
                {
                    // הסוקט נסגר
                }
            });
            listenerThread.IsBackground = true;
            listenerThread.Start();

            // שלב 4: תפריט פעולות למשתמש
            while (running && client.Connected)
            {
                Console.WriteLine();
                Console.WriteLine("בחר פעולה:");
                Console.WriteLine("1. בדיקת יתרה");
                Console.WriteLine("2. העברת כסף למשתמש אחר");
                Console.WriteLine("3. התנתקות ויציאה");
                Console.Write("> ");

                string? choice = Console.ReadLine();
                if (choice == "1")
                {
                    SendEncryptedRequest(stream, aesKey, new SocketRequest
                    {
                        Type = "BALANCE",
                        RequestId = Guid.NewGuid().ToString("N")
                    });
                    if (responseEvent.WaitOne(5000) && lastResponse != null)
                    {
                        Console.WriteLine(lastResponse.Message);
                    }
                }
                else if (choice == "2")
                {
                    Console.Write("שם משתמש או אימייל של הנמען: ");
                    string recipient = Console.ReadLine() ?? "";
                    Console.Write("סכום להעברה (₪): ");
                    string amountText = Console.ReadLine() ?? "0";
                    Console.Write("הערה (אופציונלי): ");
                    string note = Console.ReadLine() ?? "";

                    if (!decimal.TryParse(amountText, out decimal amount) || amount <= 0)
                    {
                        Console.WriteLine("סכום לא תקין.");
                        continue;
                    }

                    string payload = JsonSerializer.Serialize(new
                    {
                        Recipient = recipient,
                        Amount = amount,
                        Note = note
                    });

                    SendEncryptedRequest(stream, aesKey, new SocketRequest
                    {
                        Type = "TRANSFER",
                        RequestId = Guid.NewGuid().ToString("N"),
                        Payload = payload
                    });

                    if (responseEvent.WaitOne(5000) && lastResponse != null)
                    {
                        Console.WriteLine(lastResponse.Message);
                    }
                }
                else if (choice == "3")
                {
                    SendEncryptedRequest(stream, aesKey, new SocketRequest
                    {
                        Type = "LOGOUT",
                        RequestId = Guid.NewGuid().ToString("N")
                    });
                    running = false;
                    break;
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("שגיאת תקשורת מול השרת: " + ex.Message);
        }
    }

    private static byte[]? PerformKeyExchange(NetworkStream stream)
    {
        byte[]? handshakeBytes = ReceivePacket(stream);
        if (handshakeBytes == null) return null;

        string json = Encoding.UTF8.GetString(handshakeBytes);
        var msg = JsonSerializer.Deserialize<SocketResponse>(json);
        if (msg == null || msg.Type != "KEY_EXCHANGE") return null;

        byte[] serverPublicKey = Convert.FromBase64String(msg.Data);
        using RSA rsa = RSA.Create();
        rsa.ImportSubjectPublicKeyInfo(serverPublicKey, out _);

        byte[] aesKey = RandomNumberGenerator.GetBytes(32);
        byte[] encryptedAesKey = rsa.Encrypt(aesKey, RSAEncryptionPadding.OaepSHA256);
        SendPacket(stream, encryptedAesKey);

        byte[]? confirmPacket = ReceivePacket(stream);
        if (confirmPacket == null) return null;

        byte[] confirmPlain = DecryptAesGcm(confirmPacket, aesKey);
        var confirmMsg = JsonSerializer.Deserialize<SocketResponse>(Encoding.UTF8.GetString(confirmPlain));
        if (confirmMsg == null || !confirmMsg.Success) return null;

        return aesKey;
    }

    private static bool PerformLogin(NetworkStream stream, byte[] aesKey)
    {
        Console.Write("שם משתמש או אימייל: ");
        string username = Console.ReadLine() ?? "";
        Console.Write("סיסמה: ");
        string password = Console.ReadLine() ?? "";

        string payload = JsonSerializer.Serialize(new { Username = username, Password = password });
        SendEncryptedRequest(stream, aesKey, new SocketRequest
        {
            Type = "LOGIN",
            RequestId = Guid.NewGuid().ToString("N"),
            Payload = payload
        });

        byte[]? respPacket = ReceivePacket(stream);
        if (respPacket == null) return false;

        byte[] plain = DecryptAesGcm(respPacket, aesKey);
        var resp = JsonSerializer.Deserialize<SocketResponse>(Encoding.UTF8.GetString(plain));
        if (resp == null || !resp.Success)
        {
            Console.WriteLine("התחברות נכשלה: " + (resp?.Message ?? "שגיאה לא ידועה"));
            return false;
        }

        Console.WriteLine(resp.Message + " | יתרה נוכחית: ₪" + resp.Data);
        return true;
    }

    private static void SendEncryptedRequest(NetworkStream stream, byte[] aesKey, SocketRequest req)
    {
        byte[] plain = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(req));
        byte[] encrypted = EncryptAesGcm(plain, aesKey);
        SendPacket(stream, encrypted);
    }

    private static void SendPacket(NetworkStream stream, byte[] payload)
    {
        byte[] lengthBytes = BitConverter.GetBytes(payload.Length);
        if (BitConverter.IsLittleEndian) Array.Reverse(lengthBytes);
        stream.Write(lengthBytes, 0, 4);
        stream.Write(payload, 0, payload.Length);
        stream.Flush();
    }

    private static byte[]? ReceivePacket(NetworkStream stream)
    {
        byte[]? lenBytes = ReadExactBytes(stream, 4);
        if (lenBytes == null) return null;
        if (BitConverter.IsLittleEndian) Array.Reverse(lenBytes);
        int length = BitConverter.ToInt32(lenBytes, 0);
        if (length <= 0 || length > 65536) return null;
        return ReadExactBytes(stream, length);
    }

    private static byte[]? ReadExactBytes(NetworkStream stream, int count)
    {
        byte[] buffer = new byte[count];
        int totalRead = 0;
        while (totalRead < count)
        {
            int bytesRead = stream.Read(buffer, totalRead, count - totalRead);
            if (bytesRead == 0) return null;
            totalRead += bytesRead;
        }
        return buffer;
    }

    private static byte[] EncryptAesGcm(byte[] plaintext, byte[] aesKey)
    {
        byte[] nonce = RandomNumberGenerator.GetBytes(NonceSize);
        byte[] ciphertext = new byte[plaintext.Length];
        byte[] tag = new byte[TagSize];
        using var aes = new AesGcm(aesKey, TagSize);
        aes.Encrypt(nonce, plaintext, ciphertext, tag);
        byte[] result = new byte[NonceSize + TagSize + ciphertext.Length];
        Buffer.BlockCopy(nonce, 0, result, 0, NonceSize);
        Buffer.BlockCopy(tag, 0, result, NonceSize, TagSize);
        Buffer.BlockCopy(ciphertext, 0, result, NonceSize + TagSize, ciphertext.Length);
        return result;
    }

    private static byte[] DecryptAesGcm(byte[] encryptedPacket, byte[] aesKey)
    {
        byte[] nonce = new byte[NonceSize];
        byte[] tag = new byte[TagSize];
        int cipherLength = encryptedPacket.Length - NonceSize - TagSize;
        byte[] ciphertext = new byte[cipherLength];
        byte[] plaintext = new byte[cipherLength];
        Buffer.BlockCopy(encryptedPacket, 0, nonce, 0, NonceSize);
        Buffer.BlockCopy(encryptedPacket, NonceSize, tag, 0, TagSize);
        Buffer.BlockCopy(encryptedPacket, NonceSize + TagSize, ciphertext, 0, cipherLength);
        using var aes = new AesGcm(aesKey, TagSize);
        aes.Decrypt(nonce, ciphertext, tag, plaintext);
        return plaintext;
    }
}
