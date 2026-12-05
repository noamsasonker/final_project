using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקה שמייצגת איש קשר שמור בארנק
[Table("Contacts")]
public class Contact : WalletEntity
{
    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? Email { get; set; }

    public override string GetSummary()
    {
        return Name + " (" + Phone + ")";
    }
}
