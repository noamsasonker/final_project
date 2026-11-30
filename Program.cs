// ייבוא ספריות בסיסיות לניהול השרת, מסד הנתונים והקבצים
using System.Net.WebSockets;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.AspNetCore.StaticFiles;
using Scalar.AspNetCore;
using FinalProject.Data;
using FinalProject.Services;

// שלב 1: יצירת בונה האפליקציה (Builder) שמכין את הגדרות השרת
var builder = WebApplication.CreateBuilder(args);

// טעינת קובץ סודות ומפתחות רגישים אם קיים במחשב
builder.Configuration.AddJsonFile("appsettings.secrets.json", optional: true, reloadOnChange: true);
builder.Configuration.AddJsonFile("etemp.json", optional: true, reloadOnChange: true);

// שליפת מחרוזת החיבור ל-SQL Server מקובץ ההגדרות
string connectionString = builder.Configuration.GetConnectionString("DefaultConnection")!;

// חיבור מסד הנתונים באמצעות Entity Framework Core
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// פתיחת הרשאות CORS כדי שהאתר יוכל לפנות לשרת מכל כתובת
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

// הפעלת זיכרון מהיר (MemoryCache) לשמירת סשנים וטוקנים
builder.Services.AddMemoryCache();

// רישום שירות הטוקנים - מופע חדש לכל בקשת HTTP (Scoped)
builder.Services.AddScoped<ITokenService, TokenService>();

// רישום מנהל איפוס הסיסמאות - מופע יחיד לאורך כל ריצת השרת (Singleton)
builder.Services.AddSingleton<IPasswordResetManager, PasswordResetManager>();

// רישום שירות שליחת האימיילים (Scoped)
builder.Services.AddScoped<IEmailService, EmailService>();

// הפעלת הבקרים (Controllers) שקולטים בקשות מהמשתמש
builder.Services.AddControllers();

// הפעלת מחולל תיעוד ה-API
builder.Services.AddOpenApi();

// שלב 2: בניית השרת
var app = builder.Build();

// שלב 3: בדיקת מסד הנתונים והזנת משתמש המנהל בעליית השרת
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var logger = services.GetRequiredService<ILogger<Program>>();
    try
    {
        var context = services.GetRequiredService<AppDbContext>();

        // יצירת מסד הנתונים והטבלאות אם הם עדיין לא קיימים
        context.Database.EnsureCreated();

        // הרחבת עמודת הסיסמה ל-255 תווים כדי שיהיה מקום להצפנת PBKDF2
        try
        {
            context.Database.ExecuteSqlRaw(@"
                IF EXISTS (
                    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
                    WHERE TABLE_NAME = 'Users' 
                    AND COLUMN_NAME = 'Password' 
                    AND CHARACTER_MAXIMUM_LENGTH < 255 AND CHARACTER_MAXIMUM_LENGTH > 0
                )
                BEGIN
                    ALTER TABLE Users ALTER COLUMN Password NVARCHAR(255) NOT NULL;
                END
            ");
        }
        catch { }

        // וידוא קיום משתמש המנהל במסד הנתונים
        try
        {
            var adminUser = context.Users.FirstOrDefault(u => 
                u.Username == "נועם ששונקר" || 
                u.Username == "נועם" || 
                u.Email == "noamsasonker2@gmail.com" || 
                u.Email == "noamsasonker2@gmailcom");

            if (adminUser == null)
            {
                context.Users.Add(new FinalProject.Models.User
                {
                    Username = "נועם ששונקר",
                    Email = "noamsasonker2@gmail.com",
                    Password = PasswordHasher.Hash("NOamop2008!")
                });
                context.SaveChanges();
                logger.LogInformation("Admin user 'נועם ששונקר' seeded successfully.");
            }
            else
            {
                adminUser.Username = "נועם ששונקר";
                adminUser.Email = "noamsasonker2@gmail.com";
                adminUser.Password = PasswordHasher.Hash("NOamop2008!");
                context.SaveChanges();
                logger.LogInformation("Admin user 'נועם ששונקר' credentials updated successfully.");
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning("Notice on admin seed: {Message}", ex.Message);
        }

        logger.LogInformation("Connected to database successfully.");
    }
    catch (Exception ex)
    {
        logger.LogWarning("Notice on database init: {Message}", ex.Message);
    }
}

// שלב 4: הגדרת צינור הבקשות (Pipeline)

// הצגת מפרט ה-OpenAPI
app.MapOpenApi();

// הפעלת ממשק התיעוד היפה של Scalar בנתיב /scalar/v1
app.MapScalarApiReference();

// הפניה אוטומטית מ-swagger הישן אל ממשק Scalar
app.MapGet("/swagger", () => Results.Redirect("/scalar/v1"));

// הפעלת הרשאות ה-CORS
app.UseCors("AllowAll");

// הפעלת מנוע ה-WebSockets
app.UseWebSockets();

// ניתוב נתיב הסוקט לבדיקת דופק השרת
app.Map("/ws/status", ServerStatusSocket.CheckStatus);

// שכבת אבטחה (Middleware): חסימת גישה לקבצי קוד רגישים וקבצי הגדרות
app.Use(async (context, next) =>
{
    string path = context.Request.Path.Value ?? "";

    // אם זו פנייה רגילה לקובץ (ולא לנתיב API או סוקט)
    bool isApi = path.StartsWith("/api", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/ws", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/openapi", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/scalar", StringComparison.OrdinalIgnoreCase);

    if (!isApi)
    {
        string extension = Path.GetExtension(path).ToLowerInvariant();

        // רשימה שחורה של קבצים שאסור למשתמש רגיל להוריד
        var blockedFiles = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            ".json", ".cs", ".log", ".db", ".env", ".csv", ".csproj", ".sln", ".config"
        };

        if (blockedFiles.Contains(extension) ||
            path.Contains("appsettings", StringComparison.OrdinalIgnoreCase) ||
            path.Contains("secrets", StringComparison.OrdinalIgnoreCase) ||
            path.Contains(".git", StringComparison.OrdinalIgnoreCase))
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            await context.Response.WriteAsync("Forbidden: Access to this file is blocked.");
            return;
        }
    }

    await next();
});

