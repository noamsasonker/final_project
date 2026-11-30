// ספריות להצפנה, אבטחה והמרת טקסט
using System.Security.Cryptography;
using System.Text;

namespace FinalProject.Services;

// מחלקה שאחראית על הצפנת סיסמאות ובדיקת נכונות הסיסמה
public static class PasswordHasher
{
    // גודל מלח ההצפנה (Salt) - 16 בתים אקראיים לכל משתמש
    private const int SaltSize = 16;
    // גודל מפתח ההאש שנוצר - 32 בתים
    private const int KeySize = 32;
    // כמות הסבבים שההצפנה רצה - 100,000 סבבים כדי למנוע מפורצים לנחש את הסיסמה
    private const int Iterations = 100_000;

    // פעולה שמקבלת סיסמה רגילה ומחזירה מחרוזת מוצפנת בתקן PBKDF2
    public static string Hash(string password)
    {
        // אם לא נמסרה סיסמה - מחזירים מחרוזת ריקה
        if (string.IsNullOrEmpty(password))
        {
            return string.Empty;
        }

        // שלב 1: מייצרים 16 בתים אקראיים לגמרי (Salt) כדי ששני משתמשים עם אותה סיסמה יקבלו הצפנה שונה
        byte[] salt = RandomNumberGenerator.GetBytes(SaltSize);

        // שלב 2: מריצים את אלגוריתם ההצפנה PBKDF2 עם 100,000 סבבים
        byte[] hash = Rfc2898DeriveBytes.Pbkdf2(
            Encoding.UTF8.GetBytes(password),
            salt,
            Iterations,
            HashAlgorithmName.SHA256,
            KeySize);

        // שלב 3: ממירים את הבתים לטקסט ושומרים הכל במחרוזת אחת עם סימן דולר בין החלקים
        string saltBase64 = Convert.ToBase64String(salt);
        string hashBase64 = Convert.ToBase64String(hash);

        return "pbkdf2$" + Iterations + "$" + saltBase64 + "$" + hashBase64;
    }

    // פעולה שבודקת האם הסיסמה שהמשתמש הקליד תואמת לסיסמה המוצפנת שנשמרה במסד
    public static bool Verify(string enteredPassword, string storedPassword)
    {
        // אם אחד הערכים ריק - הסיסמה לא נכונה
        if (string.IsNullOrEmpty(enteredPassword) || string.IsNullOrEmpty(storedPassword))
        {
            return false;
        }

        // 1. בדיקה של הצפנת PBKDF2 המודרנית
        if (storedPassword.StartsWith("pbkdf2$"))
        {
            // מפרקים את המחרוזת לפי סימן הדולר
            string[] parts = storedPassword.Split('$');

            // מוודאים שיש בדיוק 4 חלקים ומחלצים את מספר הסבבים
            if (parts.Length == 4 && int.TryParse(parts[1], out int iterations))
            {
                // מחלצים את המלח (Salt) ואת ההאש המקורי שנשמר במסד
                byte[] salt = Convert.FromBase64String(parts[2]);
                byte[] expectedHash = Convert.FromBase64String(parts[3]);

                // מחשבים את ההאש מחדש עבור הסיסמה שהמשתמש הקליד עכשיו
                byte[] actualHash = Rfc2898DeriveBytes.Pbkdf2(
                    Encoding.UTF8.GetBytes(enteredPassword),
                    salt,
                    iterations,
                    HashAlgorithmName.SHA256,
                    expectedHash.Length);

                // השוואה בטוחה שבודקת שכל הבתים זהים לחלוטין (מונעת בדיקת זמנים של האקרים)
                return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
            }
        }

        // 2. תאימות למשתמשים ישנים שנוצרו עם הצפנת SHA-256
        using (var sha256 = SHA256.Create())
        {
            byte[] inputBytes = Encoding.UTF8.GetBytes(enteredPassword);
            byte[] hashBytes = sha256.ComputeHash(inputBytes);
            string hexHash = Convert.ToHexString(hashBytes).ToLowerInvariant();

            if (string.Equals(hexHash, storedPassword, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }

        // 3. תאימות למשתמשים ישנים מאוד שהסיסמה שלהם נשמרה בטקסט רגיל
        if (string.Equals(enteredPassword, storedPassword, StringComparison.Ordinal))
        {
            return true;
        }

        // אם שום דבר לא התאים - הסיסמה שגויה
        return false;
    }

    // פעולה שבודקת האם הסיסמה כבר עברה להצפנת PBKDF2 החדשה
    public static bool IsPbkdf2(string storedPassword)
    {
        if (string.IsNullOrEmpty(storedPassword))
        {
            return false;
        }

        return storedPassword.StartsWith("pbkdf2$");
    }
}
