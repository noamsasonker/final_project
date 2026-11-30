namespace FinalProject.Services;

// אובייקט שמחזיר תשובה האם קוד האימות תקין וכמה ניסיונות נשארו
public class ResetResult
{
    // האם הקוד תקין
    public bool Success { get; set; }
    // הודעה מילולית למשתמש
    public string Message { get; set; } = string.Empty;
    // כמה ניסיונות נותרו למשתמש אם הוא טעה
    public int? RemainingAttempts { get; set; }
}

// ממשק לניהול מחזור החיים של קודי איפוס סיסמה
public interface IPasswordResetManager
{
    // בודק האם מותר לשלוח קוד חדש או שצריך להמתין דקה
    bool CanRequestCode(string email, out string? errorMessage, out int waitSeconds);

    // מייצר קוד אקראי בן 6 ספרות ושומר אותו בזיכרון
    string GenerateCode(string email);

    // בודק האם הקוד שהמשתמש הזין תואם לקוד שנשלח
    ResetResult VerifyCode(string email, string code);

    // מסמן את הקוד כנוצל כדי שאף אחד לא יוכל להשתמש בו שוב
    bool ConsumeCode(string email, string code, out string? errorMessage);
}
