using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקה שמייצגת כרטיס אשראי דיגיטלי של המשתמש
[Table("CreditCards")]
public class CreditCard : WalletEntity
{
    [MaxLength(40)]
    public string Brand { get; set; } = "Visa";

    [MaxLength(80)]
    public string Name { get; set; } = "כרטיס Rivo";

    [Required]
    [MaxLength(4)]
    public string LastDigits { get; set; } = "0000";

    [Required]
    [MaxLength(10)]
    public string Expiry { get; set; } = "12/29";

    [Required]
    [MaxLength(100)]
    public string HolderName { get; set; } = string.Empty;

    public bool IsFrozen { get; set; } = false;

    [MaxLength(150)]
    public string BgGradient { get; set; } = "linear-gradient(135deg, #0d9488 0%, #1e3a8a 100%)";

    // החלפת מצב הקפאת הכרטיס
    public void ToggleFreeze()
    {
        IsFrozen = !IsFrozen;
    }

    public override string GetSummary()
    {
        return Brand + " •••• " + LastDigits;
    }
}
