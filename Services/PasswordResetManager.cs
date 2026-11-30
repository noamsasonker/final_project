// ספריות לעבודה עם מילונים בזיכרון והגרלת מספרים אקראיים
using System.Collections.Concurrent;
using System.Security.Cryptography;

namespace FinalProject.Services;

// מחלקה ששומרת את נתוני קוד האימות של המשתמש בזיכרון
public class PasswordResetRecord
{
    // קוד האימות בן 6 ספרות
    public string Code { get; set; } = string.Empty;
    // שעת הפקת הקוד
    public DateTime CreatedAt { get; set; }
    // שעת פקיעת התוקף (10 דקות)
    public DateTime ExpiresAt { get; set; }
    // שעת השליחה האחרונה (לבדיקת המתנה של 60 שניות)
    public DateTime LastSentAt { get; set; }
    // מספר הניסיונות השגויים שהוקלדו
    public int FailedAttempts { get; set; }
    // האם כבר השתמשו בקוד הזה לאיפוס
    public bool IsUsed { get; set; }
}

// מחלקה שמנהלת את כל תהליך איפוס הסיסמאות בזיכרון השרת
public class PasswordResetManager : IPasswordResetManager
{
    // מילון ששומר את קודי האימות לפי כתובת האימייל של המשתמש
    private static readonly ConcurrentDictionary<string, PasswordResetRecord> _records = new();

    // משך התוקף של קוד אימות: 10 דקות
    private static readonly TimeSpan CodeExpiration = TimeSpan.FromMinutes(10);
    // זמן המתנה חובה בין שליחת קוד לקוד: 60 שניות (מונע ספאם)
    private static readonly TimeSpan RequestCooldown = TimeSpan.FromSeconds(60);
    // מספר ניסיונות שגויים מקסימלי: 5 טעויות לפני נעילה
    private const int MaxFailedAttempts = 5;

    // פעולת עזר שמנקה רווחים והופכת את האימייל לאותיות קטנות
    private static string Normalize(string email)
    {
        return email.Trim().ToLowerInvariant();
    }

    // בודק האם המשתמש יכול לקבל קוד חדש או שעליו לחכות
    public bool CanRequestCode(string email, out string? errorMessage, out int waitSeconds)
    {
        string cleanEmail = Normalize(email);
        waitSeconds = 0;
        errorMessage = null;

        // אם כבר נשלח קוד לאימייל הזה בעבר
        if (_records.TryGetValue(cleanEmail, out var record))
        {
            // נבדוק כמה זמן עבר מהשליחה האחרונה
            TimeSpan timePassed = DateTime.UtcNow - record.LastSentAt;

            // אם עברו פחות מ-60 שניות - חוסמים את הבקשה ומבקשים להמתין
            if (timePassed < RequestCooldown)
            {
                double secondsLeft = (RequestCooldown - timePassed).TotalSeconds;
                waitSeconds = (int)Math.Ceiling(secondsLeft);
                errorMessage = "נא להמתין עוד " + waitSeconds + " שניות לפני בקשת קוד נוסף";
                return false;
            }
        }

        // עברה דקה שלמה - מותר לבקש קוד
        return true;
    }

    // מייצר קוד אימות חדש בן 6 ספרות ושומר אותו במילון
    public string GenerateCode(string email)
    {
        string cleanEmail = Normalize(email);

        // מגרילים מספר אקראי בן 6 ספרות (בין 100000 ל-999999)
        int randomNumber = RandomNumberGenerator.GetInt32(100000, 1000000);
        string code = randomNumber.ToString();

        DateTime now = DateTime.UtcNow;

        // יוצרים רשומה חדשה עבור המשתמש
        var record = new PasswordResetRecord
        {
            Code = code,
            CreatedAt = now,
            ExpiresAt = now.Add(CodeExpiration),
            LastSentAt = now,
            FailedAttempts = 0,
            IsUsed = false
        };

        // שומרים במילון
        _records[cleanEmail] = record;

        return code;
    }

    // בודק האם הקוד שהמשתמש הקליד נכון
    public ResetResult VerifyCode(string email, string code)
    {
        string cleanEmail = Normalize(email);
        string cleanCode = code != null ? code.Trim() : string.Empty;

        // 1. בדיקה האם המשתמש בכלל ביקש קוד
        if (!_records.TryGetValue(cleanEmail, out var record))
        {
            return new ResetResult
            {
                Success = false,
                Message = "לא נמצאה בקשת איפוס פעילה עבור כתובת אימייל זו. נא לבקש קוד חדש."
            };
        }

        // 2. בדיקה האם הקוד כבר נוצל בעבר
        if (record.IsUsed)
        {
            return new ResetResult
            {
                Success = false,
                Message = "קוד אימות זה כבר נוצל בעבר ולא ניתן להשתמש בו שוב. נא לבקש קוד חדש."
            };
        }

        // 3. בדיקה האם עברו יותר מ-10 דקות (תוקף פג)
        if (DateTime.UtcNow > record.ExpiresAt)
        {
            return new ResetResult
            {
                Success = false,
                Message = "קוד האימות פג תוקף (תוקפו עד 10 דקות). נא לבקש קוד חדש."
            };
        }

        // 4. בדיקה האם המשתמש כבר ננעל בגלל 5 טעויות
        if (record.FailedAttempts >= MaxFailedAttempts)
        {
            return new ResetResult
            {
                Success = false,
                Message = "קוד האימות ננעל עקב יותר מדי ניסיונות שגויים (5 ניסיונות). נא לבקש קוד חדש."
            };
        }

        // 5. בדיקה האם הקוד שהוקלד תואם לקוד שנשמר
        bool isMatch = false;
        if (record.Code.Length == cleanCode.Length)
        {
            // השוואה בטוחה אות אחרי אות
            isMatch = CryptographicOperations.FixedTimeEquals(
                System.Text.Encoding.UTF8.GetBytes(record.Code),
                System.Text.Encoding.UTF8.GetBytes(cleanCode));
        }

        // אם הקוד שגוי
        if (!isMatch)
        {
            // סופרים טעות אחת נוספת
            record.FailedAttempts++;
            int remaining = MaxFailedAttempts - record.FailedAttempts;

            if (remaining <= 0)
            {
                return new ResetResult
                {
                    Success = false,
                    Message = "קוד האימות ננעל עקב 5 ניסיונות שגויים. נא לבקש קוד חדש.",
                    RemainingAttempts = 0
                };
            }

            return new ResetResult
            {
                Success = false,
                Message = "קוד האימות שהוזן שגוי. נותרו עוד " + remaining + " ניסיונות.",
                RemainingAttempts = remaining
            };
        }

        // הקוד נכון!
        return new ResetResult
        {
            Success = true,
            Message = "קוד האימות תקין!"
        };
    }

    // מסמן את הקוד כנוצל כדי שלא יהיה ניתן להשתמש בו שוב לעולם
    public bool ConsumeCode(string email, string code, out string? errorMessage)
    {
        // קודם כל בודקים שהקוד אכן תקין
        var verify = VerifyCode(email, code);
        if (!verify.Success)
        {
            errorMessage = verify.Message;
            return false;
        }

        string cleanEmail = Normalize(email);
        if (_records.TryGetValue(cleanEmail, out var record))
        {
            // שורפים את הקוד
            record.IsUsed = true;
            errorMessage = null;
            return true;
        }

        errorMessage = "שגיאה בביטול הקוד";
        return false;
    }
}
