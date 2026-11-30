// ספרייה של מיקרוסופט שמאפשרת לקוד ב-C# לדבר עם מסד הנתונים
using Microsoft.EntityFrameworkCore;
// ייבוא המחלקה User שמייצגת את המשתמש
using FinalProject.Models;

namespace FinalProject.Data;

// מחלקה שמקשרת בין התוכנה שלנו לבין מסד הנתונים SQL Server
public class AppDbContext : DbContext
{
    // בנאי שמקבל את הגדרות החיבור (איפה נמצא המסד) ומעביר אותן למחלקה הראשית
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // מייצג את טבלת המשתמשים ומאפשר לנו להוסיף, לערוך, למחוק ולחפש משתמשים
    public DbSet<User> Users { get; set; } = null!;

    // פונקציה שמופעלת בעליית השרת וקובעת את החוקים של הטבלה במסד הנתונים
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // הפעלת הגדרות ברירת המחדל של המערכת
        base.OnModelCreating(modelBuilder);

        // הגדרת החוקים עבור טבלת המשתמשים
        modelBuilder.Entity<User>(entity =>
        {
            // קובע ששם הטבלה במסד יהיה Users
            entity.ToTable("Users");

            // קובע שהעמודה UserID היא המפתח הראשי של הטבלה
            entity.HasKey(e => e.UserID);

            // קובע שהמספר הסידורי יתקדם אוטומטית בכל משתמש חדש
            entity.Property(e => e.UserID).ValueGeneratedOnAdd();

            // קובע ששם המשתמש הוא שדה חובה באורך של עד 100 תווים
            entity.Property(e => e.Username).IsRequired().HasMaxLength(100);

            // קובע שהאימייל מוגבל לעד 150 תווים
            entity.Property(e => e.Email).HasMaxLength(150);

            // קובע שהסיסמה היא שדה חובה
            entity.Property(e => e.Password).IsRequired();
        });
    }
}
