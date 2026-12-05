using System.ComponentModel.DataAnnotations;

namespace FinalProject.DTOs;

public class TransferRequest
{
    [Required(ErrorMessage = "חובה לבחור נמען")]
    [MaxLength(150)]
    public string RecipientName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? RecipientEmail { get; set; }

    [MaxLength(30)]
    public string? RecipientPhone { get; set; }

    [Range(1, 100000, ErrorMessage = "סכום ההעברה חייב להיות בין 1 ל-100,000")]
    public decimal Amount { get; set; }

    [MaxLength(250)]
    public string? Note { get; set; }

    [MaxLength(80)]
    public string Source { get; set; } = "wallet";
}

public class DepositRequest
{
    [Range(1, 50000, ErrorMessage = "סכום ההפקדה חייב להיות בין 1 ל-50,000")]
    public decimal Amount { get; set; }

    [MaxLength(100)]
    public string Source { get; set; } = "הפקדה לארנק";
}

public class PaymentRequestDto
{
    [Required]
    [MaxLength(150)]
    public string RecipientName { get; set; } = string.Empty;

    [Range(1, 50000, ErrorMessage = "סכום הבקשה חייב להיות בין 1 ל-50,000")]
    public decimal Amount { get; set; }

    [MaxLength(250)]
    public string? Note { get; set; }
}

public class AddContactRequest
{
    [Required(ErrorMessage = "חובה למלא שם")]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "חובה למלא טלפון")]
    [MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? Email { get; set; }
}

public class AddCardRequest
{
    [Required]
    [MaxLength(100)]
    public string HolderName { get; set; } = string.Empty;

    [Required]
    [StringLength(4, MinimumLength = 4)]
    public string LastDigits { get; set; } = string.Empty;

    [Required]
    [MaxLength(10)]
    public string Expiry { get; set; } = string.Empty;

    [MaxLength(40)]
    public string Brand { get; set; } = "Visa";
}

public class AddBankRequest
{
    [Required]
    [MaxLength(80)]
    public string BankName { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string Branch { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string AccountNumber { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string HolderName { get; set; } = string.Empty;
}

public class AddGoalRequest
{
    [Required]
    [MaxLength(100)]
    public string Title { get; set; } = string.Empty;

    [Range(10, 10000000)]
    public decimal TargetAmount { get; set; }

    [Range(0, 10000000)]
    public decimal InitialAmount { get; set; } = 0;
}

public class DepositToGoalRequest
{
    [Range(1, 1000000)]
    public decimal Amount { get; set; }
}
