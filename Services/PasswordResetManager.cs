using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;

namespace FinalProject.Services;

// מחלקה ששומרת את נתוני קוד האימות של המשתמש בזיכרון
public class PasswordResetRecord
{
    public string Code { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime LastSentAt { get; set; }
    public int FailedAttempts { get; set; }
    public bool IsUsed { get; set; }
    public int DailyRequestCount { get; set; }
    public DateTime DailyWindowStart { get; set; }
}

// מחלקה שמנהלת את תהליך איפוס הסיסמאות בצורה מסונכרנת ובטוחה (Thread-Safe)
public class PasswordResetManager : IPasswordResetManager
{
    private static readonly ConcurrentDictionary<string, PasswordResetRecord> _records = new();
    private static readonly object _syncLock = new();

    private static readonly TimeSpan CodeExpiration = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan RequestCooldown = TimeSpan.FromSeconds(60);
    private const int MaxFailedAttempts = 5;
    private const int MaxDailyRequests = 5;

    private static string Normalize(string email)
    {
        return email.Trim().ToLowerInvariant();
    }

    // בדיקה אם המשתמש יכול לבקש קוד איפוס חדש (המתנה של 60 שניות ותקרה יומית)
    public bool CanRequestCode(string email, out string? errorMessage, out int waitSeconds)
    {
        string cleanEmail = Normalize(email);
        waitSeconds = 0;
        errorMessage = null;

        lock (_syncLock)
        {
            if (_records.TryGetValue(cleanEmail, out var record))
            {
                DateTime now = DateTime.UtcNow;

                if (now - record.DailyWindowStart < TimeSpan.FromHours(24) && record.DailyRequestCount >= MaxDailyRequests)
                {
                    waitSeconds = 3600;
                    errorMessage = "חרגת ממכסת בקשות האיפוס היומית. נסה שוב מאוחר יותר.";
                    return false;
                }

                TimeSpan timePassed = now - record.LastSentAt;
                if (timePassed < RequestCooldown)
                {
                    double secondsLeft = (RequestCooldown - timePassed).TotalSeconds;
                    waitSeconds = (int)Math.Ceiling(secondsLeft);
                    errorMessage = "נא להמתין עוד " + waitSeconds + " שניות לפני בקשת קוד נוסף";
                    return false;
                }
            }
        }

        return true;
    }

    // הפקת קוד אימות חדש בן 6 ספרות ושמירת מונה הבקשות היומי
    public string GenerateCode(string email)
    {
        string cleanEmail = Normalize(email);
        int randomNumber = RandomNumberGenerator.GetInt32(100000, 1000000);
        string code = randomNumber.ToString();
        DateTime now = DateTime.UtcNow;

        lock (_syncLock)
        {
            int dailyCount = 1;
            DateTime windowStart = now;

            if (_records.TryGetValue(cleanEmail, out var existing))
            {
                if (now - existing.DailyWindowStart < TimeSpan.FromHours(24))
                {
                    dailyCount = existing.DailyRequestCount + 1;
                    windowStart = existing.DailyWindowStart;
                }
            }

            var record = new PasswordResetRecord
            {
                Code = code,
                CreatedAt = now,
                ExpiresAt = now.Add(CodeExpiration),
                LastSentAt = now,
                FailedAttempts = 0,
                IsUsed = false,
                DailyRequestCount = dailyCount,
                DailyWindowStart = windowStart
            };

            _records[cleanEmail] = record;
        }

        return code;
    }

    // בדיקה אטומית של קוד האימות
    public ResetResult VerifyCode(string email, string code)
    {
        string cleanEmail = Normalize(email);
        string cleanCode = code != null ? code.Trim() : string.Empty;

        lock (_syncLock)
        {
            if (!_records.TryGetValue(cleanEmail, out var record))
            {
                return new ResetResult
                {
                    Success = false,
                    Message = "לא נמצאה בקשת איפוס פעילה עבור כתובת אימייל זו. נא לבקש קוד חדש."
                };
            }

            if (record.IsUsed)
            {
                return new ResetResult
                {
                    Success = false,
                    Message = "קוד אימות זה כבר נוצל בעבר ולא ניתן להשתמש בו שוב. נא לבקש קוד חדש."
                };
            }

            if (DateTime.UtcNow > record.ExpiresAt)
            {
                return new ResetResult
                {
                    Success = false,
                    Message = "קוד האימות פג תוקף (תוקפו עד 10 דקות). נא לבקש קוד חדש."
                };
            }

            if (record.FailedAttempts >= MaxFailedAttempts)
            {
                return new ResetResult
                {
                    Success = false,
                    Message = "קוד האימות ננעל עקב יותר מדי ניסיונות שגויים (5 ניסיונות). נא לבקש קוד חדש."
                };
            }

            bool isMatch = false;
            if (record.Code.Length == cleanCode.Length)
            {
                isMatch = CryptographicOperations.FixedTimeEquals(
                    Encoding.UTF8.GetBytes(record.Code),
                    Encoding.UTF8.GetBytes(cleanCode));
            }

            if (!isMatch)
            {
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

            return new ResetResult
            {
                Success = true,
                Message = "קוד האימות תקין!"
            };
        }
    }

    // סימון הקוד כנוצל בצורה אטומית
    public bool ConsumeCode(string email, string code, out string? errorMessage)
    {
        string cleanEmail = Normalize(email);

        lock (_syncLock)
        {
            var verify = VerifyCode(email, code);
            if (!verify.Success)
            {
                errorMessage = verify.Message;
                return false;
            }

            if (_records.TryGetValue(cleanEmail, out var record))
            {
                record.IsUsed = true;
                errorMessage = null;
                return true;
            }

            errorMessage = "שגיאה בביטול הקוד";
            return false;
        }
    }
}
