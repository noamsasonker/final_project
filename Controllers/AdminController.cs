// ספריות לעבודה עם בקרים (Controllers) ומסד הנתונים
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

    // בנאי שמקבל את השירותים הנחוצים לניהול המשתמשים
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
        var authHeader = Request.Headers["Authorization"].ToString();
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

    /// <summary>
    /// שליפת כל המשתמשים ישירות ממסד הנתונים SQL Server
    /// </summary>
    [HttpGet("users")]
    public async Task<IActionResult> GetAllUsers()
    {
        if (!CheckAdminAccess(out var authError)) return authError!;
        try
        {
            var users = await _context.Users
                .AsNoTracking()
                .OrderBy(u => u.UserID)
                .Select(u => new AdminUserDto
                {
                    UserID = u.UserID,
                    Username = u.Username,
                    Email = u.Email,
                    PasswordHashPreview = u.Password.Length > 16 
                        ? u.Password.Substring(0, 16) + "..." 
                        : u.Password
                })
                .ToListAsync();

            return Ok(users);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching all users for admin");
            return StatusCode(500, new ApiResponse { Success = false, Message = "שגיאה בשליפת נתוני המשתמשים מהמסד" });
        }
    }

    /// <summary>
    /// יצירת משתמש חדש ישירות מלוח הבקרה
    /// </summary>
    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] AdminCreateUserRequest request)
    {
        if (!CheckAdminAccess(out var authError)) return authError!;

        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "חובה לספק שם משתמש וסיסמה" });
        }

        var trimmedUsername = request.Username.Trim();
        var exists = await _context.Users.AnyAsync(u => u.Username == trimmedUsername);
        if (exists)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "שם המשתמש כבר קיים במערכת" });
        }

        var newUser = new User
        {
            Username = trimmedUsername,
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(),
            Password = PasswordHasher.Hash(request.Password)
        };

        _context.Users.Add(newUser);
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
                PasswordHashPreview = newUser.Password.Length > 16 ? newUser.Password.Substring(0, 16) + "..." : newUser.Password
            }
        });
    }

    /// <summary>
    /// עריכת משתמש קיים (שם משתמש, אימייל ו/או איפוס סיסמה)
    /// </summary>
    [HttpPut("users/{id:int}")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] AdminUpdateUserRequest request)
    {
        if (!CheckAdminAccess(out var authError)) return authError!;

        var user = await _context.Users.FindAsync(id);
        if (user == null)
        {
            return NotFound(new ApiResponse { Success = false, Message = "המשתמש לא נמצא במסד" });
        }

        var trimmedUsername = request.Username.Trim();
        if (trimmedUsername != user.Username)
        {
            var exists = await _context.Users.AnyAsync(u => u.Username == trimmedUsername && u.UserID != id);
            if (exists)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "שם המשתמש כבר תפוס על ידי משתמש אחר" });
            }
            user.Username = trimmedUsername;
        }

        user.Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim();

        if (!string.IsNullOrWhiteSpace(request.NewPassword))
        {
            if (request.NewPassword.Length < 6)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "הסיסמה החדשה חייבת להכיל לפחות 6 תווים" });
            }
            user.Password = PasswordHasher.Hash(request.NewPassword);
        }

        await _context.SaveChangesAsync();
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
                PasswordHashPreview = user.Password.Length > 16 ? user.Password.Substring(0, 16) + "..." : user.Password
            }
        });
    }

    /// <summary>
    /// מחיקת משתמש ממסד הנתונים
    /// </summary>
    [HttpDelete("users/{id:int}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        if (!CheckAdminAccess(out var authError)) return authError!;

        var user = await _context.Users.FindAsync(id);
        if (user == null)
        {
            return NotFound(new ApiResponse { Success = false, Message = "המשתמש לא נמצא" });
        }

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        _logger.LogInformation("Admin deleted user {Username} (ID: {UserID})", user.Username, id);

        return Ok(new ApiResponse { Success = true, Message = $"המשתמש {user.Username} נמחק בהצלחה ממסד הנתונים" });
    }

    /// <summary>
    /// סטטיסטיקות מערכת ומצב חיבור למסד הנתונים
    /// </summary>
    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        if (!CheckAdminAccess(out var authError)) return authError!;
        try
        {
            var canConnect = await _context.Database.CanConnectAsync();
            var totalUsers = await _context.Users.CountAsync();
            var withEmail = await _context.Users.CountAsync(u => u.Email != null && u.Email != "");
            var withoutEmail = totalUsers - withEmail;

            string server = "SQLEXPRESS";
            string database = "FinalProjectDB";
            try
            {
                var connStr = _configuration.GetConnectionString("DefaultConnection");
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
