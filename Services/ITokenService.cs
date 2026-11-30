using FinalProject.Models;

namespace FinalProject.Services;

// מחלקה ששומרת את פרטי המשתמש המחובר בזיכרון המהיר (RAM) של השרת
public class UserSession
{
    // מזהה המשתמש
    public int UserID { get; set; }
    // שם המשתמש
    public string Username { get; set; } = string.Empty;
    // כתובת האימייל של המשתמש
    public string Email { get; set; } = string.Empty;
    // האם המשתמש הוא מנהל מערכת
    public bool IsAdmin { get; set; }
    // שעת ההתחברות של המשתמש
    public DateTime CreatedAt { get; set; }
}

// ממשק שמגדיר את הפעולות ששירות הטוקנים חייב לממש
public interface ITokenService
{
    // מייצר טוקן התחברות חדש למשתמש ושומר אותו בזיכרון
    string CreateToken(User user);
    // בודק האם הטוקן תקין ומחזיר את פרטי המשתמש המחובר
    UserSession? ValidateToken(string token);
    // מוחק את הטוקן מהזיכרון כשהמשתמש מתנתק מהמערכת
    void RevokeToken(string token);
}
