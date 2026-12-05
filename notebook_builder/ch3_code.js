module.exports = {
    render: () => `
    <section class="chapter-card" id="ch3">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ג' • הסבר קוד שורה אחר שורה</span>
            <h2 class="chapter-title">פרק ג' – פירוק מעמיק והסבר שורה-אחר-שורה של קוד הליבה</h2>
            <p class="chapter-subtitle">ניתוח מדויק של שורות הקוד הקריטיות: משמעות המילים, הפעולה שמתרחשת ברמת המעבד והזיכרון, מדוע נבחרה הדרך הזו, ומה יקרה אם נשנה את הקוד.</p>
        </div>

        <!-- Section 3.1: Program.cs Core Breakdown -->
        <h3 style="font-size: 1.35rem; color: var(--primary); margin: 28px 0 16px;">3.1 Program.cs – בניית השרת, הזרקת תלויות וה-Security Middleware</h3>

        <div class="code-block-container">
            <div class="code-block-header">
                <span>Program.cs (Lines 11-53) - Builder & Service Registration</span>
                <span>C# .NET 9</span>
            </div>
            <div class="code-block-content">var builder = WebApplication.CreateBuilder(args);
string connectionString = builder.Configuration.GetConnectionString("DefaultConnection")!;
builder.Services.AddDbContext&lt;AppDbContext&gt;(options => options.UseSqlServer(connectionString));
builder.Services.AddCors(options => {
    options.AddPolicy("AllowAll", policy => {
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
    });
});
builder.Services.AddMemoryCache();
builder.Services.AddScoped&lt;ITokenService, TokenService&gt;();
builder.Services.AddSingleton&lt;IPasswordResetManager, PasswordResetManager&gt;();
builder.Services.AddScoped&lt;IEmailService, EmailService&gt;();
builder.Services.AddControllers();
var app = builder.Build();</div>
        </div>

        <div class="table-wrap">
            <table class="custom-table">
                <thead>
                    <tr>
                        <th style="width: 25%;">שורת קוד</th>
                        <th style="width: 35%;">משמעות מילים ופעולה בפועל</th>
                        <th style="width: 40%;">השלכות ומה יקרה אם נמחק / נשנה</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><code>var builder = WebApplication.CreateBuilder(args);</code></td>
                        <td>מאתחל אובייקט מסוג <code>WebApplicationBuilder</code> האחראי על הגדרת סביבת הריצה, קריאת קבצי הגדרות (Configuration), רישום שירותים ל-DI ויומני רישום (Logging).</td>
                        <td>שורה חובה בכל אפליקציית ASP.NET Core מודרנית (Minimal API). מחיקתה תגרום לשגיאת קומפילציה ולא ניתן יהיה לבנות את השרת כלל.</td>
                    </tr>
                    <tr>
                        <td><code>string connectionString = ...GetConnectionString(...)!;</code></td>
                        <td>קורא מקובץ <code>appsettings.json</code> את המחרוזת תחת המפתח <code>ConnectionStrings:DefaultConnection</code>. סימן הקריאה (<code>!</code>) הוא Null-forgiving operator המבטיח לקומפיילר שהמחרוזת אינה null.</td>
                        <td>אם נמחק את השורה או נשנה את שם המפתח, מחרוזת החיבור תהיה ריקה וניסיון החיבור ל-SQL Server ייכשל בזמן עליית השרת (Runtime Exception).</td>
                    </tr>
                    <tr>
                        <td><code>builder.Services.AddDbContext&lt;AppDbContext&gt;(...)</code></td>
                        <td>רושם את מחלקת ה-Context כ-Scoped Service במיכל ה-DI, ומגדיר להשתמש בספק SQL Server עם מחרוזת החיבור שנשלפה.</td>
                        <td>ללא שורה זו, ה-Controllers לא יוכלו לקבל את <code>AppDbContext</code> בבנאי שלהם, והשרת יקרוס עם שגיאת <code>InvalidOperationException: Unable to resolve service for type 'AppDbContext'</code>.</td>
                    </tr>
                    <tr>
                        <td><code>builder.Services.AddMemoryCache();</code></td>
                        <td>מקצה ומפעיל את שירות <code>IMemoryCache</code> בזיכרון ה-RAM של השרת.</td>
                        <td>הכרחי עבור <code>TokenService</code> ששומר את סשן המשתמשים בזיכרון. ללא שורה זו, הזרקת <code>IMemoryCache</code> ב-TokenService תיכשל והמשתמשים לא יוכלו להתחבר.</td>
                    </tr>
                    <tr>
                        <td><code>builder.Services.AddScoped&lt;ITokenService, TokenService&gt;();</code></td>
                        <td>רושם את שירות הטוקנים ברמת מחזור חיים <strong>Scoped</strong> (מופע חדש לכל בקשת HTTP).</td>
                        <td>מבטיח שהשירות נוצר עבור כל בקשת HTTP ומנוקה בסיומה, תוך שיתוף אותו מופע בין הבקרים באותה בקשה.</td>
                    </tr>
                    <tr>
                        <td><code>builder.Services.AddSingleton&lt;IPasswordResetManager, PasswordResetManager&gt;();</code></td>
                        <td>רושם את מנהל איפוס הסיסמאות ברמת <strong>Singleton</strong> (מופע יחיד לאורך כל חיי השרת).</td>
                        <td><strong>קריטי ביותר!</strong> אם היינו רושמים אותו כ-Scoped או Transient, מילון קודי האימות וזמני ה-Cooldown היה מתאפס בסיום כל בקשת HTTP, והמשתמש לעולם לא היה יכול לאמת את הקוד שלו!</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="code-block-container">
            <div class="code-block-header">
                <span>Program.cs (Lines 180-213) - Security Middleware (חסימת קבצים רגישים)</span>
                <span>C# .NET 9</span>
            </div>
            <div class="code-block-content">app.Use(async (context, next) =>
{
    string path = context.Request.Path.Value ?? "";
    bool isApi = path.StartsWith("/api", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/ws", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/openapi", StringComparison.OrdinalIgnoreCase) ||
                 path.StartsWith("/scalar", StringComparison.OrdinalIgnoreCase);

    if (!isApi)
    {
        string extension = Path.GetExtension(path).ToLowerInvariant();
        var blockedFiles = new HashSet&lt;string&gt;(StringComparer.OrdinalIgnoreCase)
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
});</div>
        </div>

        <div class="speech-box">
            <div class="speech-box-title">🛡️ למה השורה הזאת קריטית ואיך להסביר אותה לבוחן:</div>
            <div class="speech-box-text">
                "מכיוון שהפעלתי <code>UseStaticFiles</code> כדי להגיש דפי HTML ישירות מתיקיית הפרויקט, משתמש זדוני היה יכול לפתוח דפדפן ולכתוב <code>/Program.cs</code> או <code>/appsettings.json</code> ולהוריד את קוד המקור, את מחרוזת החיבור ל-SQL Server ואת מפתחות ה-API! ה-Middleware הזה מיירט כל בקשה <strong>לפני</strong> שהיא מגיעה למגיש הקבצים הסטטיים. אם הבקשה היא לסיומת קוד, קובץ הגדרות, מסד נתונים או תיקיית git – השרת חוסם אותה מיד עם <code>403 Forbidden</code> ועוצר את הצינור ב-<code>return</code> ללא קריאה ל-<code>next()</code>!"
            </div>
        </div>

        <!-- Section 3.2: PasswordHasher.cs Breakdown -->
        <h3 style="font-size: 1.35rem; color: var(--primary); margin: 34px 0 16px;">3.2 PasswordHasher.cs – הצפנה מתקדמת ומניעת Timing Attacks</h3>

        <div class="code-block-container">
            <div class="code-block-header">
                <span>PasswordHasher.cs (Lines 18-42) - PBKDF2 Hashing Algorithm</span>
                <span>C# .NET 9</span>
            </div>
            <div class="code-block-content">public static string Hash(string password)
{
    if (string.IsNullOrEmpty(password)) return string.Empty;

    byte[] salt = RandomNumberGenerator.GetBytes(SaltSize); // 16 random bytes

    byte[] hash = Rfc2898DeriveBytes.Pbkdf2(
        Encoding.UTF8.GetBytes(password),
        salt,
        Iterations, // 600,000 iterations
        HashAlgorithmName.SHA256,
        KeySize); // 32 bytes

    string saltBase64 = Convert.ToBase64String(salt);
    string hashBase64 = Convert.ToBase64String(hash);

    return "pbkdf2$" + Iterations + "$" + saltBase64 + "$" + hashBase64;
}</div>
        </div>

        <div class="table-wrap">
            <table class="custom-table">
                <thead>
                    <tr>
                        <th>חלק בקוד</th>
                        <th>הסבר הנדסי ומטרת הבחירה</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><code>RandomNumberGenerator.GetBytes(16)</code></td>
                        <td>מייצר 16 בתים קריפטוגרפיים אקראיים אמיתיים (CSPRNG). ה-Salt מבטיח שגם אם 100 משתמשים יבחרו את הסיסמה "123456", ההאש של כל אחד מהם במסד יהיה שונה לחלוטין! זה מגן במאה אחוז מפני טבלאות Rainbow Tables מוכנות מראש.</td>
                    </tr>
                    <tr>
                        <td><code>Rfc2898DeriveBytes.Pbkdf2(...)</code></td>
                        <td>מריץ את אלגוריתם ה-Key Derivation התקני (RFC 2898) תוך שימוש ב-SHA-256 וב-600,000 סבבים. העלות החישובית הגבוהה הופכת ניסיונות פיצוח ב-GPU (כרטיסי מסך) לבלתי ישימים.</td>
                    </tr>
                    <tr>
                        <td><code>"pbkdf2$100000$salt$hash"</code></td>
                        <td>מבנה אחסון סטנדרטי (Modular Crypt Format). מאפשר לשרת לדעת בעתיד באיזה אלגוריתם וכמה איטרציות נשמרה הסיסמה מבלי לשנות את מבנה הטבלה.</td>
                    </tr>
                    <tr>
                        <td><code>CryptographicOperations.FixedTimeEquals(...)</code></td>
                        <td>בפונקציה <code>Verify</code>, במקום לבצע השוואת מחרוזות רגילה (<code>==</code>) שעוצרת בתו השגוי הראשון ומאפשרת Timing Attacks, הפונקציה מבצעת השוואת זמנים קבועה (Constant-Time Comparison) של כל הבתים תמיד!</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Section 3.3: AuthController.cs Login Breakdown -->
        <h3 style="font-size: 1.35rem; color: var(--primary); margin: 34px 0 16px;">3.3 AuthController.cs – לוגיקת ההתחברות (Login) ושיפור אבטחה שקט</h3>

        <div class="code-block-container">
            <div class="code-block-header">
                <span>AuthController.cs (Lines 43-120) - Login Action</span>
                <span>C# .NET 9</span>
            </div>
            <div class="code-block-content">[HttpPost("login")]
public async Task&lt;IActionResult&gt; Login([FromBody] LoginRequest request)
{
    if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
        return BadRequest(new ApiResponse { Success = false, Message = "חובה למלא שם משתמש/אימייל וסיסמה" });

    string cleanInput = request.Username.Trim();

    var user = await _context.Users.FirstOrDefaultAsync(u =>
        u.Username == cleanInput ||
        (u.Email != null && u.Email.ToLower() == cleanInput.ToLower()));

    if (user == null)
        return Unauthorized(new ApiResponse { Success = false, Message = "שם משתמש/אימייל או סיסמה שגויים" });

    bool passwordOk = PasswordHasher.Verify(request.Password, user.Password);

    if (!passwordOk)
        return Unauthorized(new ApiResponse { Success = false, Message = "שם משתמש/אימייל או סיסמה שגויים" });

    // שדרוג שקט להצפנת PBKDF2 במידה והמשתמש נוצר בעבר
    if (!PasswordHasher.IsPbkdf2(user.Password))
    {
        user.Password = PasswordHasher.Hash(request.Password);
        await _context.SaveChangesAsync();
    }

    string token = _tokenService.CreateToken(user);
    bool isAdmin = TokenService.IsAdminUser(user.Username, user.Email);

    return Ok(new ApiResponse {
        Success = true,
        Message = "התחברת בהצלחה!",
        Token = token,
        User = new UserDto { UserID = user.UserID, Username = user.Username, Email = user.Email, IsAdmin = isAdmin }
    });
}</div>
        </div>

        <div class="table-wrap">
            <table class="custom-table">
                <thead>
                    <tr>
                        <th>שורה ומנגנון</th>
                        <th>הסבר והחלטה עיצובית</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><code>[FromBody] LoginRequest request</code></td>
                        <td>מורה למנגנון ה-Model Binding של ASP.NET Core לקרוא את גוף הבקשה (HTTP Request Body) מפורמט JSON ולהמיר אותו ישירות לאובייקט C# מסוג <code>LoginRequest</code>.</td>
                    </tr>
                    <tr>
                        <td><code>FirstOrDefaultAsync(u => u.Username == cleanInput || ...)</code></td>
                        <td>שאילתת LINQ אסינכרונית מתורגמת ישירות לפקודת <code>SELECT TOP 1 * FROM Users WHERE ...</code> ב-SQL Server. הפעולה אסינכרונית (<code>await</code>), מה שמשחרר את ה-Thread של השרת לטפל בבקשות אחרות בזמן ש-SQL מבצע את החיפוש.</td>
                    </tr>
                    <tr>
                        <td>הודעת שגיאה עמומה ("שם משתמש או סיסמה שגויים")</td>
                        <td>החלטת אבטחה קריטית (User Enumeration Prevention): לא אומרים למשתמש "המשתמש לא קיים" או "הסיסמה לא נכונה", אלא הודעה אחידה כדי שתוקף לא יוכל לגלות אילו שמות משתמש קיימים במערכת.</td>
                    </tr>
                    <tr>
                        <td>שדרוג שקט (Transparent Migration)</td>
                        <td>אם המשתמש נרשם במקור בגרסה ישנה של המערכת שבה ההצפנה הייתה פשוטה יותר, ברגע שהוא מקליד את הסיסמה הנכונה השרת מצפין אותה מחדש ב-PBKDF2 ושומר במסד הנתונים מבלי להפריע למשתמש!</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
    `
};
