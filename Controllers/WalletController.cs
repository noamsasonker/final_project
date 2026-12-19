using System.Security.Cryptography;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FinalProject.Data;
using FinalProject.DTOs;
using FinalProject.Models;
using FinalProject.Services;

namespace FinalProject.Controllers;

[ApiController]
[Route("api/wallet")]
public class WalletController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ITokenService _tokenService;
    private readonly TcpWalletServer _tcpServer;

    public WalletController(AppDbContext context, ITokenService tokenService, TcpWalletServer tcpServer)
    {
        _context = context;
        _tokenService = tokenService;
        _tcpServer = tcpServer;
    }

    /// <summary>
    /// מחזיר את סשן המשתמש המאומת מתוך כותרת ה-Authorization (נבדק בזיכרון השרת)
    /// </summary>
    private UserSession? GetSession()
    {
        string authHeader = Request.Headers["Authorization"].ToString();
        return _tokenService.ValidateToken(authHeader);
    }

    private async Task<WalletAccount> GetOrCreateAccountAsync(int userId)
    {
        var account = await _context.WalletAccounts.FirstOrDefaultAsync(a => a.UserID == userId);
        if (account == null)
        {
            account = new WalletAccount { UserID = userId };
            _context.WalletAccounts.Add(account);
            await _context.SaveChangesAsync();
        }
        return account;
    }

    private async Task<User?> FindRegisteredUserAsync(int? userId, string? nameOrQuery, string? email, string? phone)
    {
        if (userId.HasValue && userId.Value > 0)
        {
            var byId = await _context.Users.FirstOrDefaultAsync(u => u.UserID == userId.Value);
            if (byId != null) return byId;
        }

        if (!string.IsNullOrWhiteSpace(email))
        {
            string cleanEmail = email.Trim().ToLowerInvariant();
            var byEmail = await _context.Users.FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == cleanEmail);
            if (byEmail != null) return byEmail;
        }

        if (!string.IsNullOrWhiteSpace(phone))
        {
            string cleanPhone = phone.Trim();
            var byPhone = await _context.Users.FirstOrDefaultAsync(u => u.Phone != null && u.Phone == cleanPhone);
            if (byPhone != null) return byPhone;
        }

        if (!string.IsNullOrWhiteSpace(nameOrQuery))
        {
            string q = nameOrQuery.Trim();
            string qLower = q.ToLowerInvariant();
            return await _context.Users.FirstOrDefaultAsync(u =>
                u.Username.ToLower() == qLower ||
                (u.Email != null && u.Email.ToLower() == qLower) ||
                (u.Phone != null && u.Phone == q));
        }

        return null;
    }

    // שליפת כל נתוני הארנק של המשתמש מהמסד
    [HttpGet]
    public async Task<IActionResult> GetWalletData()
    {
        var session = GetSession();
        if (session == null)
        {
            return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });
        }

        var account = await GetOrCreateAccountAsync(session.UserID);
        var contacts = await _context.Contacts.Where(c => c.UserID == session.UserID).OrderByDescending(c => c.Id).ToListAsync();
        var transactions = await _context.WalletTransactions.Where(t => t.UserID == session.UserID).OrderByDescending(t => t.Id).ToListAsync();
        var cards = await _context.CreditCards.Where(c => c.UserID == session.UserID).OrderBy(c => c.Id).ToListAsync();
        var banks = await _context.BankAccounts.Where(b => b.UserID == session.UserID).OrderBy(b => b.Id).ToListAsync();
        var goals = await _context.SavingsGoals.Where(g => g.UserID == session.UserID).OrderBy(g => g.Id).ToListAsync();
        var notifications = await _context.Notifications.Where(n => n.UserID == session.UserID).OrderByDescending(n => n.Id).ToListAsync();
        var requests = await _context.MoneyRequests
            .Where(r => r.UserID == session.UserID || r.RecipientUserID == session.UserID)
            .OrderByDescending(r => r.Id)
            .Select(r => new
            {
                r.Id,
                r.ReferenceId,
                r.Kind,
                r.UserID,
                r.SenderName,
                r.RecipientUserID,
                r.RecipientName,
                r.Amount,
                r.Note,
                r.Status,
                r.CreatedAt,
                r.RespondedAt,
                direction = r.RecipientUserID == session.UserID ? "incoming" : "outgoing"
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            balance = account.Balance,
            contacts,
            transactions,
            cards,
            banks,
            goals,
            notifications,
            requests
        });
    }

    // חיפוש משתמשים רשומים ב-Rivo (לצורך הוספת איש קשר מאומת או שליחת בקשה/העברה)
    [HttpGet("users/search")]
    public async Task<IActionResult> SearchRegisteredUsers([FromQuery] string q = "")
    {
        var session = GetSession();
        if (session == null)
        {
            return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });
        }

        string query = (q ?? "").Trim().ToLowerInvariant();
        var usersQuery = _context.Users.Where(u => u.UserID != session.UserID);

        if (!string.IsNullOrEmpty(query))
        {
            usersQuery = usersQuery.Where(u =>
                u.Username.ToLower().Contains(query) ||
                (u.Email != null && u.Email.ToLower().Contains(query)) ||
                (u.Phone != null && u.Phone.Contains(query)));
        }

        var users = await usersQuery
            .OrderBy(u => u.Username)
            .Take(10)
            .Select(u => new
            {
                userId = u.UserID,
                username = u.Username,
                phone = u.Phone ?? "",
                email = u.Email ?? ""
            })
            .ToListAsync();

        return Ok(new { success = true, users });
    }

    // העברת כסף אמיתית בין משתמשים בתוך טרנזקציית מסד נתונים
    [HttpPost("transfer")]
    public async Task<IActionResult> Transfer([FromBody] TransferRequest request)
    {
        var session = GetSession();
        if (session == null)
        {
            return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });
        }

        if (request.Amount <= 0)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "סכום ההעברה לא תקין" });
        }

        // חיוב חייב להתבצע רק מתוך יתרת הארנק כדי שלא ייווצר כסף יש מאין
        if (!string.Equals(request.Source, "wallet", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "העברה נתמכת רק מתוך יתרת הארנק הדיגיטלי" });
        }

        // חיפוש הנמען במערכת לפני ביצוע החיוב כדי לוודא שהמשתמש אמיתי
        var recipientUser = await FindRegisteredUserAsync(null, request.RecipientName, request.RecipientEmail, request.RecipientPhone);
        if (recipientUser == null)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "הנמען לא נמצא כמשתמש רשום ב-Rivo" });
        }
        if (recipientUser.UserID == session.UserID)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "לא ניתן להעביר כסף לעצמך" });
        }

        var senderAccount = await GetOrCreateAccountAsync(session.UserID);
        if (senderAccount.Balance < request.Amount)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "יתרת הארנק אינה מספיקה להעברה זו" });
        }

        string refId = "RIV-" + RandomNumberGenerator.GetInt32(100000, 999999);
        string noteText = string.IsNullOrWhiteSpace(request.Note) ? "ללא הערה" : request.Note.Trim();
        string sourceLabel = request.Source == "wallet" ? "ארנק דיגיטלי" : request.Source;

        // יצירת העברה שממתינה לאישור המקבל (הכסף יעבור רק כשהמקבל יאשר)
        var transferReq = new MoneyRequest
        {
            UserID = session.UserID,
            SenderName = session.Username,
            RecipientUserID = recipientUser.UserID,
            RecipientName = recipientUser.Username,
            ReferenceId = refId,
            Kind = "transfer",
            Amount = request.Amount,
            Note = noteText,
            Status = "pending"
        };
        _context.MoneyRequests.Add(transferReq);

        var senderNotif = new Notification
        {
            UserID = session.UserID,
            Title = "העברה ממתינה לאישור",
            Description = "נשלחה העברה ע\"ס ₪" + request.Amount.ToString("0.00") + " ל" + recipientUser.Username + " (ממתין לאישורו). אסמכתא: " + refId,
            IsUnread = false,
            Type = "transfer"
        };
        _context.Notifications.Add(senderNotif);

        _context.Notifications.Add(new Notification
        {
            UserID = recipientUser.UserID,
            Title = "קיבלת העברה שממתינה לאישורך!",
            Description = session.Username + " שלח לך ₪" + request.Amount.ToString("0.00") + ". היכנס לבקשות ואישורים כדי לאשר.",
            IsUnread = true,
            Type = "transfer"
        });

        await _context.SaveChangesAsync();
        _tcpServer.NotifyUser(recipientUser.UserID, session.Username + " שלח לך ₪" + request.Amount.ToString("0.00") + " — ממתין לאישורך!");

        return Ok(new
        {
            success = true,
            pending = true,
            balance = senderAccount.Balance,
            moneyRequest = transferReq,
            transaction = new { referenceId = refId, createdAt = transferReq.CreatedAt, source = sourceLabel },
            notification = senderNotif
        });
    }

    // הפקדת כסף לארנק
    [HttpPost("deposit")]
    public async Task<IActionResult> Deposit([FromBody] DepositRequest request)
    {
        var session = GetSession();
        if (session == null)
        {
            return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });
        }

        var account = await GetOrCreateAccountAsync(session.UserID);
        if (!account.Deposit(request.Amount))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "סכום הפקדה לא תקין" });
        }

        string refId = "DEP-" + RandomNumberGenerator.GetInt32(100000, 999999);
        var tx = new WalletTransaction
        {
            UserID = session.UserID,
            ReferenceId = refId,
            Title = "הפקדה לארנק",
            Category = "הפקדה",
            Type = "in",
            Amount = request.Amount,
            Status = "completed",
            Source = request.Source,
            Note = "טעינת יתרה בארנק"
        };
        _context.WalletTransactions.Add(tx);

        var notif = new Notification
        {
            UserID = session.UserID,
            Title = "יתרת הארנק עודכנה",
            Description = "הפקדת ₪" + request.Amount.ToString("0.00") + " בהצלחה לארנק שלך.",
            IsUnread = true,
            Type = "deposit"
        };
        _context.Notifications.Add(notif);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            balance = account.Balance,
            transaction = tx,
            notification = notif
        });
    }

    // שליחת בקשת תשלום אמיתית למשתמש רשום במערכת
    [HttpPost("request")]
    public async Task<IActionResult> RequestPayment([FromBody] PaymentRequestDto request)
    {
        var session = GetSession();
        if (session == null)
        {
            return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });
        }

        if (request.Amount <= 0)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "סכום הבקשה לא תקין" });
        }

        var recipientUser = await FindRegisteredUserAsync(request.RecipientUserId, request.RecipientName, request.RecipientEmail, request.RecipientPhone);
        if (recipientUser == null)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "המשתמש לא נמצא במערכת Rivo. ניתן לשלוח בקשת תשלום רק למשתמש רשום." });
        }
        if (recipientUser.UserID == session.UserID)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "לא ניתן לשלוח בקשת תשלום לעצמך" });
        }

        string refId = "REQ-" + RandomNumberGenerator.GetInt32(100000, 999999);
        string noteText = string.IsNullOrWhiteSpace(request.Note) ? "בקשת תשלום" : request.Note.Trim();

        var moneyReq = new MoneyRequest
        {
            UserID = session.UserID,
            SenderName = session.Username,
            RecipientUserID = recipientUser.UserID,
            RecipientName = recipientUser.Username,
            ReferenceId = refId,
            Amount = request.Amount,
            Note = noteText,
            Status = "pending"
        };
        _context.MoneyRequests.Add(moneyReq);

        // התראה למבקש + התראה לנמען שאמור לאשר/לשלם
        var senderNotif = new Notification
        {
            UserID = session.UserID,
            Title = "בקשת תשלום נשלחה",
            Description = "נשלחה בקשה ע\"ס ₪" + request.Amount.ToString("0.00") + " ל" + recipientUser.Username + " (אסמכתא: " + refId + ")",
            IsUnread = false,
            Type = "request"
        };
        _context.Notifications.Add(senderNotif);

        _context.Notifications.Add(new Notification
        {
            UserID = recipientUser.UserID,
            Title = "קיבלת בקשת תשלום!",
            Description = session.Username + " מבקש ממך ₪" + request.Amount.ToString("0.00") + " (" + noteText + ")",
            IsUnread = true,
            Type = "request"
        });

        await _context.SaveChangesAsync();
        _tcpServer.NotifyUser(recipientUser.UserID, session.Username + " שלח לך בקשת תשלום ע\"ס ₪" + request.Amount.ToString("0.00"));

        return Ok(new
        {
            success = true,
            moneyRequest = moneyReq,
            notification = senderNotif
        });
    }

    // אישור ותשלום בקשת כסף שהתקבלה (עובר בתוך טרנזקציית DB)
    [HttpPost("requests/{id:int}/pay")]
    public async Task<IActionResult> PayMoneyRequest(int id)
    {
        var session = GetSession();
        if (session == null)
        {
            return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });
        }

        await using var dbTx = await _context.Database.BeginTransactionAsync();

        var moneyReq = await _context.MoneyRequests.FirstOrDefaultAsync(r => r.Id == id && r.RecipientUserID == session.UserID);
        if (moneyReq == null)
        {
            return NotFound(new ApiResponse { Success = false, Message = "הבקשה לא נמצאה" });
        }
        if (moneyReq.Status != "pending")
        {
            return BadRequest(new ApiResponse { Success = false, Message = "לא ניתן לאשר בקשה שכבר טופלה" });
        }

        bool isTransfer = string.Equals(moneyReq.Kind, "transfer", StringComparison.OrdinalIgnoreCase);
        int payerId = isTransfer ? moneyReq.UserID : session.UserID;
        int receiverId = isTransfer ? session.UserID : moneyReq.UserID;

        var payerAccount = await GetOrCreateAccountAsync(payerId);
        if (!payerAccount.Withdraw(moneyReq.Amount))
        {
            string msg = isTransfer ? "יתרת השולח אינה מספיקה להשלמת ההעברה" : "יתרת הארנק אינה מספיקה לתשלום הבקשה";
            return BadRequest(new ApiResponse { Success = false, Message = msg });
        }

        var receiverAccount = await GetOrCreateAccountAsync(receiverId);
        receiverAccount.Deposit(moneyReq.Amount);

        moneyReq.Status = "paid";
        moneyReq.RespondedAt = DateTime.UtcNow;

        _context.WalletTransactions.Add(new WalletTransaction
        {
            UserID = payerId,
            ReferenceId = moneyReq.ReferenceId,
            Title = isTransfer ? moneyReq.RecipientName : moneyReq.SenderName,
            Category = isTransfer ? "העברה שאושרה" : "תשלום בקשה",
            Type = "out",
            Amount = moneyReq.Amount,
            Status = "completed",
            Source = "ארנק דיגיטלי",
            Note = moneyReq.Note
        });

        _context.WalletTransactions.Add(new WalletTransaction
        {
            UserID = receiverId,
            ReferenceId = moneyReq.ReferenceId,
            Title = isTransfer ? moneyReq.SenderName : moneyReq.RecipientName,
            Category = isTransfer ? "העברה שהתקבלה" : "בקשה ששולמה",
            Type = "in",
            Amount = moneyReq.Amount,
            Status = "completed",
            Source = "ארנק Rivo",
            Note = moneyReq.Note
        });

        _context.Notifications.Add(new Notification
        {
            UserID = moneyReq.UserID,
            Title = isTransfer ? "ההעברה אושרה והועברה!" : "בקשת התשלום שולמה!",
            Description = session.Username + (isTransfer ? " אישר/ה את קבלת ההעברה ע\"ס ₪" : " שילם/ה את בקשתך ע\"ס ₪") + moneyReq.Amount.ToString("0.00"),
            IsUnread = true,
            Type = "transfer"
        });

        try
        {
            await _context.SaveChangesAsync();
            await dbTx.CommitAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict(new ApiResponse { Success = false, Message = "בוצעה פעולה מקבילה על החשבון, נסה שנית" });
        }

        _tcpServer.NotifyUser(moneyReq.UserID, session.Username + (isTransfer ? " אישר/ה את ההעברה של ₪" : " שילם/ה את בקשת התשלום שלך (₪") + moneyReq.Amount.ToString("0.00") + "!");

        decimal myBalance = isTransfer ? receiverAccount.Balance : payerAccount.Balance;
        return Ok(new { success = true, balance = myBalance, moneyRequest = moneyReq });
    }

    // דחיית בקשת תשלום שהתקבלה
    [HttpPost("requests/{id:int}/decline")]
    public async Task<IActionResult> DeclineMoneyRequest(int id)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var moneyReq = await _context.MoneyRequests.FirstOrDefaultAsync(r => r.Id == id && r.RecipientUserID == session.UserID);
        if (moneyReq == null) return NotFound(new ApiResponse { Success = false, Message = "בקשת התשלום לא נמצאה" });
        if (moneyReq.Status != "pending") return BadRequest(new ApiResponse { Success = false, Message = "הבקשה כבר טופלה" });

        moneyReq.Status = "declined";
        moneyReq.RespondedAt = DateTime.UtcNow;

        _context.Notifications.Add(new Notification
        {
            UserID = moneyReq.UserID,
            Title = "בקשת תשלום נדחתה",
            Description = session.Username + " דחה את בקשת התשלום ע\"ס ₪" + moneyReq.Amount.ToString("0.00"),
            IsUnread = true,
            Type = "request"
        });

        await _context.SaveChangesAsync();
        return Ok(new { success = true, moneyRequest = moneyReq });
    }

    // ביטול בקשת תשלום שנשלחה
    [HttpPost("requests/{id:int}/cancel")]
    public async Task<IActionResult> CancelMoneyRequest(int id)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var moneyReq = await _context.MoneyRequests.FirstOrDefaultAsync(r => r.Id == id && r.UserID == session.UserID);
        if (moneyReq == null) return NotFound(new ApiResponse { Success = false, Message = "בקשת התשלום לא נמצאה" });
        if (moneyReq.Status != "pending") return BadRequest(new ApiResponse { Success = false, Message = "לא ניתן לבטל בקשה שכבר טופלה" });

        moneyReq.Status = "cancelled";
        moneyReq.RespondedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(new { success = true, moneyRequest = moneyReq });
    }

    // הוספת איש קשר מאומת (חייב להיות משתמש רשום במערכת)
    [HttpPost("contacts")]
    public async Task<IActionResult> AddContact([FromBody] AddContactRequest request)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var targetUser = await FindRegisteredUserAsync(request.TargetUserId, request.Name, request.Email, request.Phone);
        if (targetUser == null)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "לא נמצא משתמש רשום ב-Rivo עם הפרטים האלו. ניתן להוסיף רק משתמשים קיימים." });
        }
        if (targetUser.UserID == session.UserID)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "לא ניתן להוסיף את עצמך כאיש קשר" });
        }

        bool alreadyExists = await _context.Contacts.AnyAsync(c =>
            c.UserID == session.UserID && c.Name.ToLower() == targetUser.Username.ToLower());
        if (alreadyExists)
        {
            return BadRequest(new ApiResponse { Success = false, Message = targetUser.Username + " כבר נמצא ברשימת אנשי הקשר שלך" });
        }

        var contact = new Contact
        {
            UserID = session.UserID,
            Name = targetUser.Username,
            Phone = string.IsNullOrWhiteSpace(targetUser.Phone) ? "משתמש Rivo" : targetUser.Phone,
            Email = targetUser.Email
        };

        _context.Contacts.Add(contact);
        await _context.SaveChangesAsync();

        return Ok(new { success = true, contact });
    }

    // מחיקת איש קשר
    [HttpDelete("contacts/{id:int}")]
    public async Task<IActionResult> DeleteContact(int id)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var contact = await _context.Contacts.FirstOrDefaultAsync(c => c.Id == id && c.UserID == session.UserID);
        if (contact == null) return NotFound(new ApiResponse { Success = false, Message = "איש הקשר לא נמצא" });

        _context.Contacts.Remove(contact);
        await _context.SaveChangesAsync();

        return Ok(new { success = true });
    }

    // הוספת כרטיס אשראי
    [HttpPost("cards")]
    public async Task<IActionResult> AddCard([FromBody] AddCardRequest request)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var card = new CreditCard
        {
            UserID = session.UserID,
            HolderName = request.HolderName.Trim(),
            LastDigits = request.LastDigits.Trim(),
            Expiry = request.Expiry.Trim(),
            Brand = request.Brand.Trim(),
            Name = "כרטיס " + request.Brand.Trim(),
            IsFrozen = false,
            BgGradient = "linear-gradient(135deg, #0d9488 0%, #0284c7 100%)"
        };

        _context.CreditCards.Add(card);
        await _context.SaveChangesAsync();

        return Ok(new { success = true, card });
    }

    // הקפאה/הפשרה של כרטיס
    [HttpPost("cards/{id:int}/toggle-freeze")]
    public async Task<IActionResult> ToggleCardFreeze(int id)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var card = await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == id && c.UserID == session.UserID);
        if (card == null) return NotFound(new ApiResponse { Success = false, Message = "הכרטיס לא נמצא" });

        card.ToggleFreeze();
        await _context.SaveChangesAsync();

        return Ok(new { success = true, card });
    }

    // חיבור חשבון בנק
    [HttpPost("banks")]
    public async Task<IActionResult> AddBank([FromBody] AddBankRequest request)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        string cleanAcc = request.AccountNumber.Trim();
        string last4 = cleanAcc.Length >= 4 ? cleanAcc.Substring(cleanAcc.Length - 4) : cleanAcc;

        var bank = new BankAccount
        {
            UserID = session.UserID,
            BankName = request.BankName.Trim(),
            Branch = request.Branch.Trim(),
            AccountMasked = "•••• " + last4,
            HolderName = request.HolderName.Trim(),
            IsVerified = true
        };

        _context.BankAccounts.Add(bank);
        await _context.SaveChangesAsync();

        return Ok(new { success = true, bank });
    }

    // יצירת יעד חיסכון חדש
    [HttpPost("goals")]
    public async Task<IActionResult> AddGoal([FromBody] AddGoalRequest request)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        await using var dbTx = await _context.Database.BeginTransactionAsync();
        var account = await GetOrCreateAccountAsync(session.UserID);

        if (request.InitialAmount > 0 && !account.Withdraw(request.InitialAmount))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "יתרת הארנק אינה מספיקה לסכום הפתיחה" });
        }

        var goal = new SavingsGoal
        {
            UserID = session.UserID,
            Title = request.Title.Trim(),
            TargetAmount = request.TargetAmount,
            Icon = "🎯"
        };
        if (request.InitialAmount > 0) goal.AddFunds(request.InitialAmount);

        _context.SavingsGoals.Add(goal);
        await _context.SaveChangesAsync();
        await dbTx.CommitAsync();

        return Ok(new { success = true, goal, balance = account.Balance });
    }

    // הפקדה ליעד חיסכון מתוך יתרת הארנק
    [HttpPost("goals/{id:int}/deposit")]
    public async Task<IActionResult> DepositToGoal(int id, [FromBody] DepositToGoalRequest request)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        await using var dbTx = await _context.Database.BeginTransactionAsync();
        var account = await GetOrCreateAccountAsync(session.UserID);
        var goal = await _context.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id && g.UserID == session.UserID);

        if (goal == null) return NotFound(new ApiResponse { Success = false, Message = "היעד לא נמצא" });
        if (!account.Withdraw(request.Amount)) return BadRequest(new ApiResponse { Success = false, Message = "יתרת הארנק אינה מספיקה" });

        goal.AddFunds(request.Amount);

        var tx = new WalletTransaction
        {
            UserID = session.UserID,
            ReferenceId = "GOAL-" + RandomNumberGenerator.GetInt32(100000, 999999),
            Title = "הפקדה ליעד: " + goal.Title,
            Category = "חיסכון",
            Type = "out",
            Amount = request.Amount,
            Status = "completed",
            Source = "ארנק Rivo",
            Note = "העברה לקופת חיסכון"
        };
        _context.WalletTransactions.Add(tx);

        await _context.SaveChangesAsync();
        await dbTx.CommitAsync();

        return Ok(new { success = true, goal, balance = account.Balance, transaction = tx });
    }

    // סימון כל ההתראות כנקראו
    [HttpPost("notifications/read-all")]
    public async Task<IActionResult> MarkAllNotificationsRead()
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var list = await _context.Notifications.Where(n => n.UserID == session.UserID && n.IsUnread).ToListAsync();
        foreach (var n in list)
        {
            n.MarkAsRead();
        }
        await _context.SaveChangesAsync();

        return Ok(new { success = true });
    }
}
