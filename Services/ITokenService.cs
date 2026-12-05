using FinalProject.Models;

namespace FinalProject.Services;

// מחלקה ששומרת את פרטי המשתמש המחובר בזיכרון המהיר (RAM) של השרת
public class UserSession
{
    public int UserID { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }
    public DateTime CreatedAt { get; set; }
}

// ממשק שמגדיר את הפעולות של שירות ניהול הסשנים והטוקנים
public interface ITokenService
{
    string CreateToken(User user);
    UserSession? ValidateToken(string token);
    void RevokeToken(string token);
    void RevokeAllUserTokens(int userId);
}
