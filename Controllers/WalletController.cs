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

        return Ok(new
        {
            success = true,
            balance = account.Balance,
            contacts,
            transactions,
            cards,
            banks,
            goals,
            notifications
        });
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

        await using var dbTx = await _context.Database.BeginTransactionAsync();

        var senderAccount = await GetOrCreateAccountAsync(session.UserID);
        if (!senderAccount.Withdraw(request.Amount))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "יתרת הארנק אינה מספיקה להעברה זו" });
        }

        string refId = "RIV-" + RandomNumberGenerator.GetInt32(100000, 999999);
        string noteText = string.IsNullOrWhiteSpace(request.Note) ? "ללא הערה" : request.Note.Trim();
        string sourceLabel = request.Source == "wallet" ? "ארנק דיגיטלי" : request.Source;

        var senderTx = new WalletTransaction
        {
            UserID = session.UserID,
            ReferenceId = refId,
            Title = request.RecipientName.Trim(),
            Category = "העברה אישית",
            Type = "out",
            Amount = request.Amount,
            Status = "completed",
            Source = sourceLabel,
            Note = noteText
        };
        _context.WalletTransactions.Add(senderTx);

        var senderNotif = new Notification
        {
            UserID = session.UserID,
            Title = "העברה בוצעה בהצלחה",
            Description = "העברת ₪" + request.Amount.ToString("0.00") + " ל" + request.RecipientName + ". אסמכתא: " + refId,
            IsUnread = true,
            Type = "transfer"
        };
        _context.Notifications.Add(senderNotif);

        // חיפוש הנמען במערכת לצורך זיכוי אמיתי של חשבונו
        User? recipientUser = null;
        if (!string.IsNullOrWhiteSpace(request.RecipientEmail))
        {
            string cleanEmail = request.RecipientEmail.Trim().ToLowerInvariant();
            recipientUser = await _context.Users.FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == cleanEmail);
        }
        if (recipientUser == null && !string.IsNullOrWhiteSpace(request.RecipientName))
        {
            string cleanName = request.RecipientName.Trim();
            recipientUser = await _context.Users.FirstOrDefaultAsync(u => u.Username == cleanName);
        }

        if (recipientUser != null && recipientUser.UserID != session.UserID)
        {
            var recipientAccount = await GetOrCreateAccountAsync(recipientUser.UserID);
            recipientAccount.Deposit(request.Amount);

            _context.WalletTransactions.Add(new WalletTransaction
            {
                UserID = recipientUser.UserID,
                ReferenceId = refId,
                Title = session.Username,
                Category = "העברה אישית",
                Type = "in",
                Amount = request.Amount,
                Status = "completed",
                Source = "ארנק Rivo",
                Note = noteText
            });

            _context.Notifications.Add(new Notification
            {
                UserID = recipientUser.UserID,
                Title = "קיבלת תשלום!",
                Description = session.Username + " העביר לך ₪" + request.Amount.ToString("0.00") + ". אסמכתא: " + refId,
                IsUnread = true,
                Type = "transfer"
            });
        }

        try
        {
            await _context.SaveChangesAsync();
            await dbTx.CommitAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict(new ApiResponse { Success = false, Message = "בוצעה פעולה מקבילה על החשבון, נסה שנית" });
        }

        if (recipientUser != null && recipientUser.UserID != session.UserID)
        {
            _tcpServer.NotifyUser(recipientUser.UserID, "קיבלת ₪" + request.Amount.ToString("0.00") + " מ-" + session.Username + "!");
        }

        return Ok(new
        {
            success = true,
            balance = senderAccount.Balance,
            transaction = senderTx,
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

    // שליחת בקשת תשלום
    [HttpPost("request")]
    public async Task<IActionResult> RequestPayment([FromBody] PaymentRequestDto request)
    {
        var session = GetSession();
        if (session == null)
        {
            return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });
        }

        string refId = "REQ-" + RandomNumberGenerator.GetInt32(100000, 999999);
        var tx = new WalletTransaction
        {
            UserID = session.UserID,
            ReferenceId = refId,
            Title = request.RecipientName.Trim(),
            Category = "דרישת תשלום",
            Type = "req",
            Amount = request.Amount,
            Status = "pending",
            Source = "ארנק Rivo",
            Note = string.IsNullOrWhiteSpace(request.Note) ? "בקשת תשלום" : request.Note.Trim()
        };
        _context.WalletTransactions.Add(tx);

        var notif = new Notification
        {
            UserID = session.UserID,
            Title = "בקשת תשלום נשלחה",
            Description = "נשלחה בקשה ע\"ס ₪" + request.Amount.ToString("0.00") + " ל" + request.RecipientName,
            IsUnread = true,
            Type = "request"
        };
        _context.Notifications.Add(notif);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            transaction = tx,
            notification = notif
        });
    }

    // הוספת איש קשר
    [HttpPost("contacts")]
    public async Task<IActionResult> AddContact([FromBody] AddContactRequest request)
    {
        var session = GetSession();
        if (session == null) return Unauthorized(new ApiResponse { Success = false, Message = "נדרש טוקן אימות תקף" });

        var contact = new Contact
        {
            UserID = session.UserID,
            Name = request.Name.Trim(),
            Phone = request.Phone.Trim(),
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim()
        };

        _context.Contacts.Add(contact);
        await _context.SaveChangesAsync();

        return Ok(new { success = true, contact });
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
