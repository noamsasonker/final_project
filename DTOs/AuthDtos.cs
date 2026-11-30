// ספרייה לבדיקת תקינות של שדות וקלט (למשל: שדה חובה, אורך מינימלי)
using System.ComponentModel.DataAnnotations;

namespace FinalProject.DTOs;

// אובייקט לקבלת פרטי התחברות מטופס ההתחברות באתר
public class LoginRequest
{
    // בדיקה שהמשתמש לא השאיר את השדה ריק
    [Required(ErrorMessage = "חובה למלא שם משתמש או כתובת אימייל")]
    public string Username { get; set; } = string.Empty;

    // בדיקה שהמשתמש הזין סיסמה
    [Required(ErrorMessage = "חובה למלא סיסמה")]
    public string Password { get; set; } = string.Empty;
}

// אובייקט לקבלת פרטי הרשמה מטופס יצירת חשבון חדש
public class SignupRequest
{
    // חובה להזין שם משתמש
    [Required(ErrorMessage = "חובה למלא שם משתמש")]
    public string Username { get; set; } = string.Empty;

    // חובה להזין כתובת אימייל
    [Required(ErrorMessage = "חובה להזין כתובת אימייל")]
    // בדיקה שהאימייל תקין ויש בו שטרודל ונקודה
    [EmailAddress(ErrorMessage = "כתובת האימייל אינה תקינה")]
    public string Email { get; set; } = string.Empty;

    // חובה להזין סיסמה
    [Required(ErrorMessage = "חובה למלא סיסמה")]
    // בדיקה שהסיסמה מכילה לפחות 6 אותיות או מספרים
    [MinLength(6, ErrorMessage = "הסיסמה חייבת להכיל לפחות 6 תווים")]
    public string Password { get; set; } = string.Empty;
}

// אובייקט לקבלת טוקן התחברות דרך חשבון Google
public class GoogleLoginRequest
{
    [Required(ErrorMessage = "חובה לספק טוקן של Google")]
    public string Credential { get; set; } = string.Empty;
}

// אובייקט לקבלת טוקן התחברות דרך חשבון Facebook
public class FacebookLoginRequest
{
    [Required(ErrorMessage = "חובה לספק Access Token של Facebook")]
    public string AccessToken { get; set; } = string.Empty;
}

// אובייקט לשמירת הפרטים שפייסבוק מחזיר לנו (מזהה, שם ואימייל)
public class FacebookUserInfo
{
    public string? Id { get; set; }
    public string? Name { get; set; }
    public string? Email { get; set; }
}

// אובייקט שמחזירים לדפדפן עם פרטי המשתמש (בלי הסיסמה, כדי לשמור על ביטחון!)
public class UserDto
{
    public int UserID { get; set; }
    public string Username { get; set; } = string.Empty;
    public string? Email { get; set; }
    public bool IsAdmin { get; set; }
}

// מבנה תשובה אחיד שהשרת מחזיר לדפדפן בכל פעולה
public class ApiResponse
{
    // האם הפעולה הצליחה (true/false)
    public bool Success { get; set; }
    // הודעה בעברית שמסבירה מה קרה (למשל: "התחברת בהצלחה")
    public string Message { get; set; } = string.Empty;
    // טוקן התחברות שהדפדפן ישמור לעצמו
    public string? Token { get; set; }
    // מידע נוסף על המשתמש
    public object? User { get; set; }
}

// אובייקט לבקשת איפוס סיסמה - המשתמש מזין את האימייל שלו
public class ForgotPasswordRequest
{
    [Required(ErrorMessage = "חובה לספק כתובת אימייל או שם משתמש")]
    public string EmailOrUsername { get; set; } = string.Empty;
}

// אובייקט לבדיקת קוד האימות שהמשתמש קיבל במייל
public class VerifyResetCodeRequest
{
    [Required(ErrorMessage = "חובה לספק כתובת אימייל או שם משתמש")]
    public string EmailOrUsername { get; set; } = string.Empty;

    // חובה להזין בדיוק 6 ספרות
    [Required(ErrorMessage = "חובה לספק קוד אימות")]
    [StringLength(6, MinimumLength = 6, ErrorMessage = "קוד האימות חייב להכיל 6 ספרות")]
    public string Code { get; set; } = string.Empty;
}

// אובייקט להזנת הסיסמה החדשה אחרי שהקוד אושר
public class ResetPasswordRequest
{
    [Required(ErrorMessage = "חובה לספק כתובת אימייל או שם משתמש")]
    public string EmailOrUsername { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה לספק קוד אימות")]
    public string Code { get; set; } = string.Empty;

    // הסיסמה החדשה - לפחות 6 תווים
    [Required(ErrorMessage = "חובה לספק סיסמה חדשה")]
    [MinLength(6, ErrorMessage = "הסיסמה חייבת להכיל לפחות 6 תווים")]
    public string NewPassword { get; set; } = string.Empty;
}

// אובייקט שבו מנהל המערכת משתמש כדי להוסיף משתמש חדש
public class AdminCreateUserRequest
{
    [Required(ErrorMessage = "חובה למלא שם משתמש")]
    public string Username { get; set; } = string.Empty;

    public string? Email { get; set; }

    [Required(ErrorMessage = "חובה למלא סיסמה")]
    [MinLength(6, ErrorMessage = "הסיסמה חייבת להכיל לפחות 6 תווים")]
    public string Password { get; set; } = string.Empty;
}

// אובייקט שבו מנהל המערכת משתמש כדי לערוך משתמש קיים
public class AdminUpdateUserRequest
{
    [Required(ErrorMessage = "חובה למלא שם משתמש")]
    public string Username { get; set; } = string.Empty;

    public string? Email { get; set; }

    // סיסמה חדשה במידה והמנהל רוצה לאפס את הסיסמה למשתמש
    public string? NewPassword { get; set; }
}

// אובייקט להצגת משתמש בטבלה של מנהל המערכת
public class AdminUserDto
{
    public int UserID { get; set; }
    public string Username { get; set; } = string.Empty;
    public string? Email { get; set; }
    // מציגים רק חלק קטן מהסיסמה המוצפנת כדי לא לחשוף אותה
    public string PasswordHashPreview { get; set; } = string.Empty;
}

// אובייקט עם נתונים סטטיסטיים על המערכת (כמה משתמשים יש, והאם המסד מחובר)
public class DashboardStatsDto
{
    public int TotalUsers { get; set; }
    public int UsersWithEmail { get; set; }
    public int UsersWithoutEmail { get; set; }
    public string DatabaseServer { get; set; } = string.Empty;
    public string DatabaseName { get; set; } = string.Empty;
    public bool DatabaseConnected { get; set; }
}
