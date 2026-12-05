// ספריות שמאפשרות להגדיר חוקים ומגבלות על השדות בטבלה
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// אומר לשרת שמחלקה זו מייצגת את הטבלה בשם Users במסד הנתונים
[Table("Users")]
public class User
{
    // מפתח ראשי - מספר ייחודי לכל משתמש
    [Key]
    // אומר ל-SQL Server להגדיל את המספר אוטומטית ב-1 בכל משתמש חדש
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int UserID { get; set; }

    // שדה חובה - אי אפשר לפתוח חשבון בלי שם משתמש
    [Required]
    // הגבלה של עד 100 אותיות לשם המשתמש
    [MaxLength(100)]
    public string Username { get; set; } = string.Empty;

    // הגבלה של עד 150 אותיות לכתובת האימייל
    [MaxLength(150)]
    // סימן השאלה אומר שאימייל הוא שדה רשות ויכול להישאר ריק
    public string? Email { get; set; }

    // שדה חובה - חובה שתהיה סיסמה לחשבון
    [Required]
    // שומר את הסיסמה בצורה מוצפנת ולא כטקסט גלוי
    [MaxLength(255)]
    public string Password { get; set; } = string.Empty;

    // מספר טלפון של המשתמש (אופציונלי)
    [MaxLength(30)]
    public string? Phone { get; set; }

    // קובע האם המשתמש הוא מנהל מערכת (Role) במקום בדיקה לפי שם קבוע
    public bool IsAdmin { get; set; } = false;
}
