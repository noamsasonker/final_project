using System.ComponentModel.DataAnnotations;

namespace FinalProject.DTOs;

// === DTOs להתחברות, הרשמה ואיפוס סיסמה ===

public class LoginRequest
{
    [Required, MaxLength(150)] public string Username { get; set; } = string.Empty;
    [Required, MaxLength(128)] public string Password { get; set; } = string.Empty;
}

public class SignupRequest
{
    [Required, MaxLength(100)]
    [RegularExpression(@"^[\p{L}0-9_ \-]+$", ErrorMessage = "שם המשתמש יכול להכיל אותיות, ספרות, רווח, מקף או קו תחתון בלבד")]
    public string Username { get; set; } = string.Empty;

    [Required, MaxLength(150), EmailAddress(ErrorMessage = "כתובת האימייל אינה תקינה")]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(6, ErrorMessage = "הסיסמה חייבת להכיל לפחות 6 תווים"), MaxLength(128)]
    public string Password { get; set; } = string.Empty;

    [MaxLength(30)] public string? Phone { get; set; }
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
    [Required, MaxLength(150)] public string EmailOrUsername { get; set; } = string.Empty;
}

public class VerifyResetCodeRequest
{
    [Required, MaxLength(150)] public string EmailOrUsername { get; set; } = string.Empty;
    [Required, StringLength(6, MinimumLength = 6)] public string Code { get; set; } = string.Empty;
}

public class ResetPasswordRequest
{
    [Required, MaxLength(150)] public string EmailOrUsername { get; set; } = string.Empty;
    [Required, MaxLength(10)] public string Code { get; set; } = string.Empty;
    [Required, MinLength(6), MaxLength(128)] public string NewPassword { get; set; } = string.Empty;
}

// === DTOs לניהול משתמשים (Admin) ===

public class AdminCreateUserRequest
{
    [Required, MaxLength(100), RegularExpression(@"^[\p{L}0-9_ \-]+$")]
    public string Username { get; set; } = string.Empty;
    [MaxLength(150)] public string? Email { get; set; }
    [Required, MinLength(6), MaxLength(128)] public string Password { get; set; } = string.Empty;
}

public class AdminUpdateUserRequest
{
    [Required, MaxLength(100), RegularExpression(@"^[\p{L}0-9_ \-]+$")]
    public string Username { get; set; } = string.Empty;
    [MaxLength(150)] public string? Email { get; set; }
    [MaxLength(128)] public string? NewPassword { get; set; }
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

// === DTOs לפעולות הארנק ===

public class TransferRequest
{
    [Required, MaxLength(150)] public string RecipientName { get; set; } = string.Empty;
    [MaxLength(150)] public string? RecipientEmail { get; set; }
    [MaxLength(30)] public string? RecipientPhone { get; set; }
    [Range(1, 100000)] public decimal Amount { get; set; }
    [MaxLength(250)] public string? Note { get; set; }
    [MaxLength(80)] public string Source { get; set; } = "wallet";
}

public class DepositRequest
{
    [Range(1, 50000)] public decimal Amount { get; set; }
    [MaxLength(100)] public string Source { get; set; } = "הפקדה לארנק";
}

public class PaymentRequestDto
{
    public int? RecipientUserId { get; set; }
    [Required, MaxLength(150)] public string RecipientName { get; set; } = string.Empty;
    [MaxLength(150)] public string? RecipientEmail { get; set; }
    [MaxLength(30)] public string? RecipientPhone { get; set; }
    [Range(1, 50000)] public decimal Amount { get; set; }
    [MaxLength(250)] public string? Note { get; set; }
}

public class AddContactRequest
{
    public int? TargetUserId { get; set; }
    [Required, MaxLength(100)] public string Name { get; set; } = string.Empty;
    [MaxLength(30)] public string? Phone { get; set; }
    [MaxLength(150)] public string? Email { get; set; }
}

public class AddCardRequest
{
    [Required, MaxLength(100)] public string HolderName { get; set; } = string.Empty;
    [Required, StringLength(4, MinimumLength = 4)] public string LastDigits { get; set; } = string.Empty;
    [Required, MaxLength(10)] public string Expiry { get; set; } = string.Empty;
    [MaxLength(40)] public string Brand { get; set; } = "Visa";
}

public class AddBankRequest
{
    [Required, MaxLength(80)] public string BankName { get; set; } = string.Empty;
    [Required, MaxLength(20)] public string Branch { get; set; } = string.Empty;
    [Required, MaxLength(30)] public string AccountNumber { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string HolderName { get; set; } = string.Empty;
}

public class AddGoalRequest
{
    [Required, MaxLength(100)] public string Title { get; set; } = string.Empty;
    [Range(10, 10000000)] public decimal TargetAmount { get; set; }
    [Range(0, 10000000)] public decimal InitialAmount { get; set; } = 0;
}

public class DepositToGoalRequest
{
    [Range(1, 1000000)] public decimal Amount { get; set; }
}
