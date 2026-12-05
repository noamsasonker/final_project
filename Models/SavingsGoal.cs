using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקה שמייצגת יעד חיסכון אישי של המשתמש
[Table("SavingsGoals")]
public class SavingsGoal : WalletEntity
{
    [Required]
    [MaxLength(100)]
    public string Title { get; set; } = string.Empty;

    [Column(TypeName = "decimal(18,2)")]
    public decimal CurrentAmount { get; set; } = 0m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal TargetAmount { get; set; } = 100m;

    [MaxLength(10)]
    public string Icon { get; set; } = "🎯";

    // הוספת כסף לקופת החיסכון
    public bool AddFunds(decimal amount)
    {
        if (amount <= 0)
        {
            return false;
        }
        CurrentAmount += amount;
        return true;
    }

    // חישוב אחוז ההתקדמות ליעד
    public int GetProgressPercent()
    {
        if (TargetAmount <= 0)
        {
            return 0;
        }
        int pct = (int)Math.Round((CurrentAmount / TargetAmount) * 100m);
        if (pct > 100) return 100;
        if (pct < 0) return 0;
        return pct;
    }

    public override string GetSummary()
    {
        return Title + " (" + GetProgressPercent() + "%)";
    }
}
