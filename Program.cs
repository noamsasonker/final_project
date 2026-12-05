using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Scalar.AspNetCore;
using FinalProject.Data;
using FinalProject.Models;
using FinalProject.Services;

var builder = WebApplication.CreateBuilder(args);

// טעינת קובצי סודות מקומיים (מוחרגים מ-Git)
builder.Configuration.AddJsonFile("appsettings.secrets.json", optional: true, reloadOnChange: true);
builder.Configuration.AddJsonFile("etemp.json", optional: true, reloadOnChange: true);

// הגבלת גודל גוף בקשה (הגנה מפני DoS)
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 1024 * 1024; // 1 MB
});

string connectionString = builder.Configuration.GetConnectionString("DefaultConnection")!;

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

// הגבלת קצב בקשות (Rate Limiter) לנקודות התחברות והרשמה
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 15,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

builder.Services.AddMemoryCache();
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddSingleton<IPasswordResetManager, PasswordResetManager>();
builder.Services.AddScoped<IEmailService, EmailService>();

// רישום שרת הסוקטים המוצפן (TCP) כרקע קבוע
builder.Services.AddSingleton<TcpWalletServer>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<TcpWalletServer>());

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// אתחול מסד הנתונים והתאמת טבלאות קיימות
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var logger = services.GetRequiredService<ILogger<Program>>();
    try
    {
        var context = services.GetRequiredService<AppDbContext>();
        context.Database.EnsureCreated();

        // שדרוג בטוח של מסד נתונים קיים (הוספת עמודות וטבלאות חדשות אם חסרות)
        try
        {
            context.Database.ExecuteSqlRaw(@"
                IF COL_LENGTH('Users', 'IsAdmin') IS NULL
                    ALTER TABLE Users ADD IsAdmin BIT NOT NULL DEFAULT 0;
                IF COL_LENGTH('Users', 'Phone') IS NULL
                    ALTER TABLE Users ADD Phone NVARCHAR(30) NULL;

                IF OBJECT_ID('WalletAccounts', 'U') IS NULL
                CREATE TABLE WalletAccounts (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserID INT NOT NULL UNIQUE,
                    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    Balance DECIMAL(18,2) NOT NULL DEFAULT 0
                );

                IF OBJECT_ID('WalletTransactions', 'U') IS NULL
                CREATE TABLE WalletTransactions (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserID INT NOT NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    ReferenceId NVARCHAR(30) NOT NULL,
                    Title NVARCHAR(120) NOT NULL,
                    Category NVARCHAR(60) NOT NULL,
                    Type NVARCHAR(10) NOT NULL,
                    Amount DECIMAL(18,2) NOT NULL,
                    Status NVARCHAR(20) NOT NULL,
                    Source NVARCHAR(100) NOT NULL,
                    Note NVARCHAR(250) NOT NULL
                );

                IF OBJECT_ID('Contacts', 'U') IS NULL
                CREATE TABLE Contacts (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserID INT NOT NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    Name NVARCHAR(100) NOT NULL,
                    Phone NVARCHAR(30) NOT NULL,
                    Email NVARCHAR(150) NULL
                );

                IF OBJECT_ID('CreditCards', 'U') IS NULL
                CREATE TABLE CreditCards (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserID INT NOT NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    Brand NVARCHAR(40) NOT NULL,
                    Name NVARCHAR(80) NOT NULL,
                    LastDigits NVARCHAR(4) NOT NULL,
                    Expiry NVARCHAR(10) NOT NULL,
                    HolderName NVARCHAR(100) NOT NULL,
                    IsFrozen BIT NOT NULL DEFAULT 0,
                    BgGradient NVARCHAR(150) NOT NULL
                );

                IF OBJECT_ID('BankAccounts', 'U') IS NULL
                CREATE TABLE BankAccounts (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserID INT NOT NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    BankName NVARCHAR(80) NOT NULL,
                    Branch NVARCHAR(20) NOT NULL,
                    AccountMasked NVARCHAR(30) NOT NULL,
                    HolderName NVARCHAR(100) NOT NULL,
                    IsVerified BIT NOT NULL DEFAULT 1
                );

                IF OBJECT_ID('SavingsGoals', 'U') IS NULL
                CREATE TABLE SavingsGoals (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserID INT NOT NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    Title NVARCHAR(100) NOT NULL,
                    CurrentAmount DECIMAL(18,2) NOT NULL DEFAULT 0,
                    TargetAmount DECIMAL(18,2) NOT NULL,
                    Icon NVARCHAR(10) NOT NULL
                );

                IF OBJECT_ID('Notifications', 'U') IS NULL
                CREATE TABLE Notifications (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserID INT NOT NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    Title NVARCHAR(120) NOT NULL,
                    Description NVARCHAR(300) NOT NULL,
                    IsUnread BIT NOT NULL DEFAULT 1,
                    Type NVARCHAR(30) NOT NULL
                );
            ");
        }
        catch (Exception ex)
        {
            logger.LogWarning("Schema check notice: {Message}", ex.Message);
        }

        // יצירת מנהל מערכת רק אם עדיין לא קיים, מקובץ התצורה המקומי או ממשתנה סביבה (ללא סיסמה בקוד וללא דריסה)
        try
        {
            bool hasAdmin = context.Users.Any(u => u.IsAdmin);
            if (!hasAdmin)
            {
                string? adminUsername = Environment.GetEnvironmentVariable("RIVO_ADMIN_USERNAME") ?? builder.Configuration["AdminSeed:Username"];
                string? adminEmail = Environment.GetEnvironmentVariable("RIVO_ADMIN_EMAIL") ?? builder.Configuration["AdminSeed:Email"];
                string? adminPassword = Environment.GetEnvironmentVariable("RIVO_ADMIN_PASSWORD") ?? builder.Configuration["AdminSeed:Password"];

                if (!string.IsNullOrWhiteSpace(adminUsername))
                {
                    var existingUser = context.Users.FirstOrDefault(u => u.Username == adminUsername || (adminEmail != null && u.Email == adminEmail));
                    if (existingUser != null)
                    {
                        existingUser.IsAdmin = true;
                        context.SaveChanges();
                        logger.LogInformation("Existing user promoted to Admin role.");
                    }
                    else if (!string.IsNullOrWhiteSpace(adminPassword))
                    {
                        context.Users.Add(new User
                        {
                            Username = adminUsername,
                            Email = adminEmail,
                            Password = PasswordHasher.Hash(adminPassword),
                            IsAdmin = true
                        });
                        context.SaveChanges();
                        logger.LogInformation("Initial Admin user seeded from secure configuration.");
                    }
                }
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

// טיפול גלובלי בחריגות כדי שלא ידלפו פרטי שרת
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        context.Response.ContentType = "application/json; charset=utf-8";
        await context.Response.WriteAsync("{\"success\":false,\"message\":\"אירעה שגיאה פנימית בשרת\"}");
    });
});

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