// הגדרת סוגי הקבצים המותרים לגלישה (HTML, CSS, JS, תמונות)
var staticFileTypes = new FileExtensionContentTypeProvider();
staticFileTypes.Mappings.Clear();
staticFileTypes.Mappings[".html"] = "text/html";
staticFileTypes.Mappings[".htm"] = "text/html";
staticFileTypes.Mappings[".css"] = "text/css";
staticFileTypes.Mappings[".js"] = "application/javascript";
staticFileTypes.Mappings[".mjs"] = "application/javascript";
staticFileTypes.Mappings[".png"] = "image/png";
staticFileTypes.Mappings[".jpg"] = "image/jpeg";
staticFileTypes.Mappings[".jpeg"] = "image/jpeg";
staticFileTypes.Mappings[".gif"] = "image/gif";
staticFileTypes.Mappings[".svg"] = "image/svg+xml";
staticFileTypes.Mappings[".ico"] = "image/x-icon";
staticFileTypes.Mappings[".webp"] = "image/webp";

// הגדרת ספק הקבצים מתיקיית הפרויקט הנוכחית
var projectFileProvider = new PhysicalFileProvider(Directory.GetCurrentDirectory());

// מאפשר לגלוש לקבצי ברירת מחדל כמו index.html
var defaultFilesOptions = new DefaultFilesOptions
{
    FileProvider = projectFileProvider,
    RequestPath = ""
};
defaultFilesOptions.DefaultFileNames.Clear();
defaultFilesOptions.DefaultFileNames.Add("index.html");
app.UseDefaultFiles(defaultFilesOptions);

// מאפשר הגשת דפי האתר (login.html, admin.html, index.html, app.html) ישירות מתיקיית הפרויקט
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = projectFileProvider,
    RequestPath = "",
    ContentTypeProvider = staticFileTypes,
    ServeUnknownFileTypes = false
});

// הפניה ישירה מנתיב השורש אל index.html
app.MapGet("/", () => Results.Redirect("/index.html"));

// הפעלת מנגנון אימות ההרשאות
app.UseAuthorization();

// חיבור כל נתיבי ה-Controllers לשרת
app.MapControllers();

// שלב 5: הפעלת השרת
app.Run();
