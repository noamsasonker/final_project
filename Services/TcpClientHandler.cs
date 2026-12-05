using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using FinalProject.Data;
using FinalProject.Models;
using Microsoft.EntityFrameworkCore;

namespace FinalProject.Services;

// מחלקה שמטפלת בלקוח TCP יחיד על גבי תהליכון (Thread) נפרד
public class TcpClientHandler
{
    private readonly TcpClient _client;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly TcpWalletServer _server;
    private readonly RSA _serverRsa;
    private readonly object _sendLock = new();

    private NetworkStream? _stream;
    private byte[]? _aesKey;
    private int? _loggedUserId;
    private string _loggedUsername = string.Empty;

    public TcpClientHandler(TcpClient client, IServiceScopeFactory scopeFactory, TcpWalletServer server, RSA serverRsa)
    {
        _client = client;
        _scopeFactory = scopeFactory;
        _server = server;
        _serverRsa = serverRsa;
    }

    public void Start()
    {
        Thread clientThread = new Thread(Run);
        clientThread.IsBackground = true;
        clientThread.Start();
    }

    // הלולאה הראשית שמטפלת בלקוח מרגע החיבור ועד הניתוק
    private void Run()
    {
        try
        {
            _client.ReceiveTimeout = 120_000; // 2 דקות timeout
            _stream = _client.GetStream();

            // שלב 1: החלפת מפתחות (RSA -> AES)
            if (!PerformKeyExchange())
            {
                return;
            }

            // שלב 2: קבלת בקשות מוצפנות בלולאה
            while (_client.Connected)
            {
                byte[]? encryptedPacket = SocketProtocol.ReceivePacket(_stream);
                if (encryptedPacket == null)
                {
                    break;
                }

                byte[] plainBytes = CryptoHelper.DecryptAesGcm(encryptedPacket, _aesKey!);
                string json = Encoding.UTF8.GetString(plainBytes);
                var request = JsonSerializer.Deserialize<SocketRequest>(json);

                if (request == null)
                {
                    SendEncryptedResponse(new SocketResponse
                    {
                        Type = "ERROR",
                        Success = false,
                        Message = "פורמט בקשה לא תקין"
                    });
                    continue;
                }

                bool shouldContinue = HandleRequest(request);
                if (!shouldContinue)
                {
                    break;
                }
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

    // שליחת מפתח RSA ציבורי וקבלת מפתח AES מוצפן מהלקוח
    private bool PerformKeyExchange()
    {
        if (_stream == null) return false;

        byte[] publicKeyBytes = _serverRsa.ExportSubjectPublicKeyInfo();
        string publicKeyBase64 = Convert.ToBase64String(publicKeyBytes);

        var handshakeMsg = new SocketResponse
        {
            Type = "KEY_EXCHANGE",
            Success = true,
            Message = "שלח מפתח AES מוצפן במפתח הציבורי",
            Data = publicKeyBase64
        };

        SocketProtocol.SendPacket(_stream, SocketProtocol.ToJsonBytes(handshakeMsg));

        byte[]? encryptedAesKey = SocketProtocol.ReceivePacket(_stream);
        if (encryptedAesKey == null)
        {
            return false;
        }

        _aesKey = _serverRsa.Decrypt(encryptedAesKey, RSAEncryptionPadding.OaepSHA256);
        if (_aesKey.Length != 32)
        {
            return false;
        }

        SendEncryptedResponse(new SocketResponse
        {
            Type = "OK",
            Success = true,
            Message = "ערוץ מוצפן AES-256 הוקם בהצלחה"
        });

        return true;
    }

    private bool HandleRequest(SocketRequest request)
    {
        string type = (request.Type ?? string.Empty).Trim().ToUpperInvariant();

        if (type == "LOGIN")
        {
            HandleLogin(request);
            return true;
        }
        if (type == "BALANCE")
        {
            HandleBalance(request);
            return true;
        }
        if (type == "TRANSFER")
        {
            HandleTransfer(request);
            return true;
        }
        if (type == "LOGOUT")
        {
            SendEncryptedResponse(new SocketResponse
            {
                Type = "OK",
                RequestId = request.RequestId,
                Success = true,
                Message = "התנתקת בהצלחה"
            });
            return false;
        }

        SendEncryptedResponse(new SocketResponse
        {
            Type = "ERROR",
            RequestId = request.RequestId,
            Success = false,
            Message = "פקודה לא מוכרת: " + type
        });
        return true;
    }

    private void HandleLogin(SocketRequest request)
    {
        try
        {
            using var doc = JsonDocument.Parse(request.Payload);
            string username = doc.RootElement.GetProperty("Username").GetString() ?? "";
            string password = doc.RootElement.GetProperty("Password").GetString() ?? "";

            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var user = db.Users.FirstOrDefault(u => u.Username == username || (u.Email != null && u.Email == username));
            if (user == null || !PasswordHasher.Verify(password, user.Password))
            {
                SendEncryptedResponse(new SocketResponse
                {
                    Type = "ERROR",
                    RequestId = request.RequestId,
                    Success = false,
                    Message = "שם משתמש או סיסמה שגויים"
                });
                return;
            }

            var account = db.WalletAccounts.FirstOrDefault(a => a.UserID == user.UserID);
            if (account == null)
            {
                account = new WalletAccount { UserID = user.UserID, Balance = 0m };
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
        }
        catch
        {
            SendEncryptedResponse(new SocketResponse
            {
                Type = "ERROR",
                RequestId = request.RequestId,
                Success = false,
                Message = "שגיאה בנתוני ההתחברות"
            });
        }
    }

    private void HandleBalance(SocketRequest request)
    {
        if (_loggedUserId == null)
        {
            SendEncryptedResponse(new SocketResponse
            {
                Type = "ERROR",
                RequestId = request.RequestId,
                Success = false,
                Message = "יש להתחבר תחילה"
            });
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

    private void HandleTransfer(SocketRequest request)
    {
        if (_loggedUserId == null)
        {
            SendEncryptedResponse(new SocketResponse
            {
                Type = "ERROR",
                RequestId = request.RequestId,
                Success = false,
                Message = "יש להתחבר תחילה"
            });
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
                SendEncryptedResponse(new SocketResponse
                {
                    Type = "ERROR",
                    RequestId = request.RequestId,
                    Success = false,
                    Message = "סכום ההעברה חייב להיות חיובי"
                });
                return;
            }

            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var recipient = db.Users.FirstOrDefault(u => u.Username == recipientInput || (u.Email != null && u.Email == recipientInput));
            if (recipient == null)
            {
                SendEncryptedResponse(new SocketResponse
                {
                    Type = "ERROR",
                    RequestId = request.RequestId,
                    Success = false,
                    Message = "הנמען לא נמצא במערכת"
                });
                return;
            }

            if (recipient.UserID == _loggedUserId.Value)
            {
                SendEncryptedResponse(new SocketResponse
                {
                    Type = "ERROR",
                    RequestId = request.RequestId,
                    Success = false,
                    Message = "לא ניתן להעביר כסף לעצמך"
                });
                return;
            }

            // ביצוע ההעברה בתוך טרנזקציית מסד נתונים אטומית
            using var tx = db.Database.BeginTransaction();
            var senderAccount = db.WalletAccounts.FirstOrDefault(a => a.UserID == _loggedUserId.Value);
            if (senderAccount == null || !senderAccount.Withdraw(amount))
            {
                SendEncryptedResponse(new SocketResponse
                {
                    Type = "ERROR",
                    RequestId = request.RequestId,
                    Success = false,
                    Message = "יתרה אינה מספיקה להעברה זו"
                });
                return;
            }

            var recipientAccount = db.WalletAccounts.FirstOrDefault(a => a.UserID == recipient.UserID);
            if (recipientAccount == null)
            {
                recipientAccount = new WalletAccount { UserID = recipient.UserID, Balance = 0m };
                db.WalletAccounts.Add(recipientAccount);
            }
            recipientAccount.Deposit(amount);

            string refId = "RIV-" + RandomNumberGenerator.GetInt32(100000, 999999);
            db.WalletTransactions.Add(new WalletTransaction
            {
                UserID = _loggedUserId.Value,
                ReferenceId = refId,
                Title = recipient.Username,
                Category = "העברה אישית",
                Type = "out",
                Amount = amount,
                Status = "completed",
                Source = "סוקט TCP מוצפן",
                Note = string.IsNullOrWhiteSpace(note) ? "ללא הערה" : note
            });

            db.WalletTransactions.Add(new WalletTransaction
            {
                UserID = recipient.UserID,
                ReferenceId = refId,
                Title = _loggedUsername,
                Category = "העברה אישית",
                Type = "in",
                Amount = amount,
                Status = "completed",
                Source = "ארנק Rivo",
                Note = string.IsNullOrWhiteSpace(note) ? "התקבל מ-" + _loggedUsername : note
            });

            db.Notifications.Add(new Notification
            {
                UserID = recipient.UserID,
                Title = "קיבלת תשלום!",
                Description = _loggedUsername + " העביר לך ₪" + amount.ToString("0.00") + " (אסמכתא: " + refId + ")",
                IsUnread = true,
                Type = "transfer"
            });

            db.SaveChanges();
            tx.Commit();

            // שליחת התראה בזמן אמת לנמען אם הוא מחובר בסוקט
            _server.NotifyUser(recipient.UserID, "קיבלת ₪" + amount.ToString("0.00") + " מ-" + _loggedUsername + "! יתרה חדשה: ₪" + recipientAccount.Balance.ToString("0.00"));

            SendEncryptedResponse(new SocketResponse
            {
                Type = "OK",
                RequestId = request.RequestId,
                Success = true,
                Message = "הועברו ₪" + amount.ToString("0.00") + " ל-" + recipient.Username + " (אסמכתא: " + refId + ")",
                Data = senderAccount.Balance.ToString("0.00")
            });
        }
        catch
        {
            SendEncryptedResponse(new SocketResponse
            {
                Type = "ERROR",
                RequestId = request.RequestId,
                Success = false,
                Message = "שגיאה בביצוע ההעברה"
            });
        }
    }

    // שליחת תשובה מוצפנת ללקוח בצורה בטוחה לתהליכונים (Thread-Safe)
    public void SendEncryptedResponse(SocketResponse response)
    {
        if (_stream == null || _aesKey == null || !_client.Connected)
        {
            return;
        }

        lock (_sendLock)
        {
            try
            {
                byte[] plainBytes = SocketProtocol.ToJsonBytes(response);
                byte[] encrypted = CryptoHelper.EncryptAesGcm(plainBytes, _aesKey);
                SocketProtocol.SendPacket(_stream, encrypted);
            }
            catch
            {
                // התעלמות משגיאת שליחה אם הלקוח כבר התנתק
            }
        }
    }

    private void Cleanup()
    {
        if (_loggedUserId != null)
        {
            _server.UnregisterClient(_loggedUserId.Value, this);
        }
        _server.DecrementConnectionCount();
        try { _client.Close(); } catch { }
    }
}