// כפיית HTTPS לכל הבקשות
app.UseHttpsRedirection();

app.MapOpenApi();
app.MapScalarApiReference();
app.MapGet("/swagger", () => Results.Redirect("/scalar/v1"));

app.UseCors("AllowAll");
app.UseRateLimiter();
app.UseWebSockets();
app.Map("/ws/status", ServerStatusSocket.CheckStatus);

// כותרות אבטחה (כולל Content-Security-Policy) וסינון גישה לקבצים רגישים
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Content-Security-Policy"] =
        "default-src 'self'; " +
        "script-src 'self' 'unsafe-inline' https://accounts.google.com https://connect.facebook.net; " +
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com; " +
        "font-src 'self' https://fonts.gstatic.com; " +
        "img-src 'self' data: https:; " +
        "connect-src 'self' wss: ws: https://accounts.google.com https://graph.facebook.com; " +
        "frame-src https://accounts.google.com https://www.facebook.com;";

    string path = context.Request.Path.Value ?? "";
    bool isApi = path.StartsWith("/api", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/ws", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/openapi", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/scalar", StringComparison.OrdinalIgnoreCase);

    if (!isApi)
    {
        string extension = Path.GetExtension(path).ToLowerInvariant();
        var blockedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            ".json", ".cs", ".log", ".db", ".env", ".csv", ".csproj", ".sln", ".config", ".md", ".docx", ".ps1"
        };

        if (blockedExtensions.Contains(extension) ||
            path.Contains("appsettings", StringComparison.OrdinalIgnoreCase) ||
            path.Contains("secrets", StringComparison.OrdinalIgnoreCase) ||
            path.Contains("etemp", StringComparison.OrdinalIgnoreCase) ||
            path.Contains("notebook_builder", StringComparison.OrdinalIgnoreCase) ||
            path.Contains("generate_master_notebook", StringComparison.OrdinalIgnoreCase) ||
            path.Contains("RivoTcpClient", StringComparison.OrdinalIgnoreCase) ||
            path.Contains(".git", StringComparison.OrdinalIgnoreCase))
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            await context.Response.WriteAsync("Forbidden: Access to this file is blocked.");
            return;
        }
    }

    await next();
});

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

var projectFileProvider = new PhysicalFileProvider(Directory.GetCurrentDirectory());

var defaultFilesOptions = new DefaultFilesOptions
{
    FileProvider = projectFileProvider,
    RequestPath = ""
};
defaultFilesOptions.DefaultFileNames.Clear();
defaultFilesOptions.DefaultFileNames.Add("index.html");
app.UseDefaultFiles(defaultFilesOptions);

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = projectFileProvider,
    RequestPath = "",
    ContentTypeProvider = staticFileTypes,
    ServeUnknownFileTypes = false
});

app.MapGet("/", () => Results.Redirect("/index.html"));

app.UseAuthorization();
app.MapControllers();

app.Run();
