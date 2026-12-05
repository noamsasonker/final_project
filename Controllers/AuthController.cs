using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Google.Apis.Auth;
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
    private readonly IConfiguration _configuration;
    private readonly IEmailService _emailService;
    private readonly ITokenService _tokenService;
    private readonly IPasswordResetManager _resetManager;
    private readonly IMemoryCache _cache;

    private const int MaxLoginFailures = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    public AuthController(
        AppDbContext context,
        ILogger<AuthController> logger,
        IConfiguration configuration,
        IEmailService emailService,
        ITokenService tokenService,
        IPasswordResetManager resetManager,
        IMemoryCache cache)
    {
        _context = context;
        _logger = logger;
        _configuration = configuration;
        _emailService = emailService;
        _tokenService = tokenService;
        _resetManager = resetManager;
        _cache = cache;
    }

    private string GetClientIp()
    {
        return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
    }

    private bool IsLoginLocked(string username, string ip)
    {
        string userKey = "login_fail_user_" + username.ToLowerInvariant();
        string ipKey = "login_fail_ip_" + ip;

        int userFails = _cache.Get<int>(userKey);
        int ipFails = _cache.Get<int>(ipKey);

        return userFails >= MaxLoginFailures || ipFails >= MaxLoginFailures;
    }

    private void RecordLoginFailure(string username, string ip)
    {
        string userKey = "login_fail_user_" + username.ToLowerInvariant();
        string ipKey = "login_fail_ip_" + ip;

        int userFails = _cache.Get<int>(userKey) + 1;
        int ipFails = _cache.Get<int>(ipKey) + 1;

        _cache.Set(userKey, userFails, LockoutDuration);
        _cache.Set(ipKey, ipFails, LockoutDuration);
    }

    private void ClearLoginFailures(string username, string ip)
    {
        _cache.Remove("login_fail_user_" + username.ToLowerInvariant());
        _cache.Remove("login_fail_ip_" + ip);
    }

    private async Task EnsureUserWalletInitializedAsync(User user)
    {
        bool hasAccount = await _context.WalletAccounts.AnyAsync(a => a.UserID == user.UserID);
        if (!hasAccount)
        {
            _context.WalletAccounts.Add(new WalletAccount
            {
                UserID = user.UserID,
                Balance = 0m
            });

            _context.CreditCards.Add(new CreditCard
            {
                UserID = user.UserID,
                Brand = "Visa",
                Name = "כרטיס Rivo Digital",
                LastDigits = "5821",
                Expiry = "12/29",
                HolderName = user.Username,
                IsFrozen = false
            });

            _context.Notifications.Add(new Notification
            {
                UserID = user.UserID,
                Title = "ברוכים הבאים ל-RIVO!",
                Description = "שלום " + user.Username + ", שמחים שהצטרפת לארנק הדיגיטלי. החשבון שלך פעיל ומוכן לשימוש.",
                IsUnread = true,
                Type = "security"
            });

            await _context.SaveChangesAsync();
        }
    }

    // 1. התחברות משתמש קיים
    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "חובה למלא שם משתמש/אימייל וסיסמה" });
        }

        string cleanInput = request.Username.Trim();
        string clientIp = GetClientIp();

        if (IsLoginLocked(cleanInput, clientIp))
        {
            return StatusCode(429, new ApiResponse
            {
                Success = false,
                Message = "יותר מדי ניסיונות התחברות כושלים. החשבון ננעל זמנית ל-15 דקות."
            });
        }

        var user = await _context.Users.FirstOrDefaultAsync(u =>
            u.Username == cleanInput ||
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()));

        if (user == null || !PasswordHasher.Verify(request.Password, user.Password))
        {
            RecordLoginFailure(cleanInput, clientIp);
            return Unauthorized(new ApiResponse
            {
                Success = false,
                Message = "שם משתמש/אימייל או סיסמה שגויים"
            });
        }

        ClearLoginFailures(cleanInput, clientIp);
        await EnsureUserWalletInitializedAsync(user);

        string token = _tokenService.CreateToken(user);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "התחברת בהצלחה!",
            Token = token,
            User = new UserDto
            {
                UserID = user.UserID,
                Username = user.Username,
                Email = user.Email,
                Phone = user.Phone,
                IsAdmin = user.IsAdmin
            }
        });
    }

    // 2. הרשמת משתמש חדש
    [HttpPost("signup")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Signup([FromBody] SignupRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password) || string.IsNullOrWhiteSpace(request.Email))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "חובה למלא שם משתמש, אימייל וסיסמה" });
        }

        string cleanUsername = request.Username.Trim();
        string cleanEmail = request.Email.Trim().ToLowerInvariant();

        bool usernameExists = await _context.Users.AnyAsync(u => u.Username == cleanUsername);
        if (usernameExists)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "שם המשתמש הזה כבר תפוס, בחר שם אחר" });
        }

        bool emailExists = await _context.Users.AnyAsync(u => u.Email != null && u.Email.ToLower() == cleanEmail);
        if (emailExists)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "כתובת אימייל זו כבר רשומה במערכת" });
        }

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

        _logger.LogInformation("User registered successfully: {Username}", newUser.Username);

        string token = _tokenService.CreateToken(newUser);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "החשבון נוצר בהצלחה! כעת תוכל להתחבר.",
            Token = token,
            User = new UserDto
            {
                UserID = newUser.UserID,
                Username = newUser.Username,
                Email = newUser.Email,
                Phone = newUser.Phone,
                IsAdmin = newUser.IsAdmin
            }
        });
    }

    // 3. שליפת פרטי המשתמש המחובר הנוכחי לפי הטוקן
    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        string authHeader = Request.Headers["Authorization"].ToString();
        var session = _tokenService.ValidateToken(authHeader);

        if (session == null)
        {
            return Unauthorized(new ApiResponse
            {
                Success = false,
                Message = "אינך מחובר למערכת או שהטוקן פג תוקף"
            });
        }

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "מחובר בהצלחה",
            User = new UserDto
            {
                UserID = session.UserID,
                Username = session.Username,
                Email = session.Email,
                IsAdmin = session.IsAdmin
            }
        });
    }

    // 4. התנתקות מהמערכת
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        string authHeader = Request.Headers["Authorization"].ToString();
        _tokenService.RevokeToken(authHeader);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "התנתקת בהצלחה מהמערכת"
        });
    }

    // 5. התחברות דרך Google עם אימות Audience ו-EmailVerified
    [HttpPost("google-login")]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Credential))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "טוקן אימות חסר" });
        }

        string? googleClientId = _configuration["Authentication:Google:ClientId"];
        if (string.IsNullOrWhiteSpace(googleClientId) || googleClientId.Contains("YOUR_GOOGLE_CLIENT_ID"))
        {
            return StatusCode(503, new ApiResponse { Success = false, Message = "התחברות עם Google אינה מוגדרת בשרת" });
        }

        try
        {
            var validationSettings = new GoogleJsonWebSignature.ValidationSettings
            {
                Audience = new[] { googleClientId }
            };

            var payload = await GoogleJsonWebSignature.ValidateAsync(request.Credential, validationSettings);

            if (payload == null || string.IsNullOrWhiteSpace(payload.Email) || !payload.EmailVerified)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "טוקן Google אינו תקין או שהאימייל לא אומת" });
            }

            string cleanEmail = payload.Email.Trim().ToLowerInvariant();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == cleanEmail);

            if (user == null)
            {
                string baseName = !string.IsNullOrWhiteSpace(payload.Name) ? payload.Name.Trim() : cleanEmail.Split('@')[0];
                string uniqueName = baseName;
                int count = 1;

                while (await _context.Users.AnyAsync(u => u.Username == uniqueName))
                {
                    uniqueName = baseName + "_" + (count++);
                }

                user = new User
                {
                    Username = uniqueName,
                    Email = cleanEmail,
                    Password = PasswordHasher.Hash(Guid.NewGuid().ToString("N")),
                    IsAdmin = false
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync();
            }

            await EnsureUserWalletInitializedAsync(user);
            string token = _tokenService.CreateToken(user);

            return Ok(new ApiResponse
            {
                Success = true,
                Message = "התחברת בהצלחה באמצעות Google!",
                Token = token,
                User = new UserDto
                {
                    UserID = user.UserID,
                    Username = user.Username,
                    Email = user.Email,
                    Phone = user.Phone,
                    IsAdmin = user.IsAdmin
                }
            });
        }
        catch (InvalidJwtException ex)
        {
            _logger.LogWarning("Invalid Google token: {Message}", ex.Message);
            return BadRequest(new ApiResponse { Success = false, Message = "אימות מול Google נכשל: טוקן לא תקין או פג תוקף" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing Google login");
            return StatusCode(500, new ApiResponse { Success = false, Message = "שגיאה בשרת בעת התחברות עם Google" });
        }
    }

    [HttpGet("config/google-client-id")]
    public IActionResult GetGoogleClientId()
    {
        string clientId = _configuration["Authentication:Google:ClientId"] ?? "";
        return Ok(new { clientId });
    }

    // 6. התחברות דרך Facebook עם אימות debug_token מול מזהה האפליקציה שלנו
    [HttpPost("facebook-login")]
    public async Task<IActionResult> FacebookLogin([FromBody] FacebookLoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.AccessToken))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "Access Token של Facebook חסר" });
        }

        string? fbAppId = _configuration["Authentication:Facebook:AppId"];
        string? fbAppSecret = _configuration["Authentication:Facebook:AppSecret"];

        if (string.IsNullOrWhiteSpace(fbAppId) || fbAppId.Contains("YOUR_FACEBOOK_APP_ID") ||
            string.IsNullOrWhiteSpace(fbAppSecret) || fbAppSecret.Contains("YOUR_FACEBOOK_APP_SECRET"))
        {
            return StatusCode(503, new ApiResponse { Success = false, Message = "התחברות עם Facebook אינה מוגדרת בשרת" });
        }

        try
        {
            using var httpClient = new HttpClient();

            // שלב א: בדיקה שהטוקן הונפק עבור האפליקציה שלנו (מניעת התחזות עם טוקן של אפליקציה אחרת)
            string appAccessToken = fbAppId + "|" + fbAppSecret;
            string debugUrl = "https://graph.facebook.com/debug_token?input_token=" +
                              Uri.EscapeDataString(request.AccessToken) +
                              "&access_token=" + Uri.EscapeDataString(appAccessToken);

            var debugRes = await httpClient.GetAsync(debugUrl);
            if (!debugRes.IsSuccessStatusCode)
            {
                return Unauthorized(new ApiResponse { Success = false, Message = "אימות טוקן Facebook נכשל" });
            }

            string debugJson = await debugRes.Content.ReadAsStringAsync();
            using var debugDoc = JsonDocument.Parse(debugJson);
            if (!debugDoc.RootElement.TryGetProperty("data", out var dataEl))
            {
                return Unauthorized(new ApiResponse { Success = false, Message = "תשובה לא תקינה מ-Facebook" });
            }

            bool isValid = dataEl.TryGetProperty("is_valid", out var validProp) && validProp.GetBoolean();
            string? tokenAppId = dataEl.TryGetProperty("app_id", out var appIdProp) ? appIdProp.GetString() : null;

            if (!isValid || !string.Equals(tokenAppId, fbAppId, StringComparison.Ordinal))
            {
                return Unauthorized(new ApiResponse { Success = false, Message = "טוקן Facebook אינו שייך לאפליקציה זו" });
            }

            // שלב ב: שליפת פרטי המשתמש מ-Facebook
            string fbUrl = "https://graph.facebook.com/me?fields=id,name,email&access_token=" + Uri.EscapeDataString(request.AccessToken);
            var response = await httpClient.GetAsync(fbUrl);
            if (!response.IsSuccessStatusCode)
            {
                return BadRequest(new ApiResponse { Success = false, Message = "אימות מול Facebook נכשל" });
            }

            string json = await response.Content.ReadAsStringAsync();
            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
            var fbUser = JsonSerializer.Deserialize<FacebookUserInfo>(json, options);

            if (fbUser == null || string.IsNullOrWhiteSpace(fbUser.Id))
            {
                return BadRequest(new ApiResponse { Success = false, Message = "נתוני משתמש מ-Facebook לא תקינים" });
            }

            User? user = null;
            if (!string.IsNullOrWhiteSpace(fbUser.Email))
            {
                string cleanEmail = fbUser.Email.Trim().ToLowerInvariant();
                user = await _context.Users.FirstOrDefaultAsync(u => u.Email != null && u.Email.ToLower() == cleanEmail);
            }

            if (user == null)
            {
                string baseName = !string.IsNullOrWhiteSpace(fbUser.Name) ? fbUser.Name.Trim() : "FacebookUser_" + fbUser.Id;
                string uniqueName = baseName;
                int count = 1;

                while (await _context.Users.AnyAsync(u => u.Username == uniqueName))
                {
                    uniqueName = baseName + "_" + (count++);
                }

                user = new User
                {
                    Username = uniqueName,
                    Email = string.IsNullOrWhiteSpace(fbUser.Email) ? null : fbUser.Email.Trim().ToLowerInvariant(),
                    Password = PasswordHasher.Hash(Guid.NewGuid().ToString("N")),
                    IsAdmin = false
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync();
            }

            await EnsureUserWalletInitializedAsync(user);
            string token = _tokenService.CreateToken(user);

            return Ok(new ApiResponse
            {
                Success = true,
                Message = "התחברת בהצלחה באמצעות Facebook!",
                Token = token,
                User = new UserDto
                {
                    UserID = user.UserID,
                    Username = user.Username,
                    Email = user.Email,
                    Phone = user.Phone,
                    IsAdmin = user.IsAdmin
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing Facebook login");
            return StatusCode(500, new ApiResponse { Success = false, Message = "שגיאה בשרת בעת התחברות עם Facebook" });
        }
    }

    [HttpGet("config/facebook-app-id")]
    public IActionResult GetFacebookAppId()
    {
        string appId = _configuration["Authentication:Facebook:AppId"] ?? "";
        return Ok(new { appId });
    }

    // 7. שלב 1 באיפוס סיסמה: תשובה אחידה כדי לא לחשוף קיום חשבון במערכת
    [HttpPost("forgot-password")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.EmailOrUsername))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "נא להזין כתובת אימייל" });
        }

        string cleanInput = request.EmailOrUsername.Trim();
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()) ||
            u.Username == cleanInput);

        if (user != null && !string.IsNullOrWhiteSpace(user.Email))
        {
            if (!_resetManager.CanRequestCode(user.Email, out string? cooldownMsg, out int waitSecs))
            {
                return StatusCode(429, new ApiResponse
                {
                    Success = false,
                    Message = cooldownMsg ?? ("נא להמתין " + waitSecs + " שניות לפני בקשת קוד נוסף")
                });
            }

            string code = _resetManager.GenerateCode(user.Email);
            await _emailService.SendPasswordResetEmailAsync(user.Email, user.Username, code);
        }

        // תשובה אחידה ללא חשיפת אימייל או שם משתמש
        return Ok(new ApiResponse
        {
            Success = true,
            Message = "אם קיים חשבון מתאים במערכת, נשלח אליו קוד אימות בן 6 ספרות."
        });
    }

    // 8. שלב 2 באיפוס סיסמה: אימות קוד
    [HttpPost("verify-reset-code")]
    public async Task<IActionResult> VerifyResetCode([FromBody] VerifyResetCodeRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.EmailOrUsername) || string.IsNullOrWhiteSpace(request.Code))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "נא למלא את כל השדות" });
        }

        string cleanInput = request.EmailOrUsername.Trim();
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()) ||
            u.Username == cleanInput);

        if (user == null || string.IsNullOrWhiteSpace(user.Email))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "קוד האימות שגוי או שפג תוקפו" });
        }

        var verifyResult = _resetManager.VerifyCode(user.Email, request.Code);
        if (!verifyResult.Success)
        {
            return BadRequest(new ApiResponse { Success = false, Message = verifyResult.Message });
        }

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "קוד האימות תקין! כעת תוכל להזין סיסמה חדשה"
        });
    }

    // 9. שלב 3 באיפוס סיסמה: שמירת הסיסמה החדשה וביטול כל הטוקנים הפעילים
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.EmailOrUsername) ||
            string.IsNullOrWhiteSpace(request.Code) ||
            string.IsNullOrWhiteSpace(request.NewPassword))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "נא למלא את כל השדות" });
        }

        if (request.NewPassword.Length < 6)
        {
            return BadRequest(new ApiResponse { Success = false, Message = "הסיסמה החדשה חייבת להכיל לפחות 6 תווים" });
        }

        string cleanInput = request.EmailOrUsername.Trim();
        var user = await _context.Users.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()) ||
            u.Username == cleanInput);

        if (user == null || string.IsNullOrWhiteSpace(user.Email))
        {
            return BadRequest(new ApiResponse { Success = false, Message = "קוד האימות אינו תקין או שפג תוקפו" });
        }

        if (!_resetManager.ConsumeCode(user.Email, request.Code, out string? consumeError))
        {
            return BadRequest(new ApiResponse
            {
                Success = false,
                Message = consumeError ?? "קוד האימות אינו תקין או שכבר נוצל בעבר"
            });
        }

        user.Password = PasswordHasher.Hash(request.NewPassword);
        await _context.SaveChangesAsync();

        // ביטול כל הסשנים הפעילים של המשתמש לאחר שינוי סיסמה
        _tokenService.RevokeAllUserTokens(user.UserID);

        _logger.LogInformation("Password successfully reset for user {Username}", user.Username);

        return Ok(new ApiResponse
        {
            Success = true,
            Message = "הסיסמה אופסה בהצלחה. ניתן להתחבר עם הסיסמה החדשה"
        });
    }
}
