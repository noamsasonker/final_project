using System.ComponentModel.DataAnnotations;

namespace FinalProject.DTOs;

public class LoginRequest
{
    [Required(ErrorMessage = "חובה למלא שם משתמש או כתובת אימייל")]
    [MaxLength(150, ErrorMessage = "אורך השדה חורג מהמותר")]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה למלא סיסמה")]
    [MaxLength(128, ErrorMessage = "הסיסמה ארוכה מדי")]
    public string Password { get; set; } = string.Empty;
}

public class SignupRequest
{
    [Required(ErrorMessage = "חובה למלא שם משתמש")]
    [MaxLength(100, ErrorMessage = "שם המשתמש יכול להכיל עד 100 תווים")]
    [RegularExpression(@"^[\p{L}0-9_ \-]+$", ErrorMessage = "שם המשתמש יכול להכיל אותיות, ספרות, רווח, מקף או קו תחתון בלבד")]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה להזין כתובת אימייל")]
    [MaxLength(150, ErrorMessage = "כתובת האימייל יכולה להכיל עד 150 תווים")]
    [EmailAddress(ErrorMessage = "כתובת האימייל אינה תקינה")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה למלא סיסמה")]
    [MinLength(6, ErrorMessage = "הסיסמה חייבת להכיל לפחות 6 תווים")]
    [MaxLength(128, ErrorMessage = "הסיסמה יכולה להכיל עד 128 תווים")]
    public string Password { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? Phone { get; set; }
}

public class GoogleLoginRequest
{
    [Required(ErrorMessage = "חובה לספק טוקן של Google")]
    public string Credential { get; set; } = string.Empty;
}

public class FacebookLoginRequest
{
    [Required(ErrorMessage = "חובה לספק Access Token של Facebook")]
    public string AccessToken { get; set; } = string.Empty;
}

public class FacebookUserInfo
{
    public string? Id { get; set; }
    public string? Name { get; set; }
    public string? Email { get; set; }
}

public class UserDto
{
    public int UserID { get; set; }
    public string Username { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public bool IsAdmin { get; set; }
}

public class ApiResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? Token { get; set; }
    public object? User { get; set; }
}

public class ForgotPasswordRequest
{
    [Required(ErrorMessage = "חובה לספק כתובת אימייל או שם משתמש")]
    [MaxLength(150, ErrorMessage = "אורך השדה חורג מהמותר")]
    public string EmailOrUsername { get; set; } = string.Empty;
}

public class VerifyResetCodeRequest
{
    [Required(ErrorMessage = "חובה לספק כתובת אימייל או שם משתמש")]
    [MaxLength(150)]
    public string EmailOrUsername { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה לספק קוד אימות")]
    [StringLength(6, MinimumLength = 6, ErrorMessage = "קוד האימות חייב להכיל 6 ספרות")]
    public string Code { get; set; } = string.Empty;
}

public class ResetPasswordRequest
{
    [Required(ErrorMessage = "חובה לספק כתובת אימייל או שם משתמש")]
    [MaxLength(150)]
    public string EmailOrUsername { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה לספק קוד אימות")]
    [MaxLength(10)]
    public string Code { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה לספק סיסמה חדשה")]
    [MinLength(6, ErrorMessage = "הסיסמה חייבת להכיל לפחות 6 תווים")]
    [MaxLength(128, ErrorMessage = "הסיסמה יכולה להכיל עד 128 תווים")]
    public string NewPassword { get; set; } = string.Empty;
}

public class AdminCreateUserRequest
{
    [Required(ErrorMessage = "חובה למלא שם משתמש")]
    [MaxLength(100)]
    [RegularExpression(@"^[\p{L}0-9_ \-]+$", ErrorMessage = "שם המשתמש יכול להכיל אותיות, ספרות, רווח, מקף או קו תחתון בלבד")]
    public string Username { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? Email { get; set; }

    [Required(ErrorMessage = "חובה למלא סיסמה")]
    [MinLength(6, ErrorMessage = "הסיסמה חייבת להכיל לפחות 6 תווים")]
    [MaxLength(128)]
    public string Password { get; set; } = string.Empty;
}

public class AdminUpdateUserRequest
{
    [Required(ErrorMessage = "חובה למלא שם משתמש")]
    [MaxLength(100)]
    [RegularExpression(@"^[\p{L}0-9_ \-]+$", ErrorMessage = "שם המשתמש יכול להכיל אותיות, ספרות, רווח, מקף או קו תחתון בלבד")]
    public string Username { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? Email { get; set; }

    [MaxLength(128)]
    public string? NewPassword { get; set; }
}

public class AdminUserDto
{
    public int UserID { get; set; }
    public string Username { get; set; } = string.Empty;
    public string? Email { get; set; }
    public bool IsAdmin { get; set; }
}

public class DashboardStatsDto
{
    public int TotalUsers { get; set; }
    public int UsersWithEmail { get; set; }
    public int UsersWithoutEmail { get; set; }
    public string DatabaseServer { get; set; } = string.Empty;
    public string DatabaseName { get; set; } = string.Empty;
    public bool DatabaseConnected { get; set; }
}
