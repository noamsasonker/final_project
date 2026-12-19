// ספרייה של מיקרוסופט שמאפשרת לקוד ב-C# לדבר עם מסד הנתונים
using Microsoft.EntityFrameworkCore;
using FinalProject.Models;

namespace FinalProject.Data;

// מחלקה שמקשרת בין התוכנה שלנו לבין מסד הנתונים SQL Server
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // טבלאות מסד הנתונים
    public DbSet<User> Users { get; set; } = null!;
    public DbSet<WalletAccount> WalletAccounts { get; set; } = null!;
    public DbSet<WalletTransaction> WalletTransactions { get; set; } = null!;
    public DbSet<Contact> Contacts { get; set; } = null!;
    public DbSet<CreditCard> CreditCards { get; set; } = null!;
    public DbSet<BankAccount> BankAccounts { get; set; } = null!;
    public DbSet<SavingsGoal> SavingsGoals { get; set; } = null!;
    public DbSet<Notification> Notifications { get; set; } = null!;
    public DbSet<MoneyRequest> MoneyRequests { get; set; } = null!;

    // פונקציה שמופעלת בעליית השרת וקובעת את החוקים של הטבלאות במסד הנתונים
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("Users");
            entity.HasKey(e => e.UserID);
            entity.Property(e => e.UserID).ValueGeneratedOnAdd();
            entity.Property(e => e.Username).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Email).HasMaxLength(150);
            entity.Property(e => e.Password).IsRequired().HasMaxLength(255);
            entity.Property(e => e.Phone).HasMaxLength(30);
            entity.Property(e => e.IsAdmin).HasDefaultValue(false);

            // אינדקסים ייחודיים למניעת כפילות של שם משתמש או אימייל במסד
            entity.HasIndex(e => e.Username).IsUnique();
            entity.HasIndex(e => e.Email).IsUnique().HasFilter("[Email] IS NOT NULL");
        });

        modelBuilder.Entity<WalletAccount>(entity =>
        {
            entity.ToTable("WalletAccounts");
            entity.HasIndex(e => e.UserID).IsUnique();
        });
    }
}
