// ספרייה ליצירת מספרים אקראיים מאובטחים
using System.Security.Cryptography;
// ספרייה לניהול זיכרון מטמון מהיר (MemoryCache)
using Microsoft.Extensions.Caching.Memory;
using FinalProject.Models;

namespace FinalProject.Services;

// מחלקה שמנהלת את טוקני ההתחברות של המשתמשים בזיכרון המהיר (RAM)
public class TokenService : ITokenService
{
    // משתנה שמחזיק את זיכרון המטמון
    private readonly IMemoryCache _cache;
    // משך הזמן שהטוקן נשאר בתוקף (7 ימים)
    private static readonly TimeSpan SessionDuration = TimeSpan.FromDays(7);

    // בנאי שמקבל את שירות זיכרון המטמון
    public TokenService(IMemoryCache cache)
    {
        _cache = cache;
    }

    // פעולה שמייצרת טוקן התחברות חדש ושומרת את פרטי המשתמש בזיכרון
    public string CreateToken(User user)
    {
        // מייצרים 32 בתים אקראיים לגמרי
        byte[] randomBytes = RandomNumberGenerator.GetBytes(32);
        // הופכים את הבתים למחרוזת של אותיות ומספרים ומוסיפים קידומת rivo_
        string token = "rivo_" + Convert.ToHexString(randomBytes).ToLowerInvariant();

        // קביעת הרשאת מנהל למשתמש נועם ששונקר
        bool isAdmin = user.Username == "נועם ששונקר" || 
                      (!string.IsNullOrWhiteSpace(user.Email) && user.Email.Equals("noamsasonker2@gmail.com", StringComparison.OrdinalIgnoreCase));

        // יצירת אובייקט עם פרטי המשתמש המחובר
        var session = new UserSession
        {
            UserID = user.UserID,
            Username = user.Username,
            Email = user.Email ?? string.Empty,
            IsAdmin = isAdmin,
            CreatedAt = DateTime.UtcNow
        };

        // מפתח ייחודי לשמירה בזיכרון (לדוגמה: token_rivo_abc123)
        string cacheKey = "token_" + token;

        // שמירת המידע בזיכרון המהיר - התוקף מתחדש כל עוד המשתמש פעיל באתר
        var cacheOptions = new MemoryCacheEntryOptions
        {
            SlidingExpiration = SessionDuration
        };
        _cache.Set(cacheKey, session, cacheOptions);

        // מחזירים את הטוקן לדפדפן
        return token;
    }

    // פעולה שבודקת האם הטוקן קיים בזיכרון ותקף
    public UserSession? ValidateToken(string token)
    {
        // אם לא נשלח טוקן - אין משתמש מחובר
        if (string.IsNullOrWhiteSpace(token))
        {
            return null;
        }

        // מנקים רווחים מיותרים
        string cleanToken = token.Trim();

        // אם הטוקן הגיע עם המילה "Bearer " בהתחלה - מוחקים אותה כדי להישאר רק עם הטוקן
        if (cleanToken.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            cleanToken = cleanToken.Substring(7).Trim();
        }

        // מחפשים את הטוקן בזיכרון המהיר
        string cacheKey = "token_" + cleanToken;
        if (_cache.TryGetValue(cacheKey, out UserSession? session))
        {
            // מצאנו את המשתמש והטוקן בתוקף!
            return session;
        }

        // הטוקן לא קיים או שפג תוקפו
        return null;
    }

    // פעולה שמוחקת את הטוקן מהזיכרון כאשר המשתמש לוחץ על "התנתק"
    public void RevokeToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return;
        }

        string cleanToken = token.Trim();
        if (cleanToken.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            cleanToken = cleanToken.Substring(7).Trim();
        }

        // מחיקה מהזיכרון המהיר - מעכשיו הטוקן מבוטל לחלוטין
        string cacheKey = "token_" + cleanToken;
        _cache.Remove(cacheKey);
    }
}
