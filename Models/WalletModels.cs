using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace FinalProject.Models;

// מחלקת בסיס משותפת לכל ישויות הארנק (הורשה ב-OOP)
public abstract class WalletEntity
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    [Required]
    public int UserID { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public virtual string GetSummary() => "רשומה #" + Id;
}

// חשבון ארנק ויתרה של המשתמש
[Table("WalletAccounts")]
public class WalletAccount : WalletEntity
{
    [Column(TypeName = "decimal(18,2)")]
    public decimal Balance { get; private set; } = 0m;

    // מונע עדכון יתרה מקבילי שגוי (Optimistic Concurrency)
    [Timestamp]
    public byte[]? RowVersion { get; set; }

    public bool Deposit(decimal amount)
    {
        if (amount <= 0) return false;
        Balance += amount;
        return true;
    }

    public bool Withdraw(decimal amount)
    {
        if (amount <= 0 || amount > Balance) return false;
        Balance -= amount;
        return true;
    }

    public override string GetSummary() => "יתרה: ₪" + Balance.ToString("0.00");
}

// תנועה כספית (העברה, הפקדה או בקשת תשלום)
[Table("WalletTransactions")]
public class WalletTransaction : WalletEntity
{
    [Required, MaxLength(30)] public string ReferenceId { get; set; } = string.Empty;
    [Required, MaxLength(120)] public string Title { get; set; } = string.Empty;
    [MaxLength(60)] public string Category { get; set; } = "כללי";
    [Required, MaxLength(10)] public string Type { get; set; } = "out";
    [Column(TypeName = "decimal(18,2)")] public decimal Amount { get; set; }
    [MaxLength(20)] public string Status { get; set; } = "completed";
    [MaxLength(100)] public string Source { get; set; } = "ארנק Rivo";
    [MaxLength(250)] public string Note { get; set; } = string.Empty;

    public override string GetSummary() => Title + " - ₪" + Amount.ToString("0.00");
}

// איש קשר שמור בארנק
[Table("Contacts")]
public class Contact : WalletEntity
{
    [Required, MaxLength(100)] public string Name { get; set; } = string.Empty;
    [Required, MaxLength(30)] public string Phone { get; set; } = string.Empty;
    [MaxLength(150)] public string? Email { get; set; }

    public override string GetSummary() => Name + " (" + Phone + ")";
}

// כרטיס אשראי דיגיטלי
[Table("CreditCards")]
public class CreditCard : WalletEntity
{
    [MaxLength(40)] public string Brand { get; set; } = "Visa";
    [MaxLength(80)] public string Name { get; set; } = "כרטיס Rivo";
    [Required, MaxLength(4)] public string LastDigits { get; set; } = "0000";
    [Required, MaxLength(10)] public string Expiry { get; set; } = "12/29";
    [Required, MaxLength(100)] public string HolderName { get; set; } = string.Empty;
    public bool IsFrozen { get; set; } = false;
    [MaxLength(150)] public string BgGradient { get; set; } = "linear-gradient(135deg, #0d9488 0%, #1e3a8a 100%)";

    public void ToggleFreeze() => IsFrozen = !IsFrozen;
    public override string GetSummary() => Brand + " •••• " + LastDigits;
}

// חשבון בנק מקושר
[Table("BankAccounts")]
public class BankAccount : WalletEntity
{
    [Required, MaxLength(80)] public string BankName { get; set; } = string.Empty;
    [Required, MaxLength(20)] public string Branch { get; set; } = string.Empty;
    [Required, MaxLength(30)] public string AccountMasked { get; set; } = string.Empty;
    [Required, MaxLength(100)] public string HolderName { get; set; } = string.Empty;
    public bool IsVerified { get; set; } = true;

    public override string GetSummary() => BankName + " " + AccountMasked;
}

// יעד חיסכון אישי
[Table("SavingsGoals")]
public class SavingsGoal : WalletEntity
{
    [Required, MaxLength(100)] public string Title { get; set; } = string.Empty;
    [Column(TypeName = "decimal(18,2)")] public decimal CurrentAmount { get; private set; } = 0m;
    [Column(TypeName = "decimal(18,2)")] public decimal TargetAmount { get; set; } = 100m;
    [MaxLength(10)] public string Icon { get; set; } = "🎯";

    public bool AddFunds(decimal amount)
    {
        if (amount <= 0) return false;
        CurrentAmount += amount;
        return true;
    }

    public int GetProgressPercent()
    {
        if (TargetAmount <= 0) return 0;
        return Math.Clamp((int)Math.Round((CurrentAmount / TargetAmount) * 100m), 0, 100);
    }

    public override string GetSummary() => Title + " (" + GetProgressPercent() + "%)";
}

// התראה למשתמש
[Table("Notifications")]
public class Notification : WalletEntity
{
    [Required, MaxLength(120)] public string Title { get; set; } = string.Empty;
    [MaxLength(300)] public string Description { get; set; } = string.Empty;
    public bool IsUnread { get; set; } = true;
    [MaxLength(30)] public string Type { get; set; } = "info";

    public void MarkAsRead() => IsUnread = false;
    public override string GetSummary() => Title;
}

// בקשת תשלום או העברה שממתינה לאישור בין שני משתמשים (Kind: request | transfer)
[Table("MoneyRequests")]
public class MoneyRequest : WalletEntity
{
    [Required, MaxLength(30)] public string ReferenceId { get; set; } = string.Empty;
    [Required, MaxLength(20)] public string Kind { get; set; } = "request";
    [Required, MaxLength(100)] public string SenderName { get; set; } = string.Empty;
    [Required] public int RecipientUserID { get; set; }
    [Required, MaxLength(100)] public string RecipientName { get; set; } = string.Empty;
    [Column(TypeName = "decimal(18,2)")] public decimal Amount { get; set; }
    [MaxLength(250)] public string Note { get; set; } = string.Empty;
    [Required, MaxLength(20)] public string Status { get; set; } = "pending";
    public DateTime? RespondedAt { get; set; }

    public override string GetSummary() => SenderName + " -> " + RecipientName + ": ₪" + Amount.ToString("0.00");
}
