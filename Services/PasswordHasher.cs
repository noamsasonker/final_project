// ספריות להצפנה, אבטחה והמרת טקסט
using System.Security.Cryptography;
using System.Text;

namespace FinalProject.Services;

// מחלקה שאחראית על הצפנת סיסמאות בתקן PBKDF2-SHA256 ובדיקת נכונות הסיסמה
public static class PasswordHasher
{
    private const int SaltSize = 16;
    private const int KeySize = 32;
    // 600,000 סבבים בהתאם להמלצות האבטחה העדכניות
    private const int Iterations = 600_000;

    // הצפנת סיסמה חדשה עם Salt אקראי
    public static string Hash(string password)
    {
        if (string.IsNullOrEmpty(password))
        {
            return string.Empty;
        }

        byte[] salt = RandomNumberGenerator.GetBytes(SaltSize);
        byte[] hash = Rfc2898DeriveBytes.Pbkdf2(
            Encoding.UTF8.GetBytes(password),
            salt,
            Iterations,
            HashAlgorithmName.SHA256,
            KeySize);

        string saltBase64 = Convert.ToBase64String(salt);
        string hashBase64 = Convert.ToBase64String(hash);

        return "pbkdf2$" + Iterations + "$" + saltBase64 + "$" + hashBase64;
    }

    // בדיקת סיסמה מול ההאש השמור ב-PBKDF2 בלבד (ללא תמיכה בסיסמאות גלויות)
    public static bool Verify(string enteredPassword, string storedPassword)
    {
        if (string.IsNullOrEmpty(enteredPassword) || string.IsNullOrEmpty(storedPassword))
        {
            return false;
        }

        if (!storedPassword.StartsWith("pbkdf2$"))
        {
            return false;
        }

        string[] parts = storedPassword.Split('$');
        if (parts.Length != 4 || !int.TryParse(parts[1], out int iterations))
        {
            return false;
        }

        try
        {
            byte[] salt = Convert.FromBase64String(parts[2]);
            byte[] expectedHash = Convert.FromBase64String(parts[3]);

            byte[] actualHash = Rfc2898DeriveBytes.Pbkdf2(
                Encoding.UTF8.GetBytes(enteredPassword),
                salt,
                iterations,
                HashAlgorithmName.SHA256,
                expectedHash.Length);

            // השוואה בזמן קבוע למניעת התקפות תזמון
            return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
        }
        catch
        {
            return false;
        }
    }

    public static bool IsPbkdf2(string storedPassword)
    {
        if (string.IsNullOrEmpty(storedPassword))
        {
            return false;
        }
        return storedPassword.StartsWith("pbkdf2$");
    }
}
