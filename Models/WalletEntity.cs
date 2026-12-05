using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקת בסיס משותפת לכל ישויות הארנק (מדגימה הורשה בתכנות מונחה עצמים)
public abstract class WalletEntity
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    // מזהה המשתמש שהישות שייכת לו
    [Required]
    public int UserID { get; set; }

    // תאריך יצירת הרשומה
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // פעולה וירטואלית שכל מחלקה יורשת יכולה לממש בדרכה
    public virtual string GetSummary()
    {
        return "רשומה #" + Id + " של משתמש " + UserID;
    }
}
