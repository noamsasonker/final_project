using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקה שמייצגת חשבון בנק מקושר לארנק
[Table("BankAccounts")]
public class BankAccount : WalletEntity
{
    [Required]
    [MaxLength(80)]
    public string BankName { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string Branch { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string AccountMasked { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string HolderName { get; set; } = string.Empty;

    public bool IsVerified { get; set; } = true;

    public override string GetSummary()
    {
        return BankName + " " + AccountMasked;
    }
}
