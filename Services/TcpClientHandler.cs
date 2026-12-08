using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using FinalProject.Data;
using FinalProject.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Rivo.Shared;

namespace FinalProject.Services;

// מטפל בלקוח TCP יחיד על גבי תהליכון נפרד עם הגנת Brute-Force, Replay וניתוק כפול
public class TcpClientHandler
{
    private const int MaxLoginFailures = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    private readonly TcpClient _client;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IMemoryCache _cache;
    private readonly TcpWalletServer _server;
    private readonly RSA _serverRsa;
    private readonly object _sendLock = new();

    private NetworkStream? _stream;
    private byte[]? _aesKey;
    private int? _loggedUserId;
    private string _loggedUsername = string.Empty;
    private long _lastSeq = 0;
    private readonly HashSet<string> _seenRequestIds = new();

    public TcpClientHandler(TcpClient client, IServiceScopeFactory scopeFactory, IMemoryCache cache, TcpWalletServer server, RSA serverRsa)
    {
        _client = client;
        _scopeFactory = scopeFactory;
        _cache = cache;
        _server = server;
        _serverRsa = serverRsa;
    }

    /// <summary>
    /// מפעילה תהליכון (Thread) עצמאי לטיפול בלקוח זה כדי לא לתקוע לקוחות אחרים
    /// </summary>
    public void Start() => new Thread(Run) { IsBackground = true }.Start();

    // מנתקת חיבור קיים של אותו משתמש בעת התחברות כפולה
    public void ForceDisconnect(string reason)
    {
        SendEncryptedResponse(new SocketResponse { Type = "ERROR", Success = false, Message = reason });
        try { _client.Close(); } catch { }
    }

    // הלולאה הראשית של הלקוח: החלפת מפתחות, פענוח בקשות, הגנת Replay וניתוב לפעולה המתאימה
    private void Run()
    {
        try
        {
            _client.ReceiveTimeout = 120_000;
            _stream = _client.GetStream();

            if (!PerformKeyExchange()) return;

            while (_client.Connected)
            {
                byte[]? encryptedPacket = SocketProtocol.ReceivePacket(_stream);
                if (encryptedPacket == null) break;

                byte[] plainBytes = CryptoHelper.DecryptAesGcm(encryptedPacket, _aesKey!);
                var request = JsonSerializer.Deserialize<SocketRequest>(Encoding.UTF8.GetString(plainBytes));
                if (request == null) continue;

                // הגנה מפני Replay: בדיקת מספר רצף עולה ומזהה בקשה ייחודי
                if (request.Seq <= _lastSeq || string.IsNullOrWhiteSpace(request.RequestId) || !_seenRequestIds.Add(request.RequestId))
                {
                    SendEncryptedResponse(new SocketResponse
                    {
                        Type = "ERROR",
                        RequestId = request.RequestId,
                        Success = false,
                        Message = "בקשה כפולה או לא תקינה נדחתה (Replay Protection)"
                    });
                    continue;
                }
                _lastSeq = request.Seq;

                if (!HandleRequest(request)) break;
            }
        }
        catch (Exception)
        {
            // ניתוק פתאומי או שגיאת רשת - לא מפיל את השרת
        }
        finally
        {
            Cleanup();
        }
    }

    /// <summary>
    /// שלב החלפת המפתחות: השרת שולח מפתח RSA ציבורי, והלקוח מחזיר מפתח AES-256 מוצפן ב-RSA
    /// </summary>
    private bool PerformKeyExchange()
    {
        if (_stream == null) return false;

        string publicKeyBase64 = Convert.ToBase64String(_serverRsa.ExportSubjectPublicKeyInfo());
        SocketProtocol.SendPacket(_stream, SocketProtocol.ToJsonBytes(new SocketResponse
        {
            Type = "KEY_EXCHANGE",
            Success = true,
            Message = "שלח מפתח AES מוצפן במפתח הציבורי",
            Data = publicKeyBase64
        }));

        byte[]? encryptedAesKey = SocketProtocol.ReceivePacket(_stream);
        if (encryptedAesKey == null) return false;

        _aesKey = _serverRsa.Decrypt(encryptedAesKey, RSAEncryptionPadding.OaepSHA256);
        if (_aesKey.Length != 32) return false;

        SendEncryptedResponse(new SocketResponse { Type = "OK", Success = true, Message = "ערוץ מוצפן AES-256 הוקם בהצלחה" });
        return true;
    }

