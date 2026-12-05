using System.Collections.Concurrent;
using System.Security.Cryptography;
using Microsoft.Extensions.Caching.Memory;
using FinalProject.Models;

namespace FinalProject.Services;

// מחלקה שמנהלת את טוקני ההתחברות של המשתמשים בזיכרון המהיר (RAM)
public class TokenService : ITokenService
{
    private readonly IMemoryCache _cache;
    // תוקף גלישה קצר של שעתיים עם תפוגה מוחלטת של 12 שעות
    private static readonly TimeSpan SlidingDuration = TimeSpan.FromHours(2);
    private static readonly TimeSpan AbsoluteDuration = TimeSpan.FromHours(12);

    // מיפוי ממשתמש לרשימת הטוקנים הפעילים שלו (לטיפול בהתחברות כפולה וביטול טוקנים)
    private static readonly ConcurrentDictionary<int, List<string>> _userTokens = new();
    private static readonly object _tokensLock = new();

    public TokenService(IMemoryCache cache)
    {
        _cache = cache;
    }

    // פעולה שמייצרת טוקן התחברות חדש ומבטלת טוקנים קודמים של אותו משתמש
    public string CreateToken(User user)
    {
        // ביטול סשנים קודמים של המשתמש כדי למנוע התחברות כפולה במקביל
        RevokeAllUserTokens(user.UserID);

        byte[] randomBytes = RandomNumberGenerator.GetBytes(32);
        string token = "rivo_" + Convert.ToHexString(randomBytes).ToLowerInvariant();

        var session = new UserSession
        {
            UserID = user.UserID,
            Username = user.Username,
            Email = user.Email ?? string.Empty,
            IsAdmin = user.IsAdmin,
            CreatedAt = DateTime.UtcNow
        };

        string cacheKey = "token_" + token;
        var cacheOptions = new MemoryCacheEntryOptions
        {
            SlidingExpiration = SlidingDuration,
            AbsoluteExpirationRelativeToNow = AbsoluteDuration
        };

        _cache.Set(cacheKey, session, cacheOptions);

        lock (_tokensLock)
        {
            if (!_userTokens.TryGetValue(user.UserID, out var list))
            {
                list = new List<string>();
                _userTokens[user.UserID] = list;
            }
            list.Add(token);
        }

        return token;
    }

    // בדיקת תקינות הטוקן ושליפת הסשן מהזיכרון
    public UserSession? ValidateToken(string token)
    {
        string cleanToken = ExtractBearerToken(token);
        if (string.IsNullOrEmpty(cleanToken))
        {
            return null;
        }

        string cacheKey = "token_" + cleanToken;
        if (_cache.TryGetValue(cacheKey, out UserSession? session))
        {
            return session;
        }

        return null;
    }

    // ביטול טוקן יחיד בעת התנתקות
    public void RevokeToken(string token)
    {
        string cleanToken = ExtractBearerToken(token);
        if (string.IsNullOrEmpty(cleanToken))
        {
            return;
        }

        string cacheKey = "token_" + cleanToken;
        if (_cache.TryGetValue(cacheKey, out UserSession? session) && session != null)
        {
            lock (_tokensLock)
            {
                if (_userTokens.TryGetValue(session.UserID, out var list))
                {
                    list.Remove(cleanToken);
                }
            }
        }

        _cache.Remove(cacheKey);
    }

    // ביטול כל הטוקנים הפעילים של משתמש (באיפוס סיסמה, עריכה או מחיקה)
    public void RevokeAllUserTokens(int userId)
    {
        lock (_tokensLock)
        {
            if (_userTokens.TryRemove(userId, out var tokens))
            {
                foreach (string t in tokens)
                {
                    _cache.Remove("token_" + t);
                }
            }
        }
    }

    private static string ExtractBearerToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return string.Empty;
        }

        string cleanToken = token.Trim();
        if (cleanToken.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            cleanToken = cleanToken.Substring(7).Trim();
        }
        return cleanToken;
    }
}
