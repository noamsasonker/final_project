using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקה שמייצגת תנועה כספית (העברה, הפקדה או בקשת תשלום)
[Table("WalletTransactions")]
public class WalletTransaction : WalletEntity
{
    [Required]
    [MaxLength(30)]
    public string ReferenceId { get; set; } = string.Empty;

    [Required]
    [MaxLength(120)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(60)]
    public string Category { get; set; } = "כללי";

    // סוג הפעולה: in (הכנסה), out (הוצאה), req (בקשת תשלום)
    [Required]
    [MaxLength(10)]
    public string Type { get; set; } = "out";

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    [MaxLength(20)]
    public string Status { get; set; } = "completed";

    [MaxLength(100)]
    public string Source { get; set; } = "ארנק Rivo";

    [MaxLength(250)]
    public string Note { get; set; } = string.Empty;

    public override string GetSummary()
    {
        return Title + " - ₪" + Amount.ToString("0.00") + " (" + ReferenceId + ")";
    }
}