    private bool HandleRequest(SocketRequest request)
    {
        string type = (request.Type ?? string.Empty).Trim().ToUpperInvariant();
        if (type == "PING")
        {
            SendEncryptedResponse(new SocketResponse { Type = "PONG", RequestId = request.RequestId, Success = true });
            return true;
        }
        if (type == "LOGIN") return HandleLogin(request);
        if (type == "BALANCE") { HandleBalance(request); return true; }
        if (type == "TRANSFER") { HandleTransfer(request); return true; }
        if (type == "LOGOUT")
        {
            SendEncryptedResponse(new SocketResponse { Type = "OK", RequestId = request.RequestId, Success = true, Message = "התנתקת בהצלחה" });
            return false;
        }

        SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "פקודה לא מוכרת" });
        return true;
    }

    /// <summary>
    /// מאמתת התחברות ב-TCP עם מונה כישלונות ונעילה ל-15 דקות (הגנה מ-Brute Force)
    /// </summary>
    private bool HandleLogin(SocketRequest request)
    {
        try
        {
            using var doc = JsonDocument.Parse(request.Payload);
            string username = (doc.RootElement.GetProperty("Username").GetString() ?? "").Trim();
            string password = doc.RootElement.GetProperty("Password").GetString() ?? "";
            string failKey = "login_fail_user_" + username.ToLowerInvariant();

            if (_cache.Get<int>(failKey) >= MaxLoginFailures)
            {
                SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "המשתמש נעול ל-15 דקות עקב ניסיונות כושלים" });
                return false;
            }

            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = db.Users.FirstOrDefault(u => u.Username == username || (u.Email != null && u.Email == username));

            if (user == null || !PasswordHasher.Verify(password, user.Password))
            {
                int fails = _cache.Get<int>(failKey) + 1;
                _cache.Set(failKey, fails, LockoutDuration);
                Thread.Sleep(1000);

                SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "שם משתמש או סיסמה שגויים" });
                return fails < MaxLoginFailures;
            }

            _cache.Remove(failKey);
            var account = db.WalletAccounts.FirstOrDefault(a => a.UserID == user.UserID);
            if (account == null)
            {
                account = new WalletAccount { UserID = user.UserID };
                db.WalletAccounts.Add(account);
                db.SaveChanges();
            }

            _loggedUserId = user.UserID;
            _loggedUsername = user.Username;
            _server.RegisterClient(user.UserID, this);

            SendEncryptedResponse(new SocketResponse
            {
                Type = "OK",
                RequestId = request.RequestId,
                Success = true,
                Message = "התחברת בהצלחה, " + user.Username,
                Data = account.Balance.ToString("0.00")
            });
            return true;
        }
        catch
        {
            SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "שגיאה בנתוני ההתחברות" });
            return true;
        }
    }

    private void HandleBalance(SocketRequest request)
    {
        if (_loggedUserId == null)
        {
            SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "יש להתחבר תחילה" });
            return;
        }

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var account = db.WalletAccounts.FirstOrDefault(a => a.UserID == _loggedUserId.Value);
        decimal balance = account != null ? account.Balance : 0m;

        SendEncryptedResponse(new SocketResponse
        {
            Type = "BALANCE",
            RequestId = request.RequestId,
            Success = true,
            Message = "יתרה נוכחית: ₪" + balance.ToString("0.00"),
            Data = balance.ToString("0.00")
        });
    }

    /// <summary>
    /// מבצעת העברת כסף ב-TCP בתוך טרנזקציית DB אטומית ושולחת התראת NOTIFY לנמען
    /// </summary>
    private void HandleTransfer(SocketRequest request)
    {
        if (_loggedUserId == null)
        {
            SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "יש להתחבר תחילה" });
            return;
        }

        try
        {
            using var doc = JsonDocument.Parse(request.Payload);
            string recipientInput = (doc.RootElement.GetProperty("Recipient").GetString() ?? "").Trim();
            decimal amount = doc.RootElement.GetProperty("Amount").GetDecimal();
            string note = doc.RootElement.TryGetProperty("Note", out var nProp) ? (nProp.GetString() ?? "") : "";

            if (amount <= 0)
            {
                SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "סכום לא תקין" });
                return;
            }

            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var recipient = db.Users.FirstOrDefault(u => u.Username == recipientInput || (u.Email != null && u.Email == recipientInput));

            if (recipient == null || recipient.UserID == _loggedUserId.Value)
            {
                SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "נמען לא תקין" });
                return;
            }

            using var tx = db.Database.BeginTransaction();
            var senderAccount = db.WalletAccounts.FirstOrDefault(a => a.UserID == _loggedUserId.Value);
            if (senderAccount == null || !senderAccount.Withdraw(amount))
            {
                SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "יתרה אינה מספיקה" });
                return;
            }

            var recipientAccount = db.WalletAccounts.FirstOrDefault(a => a.UserID == recipient.UserID);
            if (recipientAccount == null)
            {
                recipientAccount = new WalletAccount { UserID = recipient.UserID };
                db.WalletAccounts.Add(recipientAccount);
            }
            recipientAccount.Deposit(amount);

            string refId = "RIV-" + RandomNumberGenerator.GetInt32(100000, 999999);
            db.WalletTransactions.Add(new WalletTransaction { UserID = _loggedUserId.Value, ReferenceId = refId, Title = recipient.Username, Category = "העברה אישית", Type = "out", Amount = amount, Source = "סוקט TCP מוצפן", Note = string.IsNullOrWhiteSpace(note) ? "ללא הערה" : note });
            db.WalletTransactions.Add(new WalletTransaction { UserID = recipient.UserID, ReferenceId = refId, Title = _loggedUsername, Category = "העברה אישית", Type = "in", Amount = amount, Source = "ארנק Rivo", Note = string.IsNullOrWhiteSpace(note) ? "התקבל מ-" + _loggedUsername : note });
            db.Notifications.Add(new Notification { UserID = recipient.UserID, Title = "קיבלת תשלום!", Description = _loggedUsername + " העביר לך ₪" + amount.ToString("0.00"), Type = "transfer" });

            db.SaveChanges();
            tx.Commit();

            _server.NotifyUser(recipient.UserID, "קיבלת ₪" + amount.ToString("0.00") + " מ-" + _loggedUsername + "! יתרה חדשה: ₪" + recipientAccount.Balance.ToString("0.00"));
            SendEncryptedResponse(new SocketResponse { Type = "OK", RequestId = request.RequestId, Success = true, Message = "הועברו ₪" + amount.ToString("0.00") + " ל-" + recipient.Username, Data = senderAccount.Balance.ToString("0.00") });
        }
        catch (DbUpdateConcurrencyException)
        {
            SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "בוצעה פעולה מקבילה, נסה שנית" });
        }
        catch
        {
            SendEncryptedResponse(new SocketResponse { Type = "ERROR", RequestId = request.RequestId, Success = false, Message = "שגיאה בביצוע ההעברה" });
        }
    }

    public void SendEncryptedResponse(SocketResponse response)
    {
        if (_stream == null || _aesKey == null || !_client.Connected) return;

        lock (_sendLock)
        {
            try
            {
                byte[] encrypted = CryptoHelper.EncryptAesGcm(SocketProtocol.ToJsonBytes(response), _aesKey);
                SocketProtocol.SendPacket(_stream, encrypted);
            }
            catch { }
        }
    }

    private void Cleanup()
    {
        if (_loggedUserId != null) _server.UnregisterClient(_loggedUserId.Value, this);
        _server.DecrementConnectionCount();
        try { _client.Close(); } catch { }
    }
}
