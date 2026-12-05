using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקה שמייצגת התראה למשתמש
[Table("Notifications")]
public class Notification : WalletEntity
{
    [Required]
    [MaxLength(120)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(300)]
    public string Description { get; set; } = string.Empty;

    public bool IsUnread { get; set; } = true;

    [MaxLength(30)]
    public string Type { get; set; } = "info";

    public void MarkAsRead()
    {
        IsUnread = false;
    }

    public override string GetSummary()
    {
        return Title;
    }
}
