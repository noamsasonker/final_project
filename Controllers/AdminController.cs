using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FinalProject.Data;
using FinalProject.DTOs;
using FinalProject.Models;
using FinalProject.Services;

namespace FinalProject.Controllers;

[ApiController]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ILogger<AdminController> _logger;
    private readonly IConfiguration _configuration;
    private readonly ITokenService _tokenService;

    public AdminController(
        AppDbContext context,
        ILogger<AdminController> logger,
        IConfiguration configuration,
        ITokenService tokenService)
    {
        _context = context;
        _logger = logger;
        _configuration = configuration;
        _tokenService = tokenService;
    }

    // שומר סף: בדיקת הרשאות מנהל לפי הטוקן בזיכרון המטמון
    private bool CheckAdminAccess(out IActionResult? errorResult)
    {
        string authHeader = Request.Headers["Authorization"].ToString();
        var session = _tokenService.ValidateToken(authHeader);
        if (session == null)
        {
            errorResult = Unauthorized(new ApiResponse { Success = false, Message = "גישה חסומה: נדרש טוקן אימות תקף" });
            return false;
        }

        if (!session.IsAdmin)
        {
            errorResult = StatusCode(403, new ApiResponse { Success = false, Message = "אין לך הרשאות מנהל מערכת לגשת ללוח הבקרה" });
            return false;
        }

        errorResult = null;
        return true;
    }

    // שליפת כל המשתמשים ממסד הנתונים (ללא חשיפת תצוגה מקדימה של הסיסמה)
    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers()
    {
        if (!CheckAdminAccess(out var authError)) return authError!;
        try
        {
            var dbUsers = await _context.Users
                .AsNoTracking()
                .OrderBy(u => u.UserID)
                .ToListAsync();

            var result = new List<AdminUserDto>();
            foreach (var u in dbUsers)
            {
                result.Add(new AdminUserDto
                {
                    UserID = u.UserID,
                    Username = u.Username,
                    Email = u.Email,
                    IsAdmin = u.IsAdmin
                });
            }

            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching all users for admin");
            return StatusCode(500, new ApiResponse { Success = false, Message = "שגיאה בשליפת נתוני המשתמשים מהמסד" });
        }
    }

    // יצירת משתמש חדש מלוח הבקרה
    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] AdminCreateUserRequest request)
    {
        if (!CheckAdminAccess(out var authError)) return authError!;

        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "חובה לספק שם משתמש וסיסמה" });
        }

        string trimmedUsername = request.Username.Trim();
        string? trimmedEmail = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant();

        bool usernameExists = await _context.Users.AnyAsync(u => u.Username == trimmedUsername);
        if (usernameExists)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "שם המשתמש כבר קיים במערכת" });
        }

        if (trimmedEmail != null)
        {
            bool emailExists = await _context.Users.AnyAsync(u => u.Email != null && u.Email.ToLower() == trimmedEmail);
            if (emailExists)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "כתובת האימייל כבר קיימת במערכת" });
            }
        }

        var newUser = new User
        {
            Username = trimmedUsername,
            Email = trimmedEmail,
            Password = PasswordHasher.Hash(request.Password),
            IsAdmin = false
        };

        _context.Users.Add(newUser);
        await _context.SaveChangesAsync();

        _context.WalletAccounts.Add(new WalletAccount
        {
            UserID = newUser.UserID,
            Balance = 0m
        });
        await _context.SaveChangesAsync();

        _logger.LogInformation("Admin created user {Username} (ID: {UserID})", newUser.Username, newUser.UserID);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "המשתמש נוצר בהצלחה במסד הנתונים",
            User = new AdminUserDto
            {
                UserID = newUser.UserID,
                Username = newUser.Username,
                Email = newUser.Email,
                IsAdmin = newUser.IsAdmin
            }
        });
    }

    // עריכת משתמש קיים וביטול טוקנים פעילים שלו
    [HttpPut("users/{id:int}")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] AdminUpdateUserRequest request)
    {
        if (!CheckAdminAccess(out var authError)) return authError!;

        var user = await _context.Users.FindAsync(id);
        if (user == null)
        {
            return NotFound(new ApiResponse { Success = false, Message = "המשתמש לא נמצא במסד" });
        }

        string trimmedUsername = request.Username.Trim();
        if (trimmedUsername != user.Username)
        {
            bool exists = await _context.Users.AnyAsync(u => u.Username == trimmedUsername && u.UserID != id);
            if (exists)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "שם המשתמש כבר תפוס על ידי משתמש אחר" });
            }
            user.Username = trimmedUsername;
        }

        string? trimmedEmail = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant();
        if (trimmedEmail != null && trimmedEmail != user.Email)
        {
            bool emailExists = await _context.Users.AnyAsync(u => u.Email != null && u.Email.ToLower() == trimmedEmail && u.UserID != id);
            if (emailExists)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "כתובת האימייל כבר תפוסה על ידי משתמש אחר" });
            }
        }
        user.Email = trimmedEmail;

        if (!string.IsNullOrWhiteSpace(request.NewPassword))
        {
            if (request.NewPassword.Length < 6)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "הסיסמה החדשה חייבת להכיל לפחות 6 תווים" });
            }
            user.Password = PasswordHasher.Hash(request.NewPassword);
        }

        await _context.SaveChangesAsync();

        // ביטול כל הסשנים הפעילים של המשתמש לאחר עדכון פרטיו
        _tokenService.RevokeAllUserTokens(id);

        _logger.LogInformation("Admin updated user ID {UserID}", id);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "פרטי המשתמש עודכנו בהצלחה",
            User = new AdminUserDto
            {
                UserID = user.UserID,
                Username = user.Username,
                Email = user.Email,
                IsAdmin = user.IsAdmin
            }
        });
    }

    // מחיקת משתמש ממסד הנתונים וביטול הטוקנים שלו
    [HttpDelete("users/{id:int}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        if (!CheckAdminAccess(out var authError)) return authError!;

        var user = await _context.Users.FindAsync(id);
        if (user == null)
        {
            return NotFound(new ApiResponse { Success = false, Message = "המשתמש לא נמצא" });
        }

        _tokenService.RevokeAllUserTokens(id);

        // מחיקת נתוני הארנק הקשורים למשתמש
        var accounts = await _context.WalletAccounts.Where(a => a.UserID == id).ToListAsync();
        _context.WalletAccounts.RemoveRange(accounts);

        var txs = await _context.WalletTransactions.Where(t => t.UserID == id).ToListAsync();
        _context.WalletTransactions.RemoveRange(txs);

        var contacts = await _context.Contacts.Where(c => c.UserID == id).ToListAsync();
        _context.Contacts.RemoveRange(contacts);

        var cards = await _context.CreditCards.Where(c => c.UserID == id).ToListAsync();
        _context.CreditCards.RemoveRange(cards);

        var banks = await _context.BankAccounts.Where(b => b.UserID == id).ToListAsync();
        _context.BankAccounts.RemoveRange(banks);

        var goals = await _context.SavingsGoals.Where(g => g.UserID == id).ToListAsync();
        _context.SavingsGoals.RemoveRange(goals);

        var notifications = await _context.Notifications.Where(n => n.UserID == id).ToListAsync();
        _context.Notifications.RemoveRange(notifications);

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Admin deleted user {Username} (ID: {UserID})", user.Username, id);

        return Ok(new ApiResponse { Success = true, Message = "המשתמש " + user.Username + " נמחק בהצלחה ממסד הנתונים" });
    }

    // סטטיסטיקות מערכת ומצב חיבור למסד הנתונים
    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        if (!CheckAdminAccess(out var authError)) return authError!;
        try
        {
            bool canConnect = await _context.Database.CanConnectAsync();
            int totalUsers = await _context.Users.CountAsync();
            int withEmail = await _context.Users.CountAsync(u => u.Email != null && u.Email != "");
            int withoutEmail = totalUsers - withEmail;

            string server = "SQLEXPRESS";
            string database = "FinalProjectDB";
            try
            {
                string? connStr = _configuration.GetConnectionString("DefaultConnection");
                if (!string.IsNullOrWhiteSpace(connStr))
                {
                    var csb = new Microsoft.Data.SqlClient.SqlConnectionStringBuilder(connStr);
                    if (!string.IsNullOrWhiteSpace(csb.DataSource)) server = csb.DataSource;
                    if (!string.IsNullOrWhiteSpace(csb.InitialCatalog)) database = csb.InitialCatalog;
                }
            }
            catch { }

            return Ok(new DashboardStatsDto
            {
                TotalUsers = totalUsers,
                UsersWithEmail = withEmail,
                UsersWithoutEmail = withoutEmail,
                DatabaseServer = server,
                DatabaseName = database,
                DatabaseConnected = canConnect
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting admin stats");
            return Ok(new DashboardStatsDto
            {
                TotalUsers = 0,
                UsersWithEmail = 0,
                UsersWithoutEmail = 0,
                DatabaseServer = "SQLEXPRESS",
                DatabaseName = "FinalProjectDB",
                DatabaseConnected = false
            });
        }
    }
}
