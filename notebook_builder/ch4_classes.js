module.exports = {
    render: () => `
    <section class="chapter-card" id="ch4">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ד' • ניתוח מחלקות ו-OOP</span>
            <h2 class="chapter-title">פרק ד' – מחלקות (Classes) וארכיטקטורת מונחית-עצמים</h2>
            <p class="chapter-subtitle">סקירה מעמיקה של כל מחלקה בפרויקט: שדות, מאפיינים, בנאי הזרקת תלויות (DI), שיטות וקשרים בין עצמים.</p>
        </div>

        <div class="speech-box">
            <div class="speech-box-title">🧠 מה להסביר לבוחן על מושג המחלקה (Class) בפרויקט:</div>
            <div class="speech-box-text">
                "מחלקה (Class) היא תבנית (Blueprint) המגדירה מאפיינים (Properties) והתנהגויות (Methods). בפרויקט שלי השתמשתי במחלקות חמישה תפקידים מוגדרים, כולל <strong>הורשה (Inheritance)</strong>:
                1. <strong>Entity Models (WalletEntity כמחלקת בסיס, ומתחתיה WalletAccount, WalletTransaction, Contact, CreditCard, BankAccount, SavingsGoal, Notification, ו-User):</strong> ייצוג טבלאות הנתונים ב-SQL Server כולל פעולות עסקיות כמו <code>Deposit</code> ו-<code>Withdraw</code>.
                2. <strong>Data Access (AppDbContext):</strong> ניהול החיבור והשאילתות מול המסד.
                3. <strong>Controllers (AuthController, WalletController, AdminController):</strong> קליטת בקשות HTTPS והחזרת תשובות JSON.
                4. <strong>Services &amp; TCP Sockets (TokenService, PasswordResetManager, EmailService, TcpWalletServer, TcpClientHandler, CryptoHelper):</strong> לוגיקה עסקית, הצפנה וניהול סוקטים מבוסס Thread לכל לקוח.
                5. <strong>DTOs:</strong> מבני נתונים להעברה מאובטחת עם מגבלות אורך ותקינות קלט."
            </div>
        </div>

        <!-- 1. User Class -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.25rem; margin-bottom: 10px;">1. המחלקה User (ישויות מסד הנתונים)</h3>
            <p style="font-size: 0.95rem; margin-bottom: 12px;"><strong>קובץ:</strong> <code>Models/User.cs</code> | <strong>תפקיד:</strong> מייצגת רשומת משתמש בטבלה <code>Users</code>.</p>
            <div class="table-wrap">
                <table class="custom-table">
                    <thead>
                        <tr><th>מאפיין (Property)</th><th>סוג נתונים</th><th>הגדרות ו-Annotations</th><th>הסבר תפקיד</th></tr>
                    </thead>
                    <tbody>
                        <tr><td><code>UserID</code></td><td><code>int</code></td><td><code>[Key], [DatabaseGenerated(Identity)]</code></td><td>מזהה ייחודי ראשי, מתקדם ב-1 בכל רשומה חדשה.</td></tr>
                        <tr><td><code>Username</code></td><td><code>string</code></td><td><code>[Required], [MaxLength(100)]</code></td><td>שם המשתמש (שדה חובה ייחודי).</td></tr>
                        <tr><td><code>Email</code></td><td><code>string?</code></td><td><code>[MaxLength(150)]</code></td><td>כתובת אימייל (Nullable, יכול להיות ריק).</td></tr>
                        <tr><td><code>Password</code></td><td><code>string</code></td><td><code>[Required]</code></td><td>האש הסיסמה המוצפנת (נשמרת במחרוזת בפורמט PBKDF2).</td></tr>
                    </tbody>
                </table>
            </div>
            <p style="font-size: 0.92rem; color: var(--text-secondary);"><strong>כיצד נוצר אובייקט?</strong> ע"י <code>new User { Username = cleanUsername, Email = cleanEmail, Password = PasswordHasher.Hash(...) }</code> בעת הרשמה רגילה או יצירה ע"י מנהל.</p>
        </div>

        <!-- 2. AppDbContext Class -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.25rem; margin-bottom: 10px;">2. המחלקה AppDbContext (שכבת ה-ORM)</h3>
            <p style="font-size: 0.95rem; margin-bottom: 12px;"><strong>קובץ:</strong> <code>Data/AppDbContext.cs</code> | <strong>יורשת מ-:</strong> <code>DbContext</code> של Entity Framework Core.</p>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.94rem;">
                <li><strong>מאפיינים:</strong> <code>public DbSet&lt;User&gt; Users { get; set; }</code> – מאפשר לבצע פעולות CRUD (Create, Read, Update, Delete) על טבלת המשתמשים ב-SQL.</li>
                <li><strong>בנאי (Constructor):</strong> <code>public AppDbContext(DbContextOptions&lt;AppDbContext&gt; options) : base(options)</code> – מקבל דרך מנגנון ה-Dependency Injection את הגדרות החיבור (UseSqlServer ומחרוזת ההתחברות).</li>
                <li><strong>פעולות:</strong> <code>OnModelCreating(ModelBuilder modelBuilder)</code> – מגדיר באופן מפורש (Fluent API) את שם הטבלה ("Users"), מפתח ראשי, ואורכי עמודות.</li>
            </ul>
        </div>

        <!-- 3. AuthController Class -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.25rem; margin-bottom: 10px;">3. המחלקה AuthController (בקר האותנטיקציה)</h3>
            <p style="font-size: 0.95rem; margin-bottom: 12px;"><strong>קובץ:</strong> <code>Controllers/AuthController.cs</code> | <strong>יורשת מ-:</strong> <code>ControllerBase</code> | <strong>קידומת נתיב:</strong> <code>[Route("api")]</code></p>
            <p style="font-size: 0.92rem; margin-bottom: 10px;"><strong>הזרקת תלויות (Constructor Injection):</strong></p>
            <div class="code-block-container" style="margin: 10px 0;">
                <div class="code-block-content" style="padding: 10px 14px; font-size: 0.84rem;">public AuthController(
    AppDbContext context,
    ILogger&lt;AuthController&gt; logger,
    IConfiguration configuration,
    IEmailService emailService,
    ITokenService tokenService,
    IPasswordResetManager resetManager)</div>
            </div>
            <p style="font-size: 0.92rem; color: var(--text-secondary); line-height: 1.7;">
                הבנאי מקבל את כל השירותים הדרושים ממיכל ה-DI ללא תלות ישירה (Inversion of Control - IoC), מה שמאפשר תחזוקה נוחה ובדיקות יחידה (Unit Tests).
            </p>
        </div>

        <!-- 4. TokenService & UserSession -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.25rem; margin-bottom: 10px;">4. המחלקות TokenService ו-UserSession (ניהול טוקנים)</h3>
            <p style="font-size: 0.95rem; margin-bottom: 12px;"><strong>קובץ:</strong> <code>Services/TokenService.cs</code> ו-<code>ITokenService.cs</code></p>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.94rem;">
                <li><strong>UserSession:</strong> אובייקט POCO המאחסן בזיכרון ה-RAM: <code>UserID</code>, <code>Username</code>, <code>Email</code>, <code>IsAdmin</code>, <code>CreatedAt</code>.</li>
                <li><strong>TokenService:</strong> ממשק את <code>ITokenService</code>. מקבל בבנאי את <code>IMemoryCache</code> ומנהל את יצירת הטוקנים (<code>RandomNumberGenerator.GetBytes(32)</code>), בדיקת תקינותם ומחיקתם בהתנתקות.</li>
            </ul>
        </div>

        <!-- 5. PasswordResetManager & PasswordResetRecord -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.25rem; margin-bottom: 10px;">5. המחלקות PasswordResetManager ו-PasswordResetRecord (מנוע איפוס סיסמאות)</h3>
            <p style="font-size: 0.95rem; margin-bottom: 12px;"><strong>קובץ:</strong> <code>Services/PasswordResetManager.cs</code> ו-<code>IPasswordResetManager.cs</code></p>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.94rem;">
                <li><strong>PasswordResetRecord:</strong> אובייקט המכיל את קוד האימות (6 ספרות), זמן יצירה, זמן תפוגה (10 דקות), זמן שליחה אחרונה (לבדיקת Cooldown של 60 שניות), מונה ניסיונות שגויים (FailedAttempts), ודגל שימוש (IsUsed).</li>
                <li><strong>PasswordResetManager:</strong> מנהל את הנתונים באמצעות <code>ConcurrentDictionary&lt;string, PasswordResetRecord&gt;</code> – מבנה נתונים בטוח לתהליכונים מקבילים (Thread-Safe) המונע התנגשויות (Race Conditions).</li>
            </ul>
        </div>

        <!-- 6. Client Classes: RivoStore -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.25rem; margin-bottom: 10px;">6. מחלקת צד הלקוח: RivoStore (סנכרון מול השרת)</h3>
            <p style="font-size: 0.95rem; margin-bottom: 12px;"><strong>קובץ:</strong> <code>app.js</code> | <strong>סביבה:</strong> Client-Side JavaScript (ES6 Class)</p>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.94rem;">
                <li><strong>תפקיד:</strong> ניהול מצב הארנק בדפדפן וסנכרון מלא מול השרת (<code>/api/wallet</code>). כל היתרות, ההעברות, אנשי הקשר, הכרטיסים והיעדים נשמרים ב-<strong>SQL Server</strong> ולא ב-localStorage (ב-localStorage נשמר רק טוקן ההתחברות <code>rivo_token</code>).</li>
                <li><strong>שדות מופע (Instance Properties):</strong>
                    <code>this.token</code>, <code>this.currentUser</code> (שם, מזהה, אימייל, <code>isAdmin</code>), <code>this.data</code> (הארנק שנטען מהשרת).
                </li>
                <li><strong>שיטות ליבה:</strong>
                    <code>save()</code>, <code>transfer(...)</code>, <code>requestMoney(...)</code>, <code>deposit(...)</code>, <code>addContact(...)</code>, <code>addGoal(...)</code>, <code>depositToGoal(...)</code>.
                </li>
            </ul>
        </div>
    </section>
    `
};
