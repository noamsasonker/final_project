namespace FinalProject.Services;

// אובייקט שמחזיר תשובה האם האימייל נשלח בהצלחה
public class EmailSendResult
{
    // האם המייל נשלח
    public bool Success { get; set; }
    // הודעה מילולית שמסבירה מה קרה
    public string Message { get; set; } = string.Empty;
    // האם המייל היה בהדמיה (לבדיקות מקומיות ללא אינטרנט)
    public bool IsSimulated { get; set; }
}

// ממשק לשירות שליחת מיילים
public interface IEmailService
{
    // פעולה לשליחת קוד איפוס סיסמה במייל
    Task<EmailSendResult> SendPasswordResetEmailAsync(string toEmail, string username, string resetCode);
    // בדיקה האם הוגדרו פרטי שליחה במערכת
    bool IsEmailConfigured();
}
