using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקה שמייצגת את חשבון הארנק והיתרה של המשתמש
[Table("WalletAccounts")]
public class WalletAccount : WalletEntity
{
    [Column(TypeName = "decimal(18,2)")]
    public decimal Balance { get; set; } = 0m;

    // הפקדת כסף לחשבון (מחזירה אמת אם הסכום תקין)
    public bool Deposit(decimal amount)
    {
        if (amount <= 0)
        {
            return false;
        }
        Balance += amount;
        return true;
    }

    // משיכת כסף מהחשבון עם בדיקת יתרה מספקת
    public bool Withdraw(decimal amount)
    {
        if (amount <= 0 || amount > Balance)
        {
            return false;
        }
        Balance -= amount;
        return true;
    }

    public override string GetSummary()
    {
        return "יתרת חשבון: ₪" + Balance.ToString("0.00");
    }
}
