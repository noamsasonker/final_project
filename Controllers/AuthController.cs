using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using FinalProject.Data;
using FinalProject.DTOs;
using FinalProject.Models;
using FinalProject.Services;

namespace FinalProject.Controllers;

[ApiController]
[Route("api")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ILogger<AuthController> _logger;
    private readonly IEmailService _emailService;
    private readonly ITokenService _tokenService;
    private readonly IPasswordResetManager _resetManager;
    private readonly IMemoryCache _cache;

    private const int MaxLoginFailures = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    public AuthController(
        AppDbContext context,
        ILogger<AuthController> logger,
        IEmailService emailService,
        ITokenService tokenService,
        IPasswordResetManager resetManager,
        IMemoryCache cache)
    {
        _context = context;
        _logger = logger;
        _emailService = emailService;
        _tokenService = tokenService;
        _resetManager = resetManager;
        _cache = cache;
    }

    private string GetClientIp() => HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    // מונע ניסיונות ניחוש סיסמה (Brute Force) אחרי 5 כישלונות לאותו משתמש או מאותה כתובת IP
    private bool IsLoginLocked(string username, string ip)
    {
        return _cache.Get<int>("login_fail_user_" + username.ToLowerInvariant()) >= MaxLoginFailures ||
               _cache.Get<int>("login_fail_ip_" + ip) >= MaxLoginFailures;
    }

    private void RecordLoginFailure(string username, string ip)
    {
        string uKey = "login_fail_user_" + username.ToLowerInvariant();
        string iKey = "login_fail_ip_" + ip;
        _cache.Set(uKey, _cache.Get<int>(uKey) + 1, LockoutDuration);
        _cache.Set(iKey, _cache.Get<int>(iKey) + 1, LockoutDuration);
    }

    private void ClearLoginFailures(string username, string ip)
    {
        _cache.Remove("login_fail_user_" + username.ToLowerInvariant());
        _cache.Remove("login_fail_ip_" + ip);
    }

    private static UserDto CreateUserDto(User user) => new()
    {
        UserID = user.UserID,
        Username = user.Username,
        Email = user.Email,
        Phone = user.Phone,
        IsAdmin = user.IsAdmin
    };

    // מאתחל חשבון ארנק, כרטיס ראשוני והתראת ברוכים הבאים למשתמש חדש במסד הנתונים
    private async Task EnsureUserWalletInitializedAsync(User user)
    {
        if (await _context.WalletAccounts.AnyAsync(a => a.UserID == user.UserID)) return;

        _context.WalletAccounts.Add(new WalletAccount { UserID = user.UserID });
        _context.CreditCards.Add(new CreditCard
        {
            UserID = user.UserID,
            Brand = "Visa",
            Name = "כרטיס Rivo Digital",
            LastDigits = "5821",
            Expiry = "12/29",
            HolderName = user.Username
        });
        _context.Notifications.Add(new Notification
        {
            UserID = user.UserID,
            Title = "ברוכים הבאים ל-RIVO!",
            Description = "שלום " + user.Username + ", החשבון שלך פעיל ומוכן לשימוש.",
            Type = "security"
        });
        await _context.SaveChangesAsync();
    }

    // 1. התחברות עם נעילת Brute-Force אחרי 5 כישלונות
    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        string cleanInput = request.Username.Trim();
        string clientIp = GetClientIp();

        if (IsLoginLocked(cleanInput, clientIp))
        {
            return StatusCode(429, new ApiResponse { Success = false, Message = "יותר מדי ניסיונות כושלים. החשבון ננעל ל-15 דקות." });
        }

        var user = await _context.Users.FirstOrDefaultAsync(u =>
            u.Username == cleanInput ||
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()));

        if (user == null || !PasswordHasher.Verify(request.Password, user.Password))
        {
            RecordLoginFailure(cleanInput, clientIp);
            return Unauthorized(new ApiResponse { Success = false, Message = "שם משתמש/אימייל או סיסמה שגויים" });
        }

        ClearLoginFailures(cleanInput, clientIp);
        await EnsureUserWalletInitializedAsync(user);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "התחברת בהצלחה!",
            Token = _tokenService.CreateToken(user),
            User = CreateUserDto(user)
        });
    }

    // 2. הרשמת משתמש חדש
    [HttpPost("signup")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Signup([FromBody] SignupRequest request)
    {
        string cleanUsername = request.Username.Trim();
        string cleanEmail = request.Email.Trim().ToLowerInvariant();

        if (await _context.Users.AnyAsync(u => u.Username == cleanUsername))
            return BadRequest(new ApiResponse { Success = false, Message = "שם המשתמש כבר תפוס" });

        if (await _context.Users.AnyAsync(u => u.Email != null && u.Email.ToLower() == cleanEmail))
            return BadRequest(new ApiResponse { Success = false, Message = "כתובת אימייל זו כבר רשומה" });

        var newUser = new User
        {
            Username = cleanUsername,
            Email = cleanEmail,
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            Password = PasswordHasher.Hash(request.Password),
            IsAdmin = false
        };

        _context.Users.Add(newUser);
        await _context.SaveChangesAsync();
        await EnsureUserWalletInitializedAsync(newUser);

        _logger.LogInformation("User registered: {Username}", newUser.Username);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "החשבון נוצר בהצלחה!",
            Token = _tokenService.CreateToken(newUser),
            User = CreateUserDto(newUser)
        });
    }

    // 3. שליפת פרטי המשתמש המחובר
    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        var session = _tokenService.ValidateToken(Request.Headers["Authorization"].ToString());
        if (session == null)
            return Unauthorized(new ApiResponse { Success = false, Message = "אינך מחובר או שהטוקן פג תוקף" });

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "מחובר בהצלחה",
            User = new UserDto { UserID = session.UserID, Username = session.Username, Email = session.Email, IsAdmin = session.IsAdmin }
        });
    }

    // 4. התנתקות וביטול הטוקן
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        _tokenService.RevokeToken(Request.Headers["Authorization"].ToString());
        return Ok(new ApiResponse { Success = true, Message = "התנתקת בהצלחה" });
    }

    // 5. איפוס סיסמה שלב 1 - שליחת קוד (תשובה אחידה)
    [HttpPost("forgot-password")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        string cleanInput = request.EmailOrUsername.Trim();
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()) || u.Username == cleanInput);

        if (user != null && !string.IsNullOrWhiteSpace(user.Email))
        {
            if (!_resetManager.CanRequestCode(user.Email, out string? cooldownMsg, out int waitSecs))
                return StatusCode(429, new ApiResponse { Success = false, Message = cooldownMsg ?? $"נא להמתין {waitSecs} שניות" });

            string code = _resetManager.GenerateCode(user.Email);
            await _emailService.SendPasswordResetEmailAsync(user.Email, user.Username, code);
        }

        return Ok(new ApiResponse { Success = true, Message = "אם קיים חשבון מתאים, נשלח אליו קוד אימות." });
    }

    // 6. איפוס סיסמה שלב 2 - אימות קוד
    [HttpPost("verify-reset-code")]
    public async Task<IActionResult> VerifyResetCode([FromBody] VerifyResetCodeRequest request)
    {
        string cleanInput = request.EmailOrUsername.Trim();
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()) || u.Username == cleanInput);

        if (user == null || string.IsNullOrWhiteSpace(user.Email))
            return BadRequest(new ApiResponse { Success = false, Message = "קוד האימות שגוי או שפג תוקפו" });

        var result = _resetManager.VerifyCode(user.Email, request.Code);
        if (!result.Success)
            return BadRequest(new ApiResponse { Success = false, Message = result.Message });

        return Ok(new ApiResponse { Success = true, Message = "קוד האימות תקין!" });
    }

    // 7. איפוס סיסמה שלב 3 - שמירת סיסמה חדשה וביטול טוקנים
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        string cleanInput = request.EmailOrUsername.Trim();
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()) || u.Username == cleanInput);

        if (user == null || string.IsNullOrWhiteSpace(user.Email))
            return BadRequest(new ApiResponse { Success = false, Message = "קוד האימות שגוי או שפג תוקפו" });

        if (!_resetManager.ConsumeCode(user.Email, request.Code, out string? error))
            return BadRequest(new ApiResponse { Success = false, Message = error ?? "קוד האימות אינו תקין" });

        user.Password = PasswordHasher.Hash(request.NewPassword);
        await _context.SaveChangesAsync();
        _tokenService.RevokeAllUserTokens(user.UserID);

        return Ok(new ApiResponse { Success = true, Message = "הסיסמה אופסה בהצלחה." });
    }
}
