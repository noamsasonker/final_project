module.exports = {
    render: () => `
    <section class="chapter-card" id="ch2">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ב' • ניתוח תיקיות וקבצים</span>
            <h2 class="chapter-title">פרק ב' – סקירה מקיפה ומלאה של כל קובץ בפרויקט (17 קבצים)</h2>
            <p class="chapter-subtitle">פירוט עמוק עבור כל קובץ בפרויקט: מטרתו, מדוע הוא נחוץ, קשריו לשאר הקבצים, המחלקות והפונקציות שבו, ונתוני הקלט והפלט.</p>
        </div>

        <!-- 1. Program.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 1. Program.cs</h3>
                <span class="type-badge">Root • C# Entry Point (264 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> שורש הפרויקט. נקודת הכניסה הראשית (Main Entry Point) של השרת.</li>
                <li><strong>מדוע הוא נחוץ?</strong> בלעדיו שרת ה-Web API לא קיים. הוא מגדיר את כל הקונפיגורציות, חיבורי מסד הנתונים, הזרקת התלויות (DI) ומדיניות האבטחה.</li>
                <li><strong>קשרים לקבצים אחרים:</strong> קורא ל-<code>AppDbContext</code>, <code>TokenService</code>, <code>EmailService</code>, <code>PasswordResetManager</code>, <code>PasswordHasher</code>, <code>ServerStatusSocket</code>, וטוען את <code>appsettings.json</code>.</li>
                <li><strong>מחלקות ופונקציות עיקריות:</strong> מכיל את <code>WebApplication.CreateBuilder</code>, <code>builder.Services.AddDbContext</code>, <code>app.Use()</code> (שכבת Security Middleware), <code>app.UseStaticFiles()</code>, <code>context.Database.EnsureCreated()</code>.</li>
                <li><strong>נתונים ומעבר מידע:</strong> טוען מחרוזת חיבור ל-SQL Server, מאתחל משתמשי Admin (נועם ששונקר, admin, Ori) ב-Seed Database, וחוסם קבצים בעלי סיומות רגישות (.cs, .json, .secrets, .git).</li>
                <li><strong>תפקיד בתהליך הכולל:</strong> מרים את שרת ה-Kestrel, מאזין בפורט 5000, ומנתב כל פנייה אל ה-Controller או הקובץ הסטטי המתאים.</li>
            </ul>
        </div>

        <!-- 2. Controllers/AuthController.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 2. Controllers/AuthController.cs</h3>
                <span class="type-badge">API Controller (556 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> תיקיית <code>Controllers/</code>. מנהל את כל בקשות ההזדהות, ההרשמה, והאימות של המשתמשים.</li>
                <li><strong>מדוע הוא נחוץ?</strong> מהווה את שער הכניסה הבטוח למשתמשי האפליקציה; מבודד את לוגיקת האותנטיקציה ומחזיר טוקנים מאובטחים.</li>
                <li><strong>קשרים לקבצים אחרים:</strong> מתקשר עם <code>AppDbContext</code> לשמירה במסד, <code>PasswordHasher</code> לאימות סיסמה, <code>TokenService</code> להנפקת טוקן, <code>PasswordResetManager</code> לניהול קוד איפוס, <code>EmailService</code> לשליחת מייל, ו-<code>AuthDtos.cs</code> לקבלת קלט.</li>
                <li><strong>פונקציות עיקריות:</strong>
                    <code>Login</code>, <code>Signup</code>, <code>GetCurrentUser (/api/me)</code>, <code>Logout</code>, <code>GoogleLogin</code>, <code>FacebookLogin</code>, <code>ForgotPassword</code>, <code>VerifyResetCode</code>, <code>ResetPassword</code>.
                </li>
                <li><strong>קלט ופלט:</strong> מקבל אובייקטי DTO בפורמט JSON (כגון <code>LoginRequest</code>, <code>SignupRequest</code>) ומחזיר <code>ApiResponse</code> עם טוקן ומזהה משתמש.</li>
                <li><strong>תפקיד בתהליך הכולל:</strong> מאפשר למשתמש להירשם, להתחבר, לאפס סיסמה במייל ב-3 שלבים, ולהישאר מחובר בבטחה.</li>
            </ul>
        </div>

        <!-- 3. Controllers/AdminController.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 3. Controllers/AdminController.cs</h3>
                <span class="type-badge">API Controller (385 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> תיקיית <code>Controllers/</code>. אחראי על פעולות ניהול המערכת, ניהול משתמשים ודשבורד.</li>
                <li><strong>מדוע הוא נחוץ?</strong> מספק נקודות קצה מאובטחות ברמת מנהל בלבד לניהול משתמשים וניטור ביצועי מסד הנתונים.</li>
                <li><strong>קשרים לקבצים אחרים:</strong> תלוי ב-<code>TokenService</code> לאימות טוקנים, ב-<code>AppDbContext</code> לשאילתות למסד הנתונים, ב-<code>PasswordHasher</code> להצפנת סיסמאות חדשות, וב-<code>admin.html</code> שמציג את הדשבורד.</li>
                <li><strong>פונקציות עיקריות:</strong>
                    <code>CheckAdminAccess</code> (שומר סף לאימות הרשאות מנהל), <code>GetAllUsers</code>, <code>CreateUser</code>, <code>UpdateUser</code>, <code>DeleteUser</code>, <code>GetStats</code>.
                </li>
                <li><strong>אבטחה פנימית:</strong> כל פעולה עוברת בדיקה של <code>CheckAdminAccess</code> המאמתת את הטוקן ב-<code>MemoryCache</code> ומוודאת שהמשתמש מוגדר כמנהל מערכת (<code>session.IsAdmin == true</code>). אם לא – מוחזר <code>403 Forbidden</code> מיד!</li>
            </ul>
        </div>

        <!-- 4. Data/AppDbContext.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 4. Data/AppDbContext.cs</h3>
                <span class="type-badge">EF Core DbContext (49 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> תיקיית <code>Data/</code>. שכבת המיפוי (ORM) המקשרת בין מחלקות C# לטבלאות ב-SQL Server.</li>
                <li><strong>מדוע הוא נחוץ?</strong> מייתר את הצורך בכתיבת שאילתות SQL גולמיות (מגן אוטומטית מ-SQL Injection באמצעות Parameterized Queries) ומנהל את שמירת השינויים במסד.</li>
                <li><strong>מאפיינים ופונקציות:</strong>
                    מכיל את המאפיין <code>public DbSet&lt;User&gt; Users { get; set; }</code> ואת הפעולה <code>OnModelCreating</code> שמגדירה מפתח ראשי, Identity אוטומטי, הגבלות אורך ועמודות חובה.
                </li>
            </ul>
        </div>

        <!-- 5. Models/User.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 5. Models/User.cs</h3>
                <span class="type-badge">Entity Model (32 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> תיקיית <code>Models/</code>. המחלקה המייצגת את ישות המשתמש בטבלת <code>Users</code> במסד הנתונים.</li>
                <li><strong>שדות הישות:</strong>
                    <code>UserID</code> (מפתח ראשי ממוספר אוטומטית), <code>Username</code> (שם משתמש ייחודי עד 100 תווים), <code>Email</code> (כתובת דוא"ל אופציונלית עד 150 תווים), ו-<code>Password</code> (האש מוצפן ב-PBKDF2).
                </li>
            </ul>
        </div>

        <!-- 6. DTOs/AuthDtos.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 6. DTOs/AuthDtos.cs</h3>
                <span class="type-badge">Data Transfer Objects (175 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> תיקיית <code>DTOs/</code>. מאגדת את כל אובייקטי העברת המידע בין ה-Frontend ל-Backend.</li>
                <li><strong>מדוע הוא נחוץ?</strong> אבטחה: מונע חשיפת ישויות ה-DB הפנימיות (מגן מפני Over-Posting), ומאפשר בדיקות תקינות קלט באמצעות DataAnnotations (כמו <code>[Required]</code>, <code>[EmailAddress]</code>, <code>[MinLength(6)]</code>).</li>
                <li><strong>מחלקות עיקריות בקובץ:</strong>
                    <code>LoginRequest</code>, <code>SignupRequest</code>, <code>GoogleLoginRequest</code>, <code>FacebookLoginRequest</code>, <code>UserDto</code>, <code>ApiResponse</code>, <code>ForgotPasswordRequest</code>, <code>VerifyResetCodeRequest</code>, <code>ResetPasswordRequest</code>, <code>AdminCreateUserRequest</code>, <code>AdminUpdateUserRequest</code>, <code>AdminSetRoleRequest</code>, <code>AdminUserDto</code>, <code>DashboardStatsDto</code>.
                </li>
            </ul>
        </div>

        <!-- 7. Services/PasswordHasher.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 7. Services/PasswordHasher.cs</h3>
                <span class="type-badge">Crypto Service (113 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> תיקיית <code>Services/</code>. מחלקה סטטית המבצעת הצפנת סיסמאות ובדיקת אימות ברמת בנקאות.</li>
                <li><strong>מנגנון ההצפנה:</strong> שימוש ב-<strong>PBKDF2 (Password-Based Key Derivation Function 2)</strong> עם <strong>600,000 איטרציות</strong>, <strong>16 בתים של מלח אקראי (Salt)</strong> ואלגוריתם <strong>SHA-256</strong>.</li>
                <li><strong>מניעת מתקפות Timing Attacks:</strong> הפונקציה <code>Verify</code> משתמשת ב-<code>CryptographicOperations.FixedTimeEquals</code> למניעת מדידת זמני מעבד על ידי תוקפים.</li>
                <li><strong>תאימות לאחור (Backwards Compatibility):</strong> תומכת גם בבדיקת סיסמאות ישנות מגרסאות קודמות (SHA-256) ומשדרגת אותן באופן שקט ל-PBKDF2 ברגע שהמשתמש מתחבר.</li>
            </ul>
        </div>

        <!-- 8. Services/TokenService.cs & ITokenService.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 8. Services/TokenService.cs & ITokenService.cs</h3>
                <span class="type-badge">Session & Token Service (135 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> תיקיית <code>Services/</code>. מנהל את מחזור החיים של טוקני המשתמשים בזיכרון המטמון המהיר (<code>IMemoryCache</code>).</li>
                <li><strong>מדוע הוא נחוץ?</strong> אימות משתמש בזיכרון ה-RAM מתבצע במיקרו-שניות ללא פנייה כבדה למסד הנתונים בכל לחיצה, ומאפשר ביטול מיידי (Revocation) בעת התנתקות.</li>
                <li><strong>פונקציות:</strong>
                    <code>CreateToken</code> (מייצר 32 בתים אקראיים קריפטוגרפיים עם קידומת <code>rivo_</code>, ומגדיר <code>IsAdmin</code> למנהל המערכת נועם ששונקר), <code>ValidateToken</code> (אימות הטוקן ושליפת הסשן עם Sliding Expiration של 7 ימים), ו-<code>RevokeToken</code> (מחיקת הסשן).
                </li>
            </ul>
        </div>

        <!-- 9. Services/PasswordResetManager.cs & IPasswordResetManager.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 9. Services/PasswordResetManager.cs & IPasswordResetManager.cs</h3>
                <span class="type-badge">Reset Engine (240 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> מנהל את תהליך איפוס הסיסמאות בזיכרון שרת (מחלקה רשומה כ-<strong>Singleton</strong>).</li>
                <li><strong>מנגנוני אבטחה ייחודיים:</strong>
                    1. <strong>Rate Limiting / Cooldown:</strong> חובת המתנה של 60 שניות בין בקשות קוד לאותו אימייל למניעת הצפה וספאם.
                    2. <strong>תוקף קצר:</strong> הקוד תקף ל-10 דקות בלבד.
                    3. <strong>נעילת Brute Force:</strong> לאחר 5 ניסיונות שגויים הקוד ננעל לצמיתות!
                    4. <strong>צריכה חד-פעמית (ConsumeCode):</strong> הקוד מושמד מיידית לאחר שימוש מוצלח.
                </li>
            </ul>
        </div>

        <!-- 10. Services/EmailService.cs & IEmailService.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 10. Services/EmailService.cs & IEmailService.cs</h3>
                <span class="type-badge">Communication (246 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> שירות שליחת הודעות אימייל מעוצבות ב-HTML עבור איפוס סיסמה.</li>
                <li><strong>ארכיטקטורת 4 שכבות שרידות (Failover Strategy):</strong>
                    1. ניסיון שליחה דרך <strong>Brevo REST API</strong> (שליחה מהירה ואמינה).
                    2. אם נכשל – ניסיון דרך <strong>Resend REST API</strong>.
                    3. אם נכשל – ניסיון שליחה דרך שרת <strong>SMTP (Gmail TLS בפורט 587)</strong>.
                    4. אם אין חיבור לרשת או חסרים מפתחות – מעבר אוטומטי למצב <strong>Simulated Mode</strong> (מדפיס את הקוד ליומן השרת כדי שהבוחן יוכל לבדוק ללא תלות באינטרנט!).
                </li>
            </ul>
        </div>

        <!-- 11. Services/ServerStatusSocket.cs -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 11. Services/ServerStatusSocket.cs</h3>
                <span class="type-badge">WebSocket Handler (79 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> מטפל בחיבורי WebSocket דו-כיווניים בזמן אמת בנתיב <code>/ws/status</code>.</li>
                <li><strong>אופן הפעולה:</strong> מקבל בקשת HTTP, מוודא שהיא WebSocket Upgrade, שולח Payload ראשוני (סטטוס, זמן שרת), ומאזין להודעות <code>PING</code> ומחזיר <code>PONG</code> מיידי (בדיקת דופק של השרת).</li>
            </ul>
        </div>

        <!-- 12. appsettings.json -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 12. appsettings.json</h3>
                <span class="type-badge">JSON Configuration (33 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> שורש הפרויקט. מכיל את מחרוזת החיבור ל-SQL Server (<code>Server=.\\SQLEXPRESS;Database=FinalProjectDB...</code>), מזהי אפליקציה של Google ו-Facebook, והגדרות שרת SMTP.</li>
            </ul>
        </div>

        <!-- 13. login.html -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 13. login.html</h3>
                <span class="type-badge">Frontend Auth View (55KB)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> מסך הכניסה וההרשמה הראשי. מכיל עיצוב מודרני מפוצל עם תמונת Hero יוקרתית.</li>
                <li><strong>פונקציונליות:</strong> טופס התחברות עם עין להצגת סיסמה, טופס הרשמה מלא עם בדיקות תקינות קלט בעברית, מודאל איפוס סיסמה בשלושה שלבים נפרדים, כפתור Google One Tap / SDK, כפתור Facebook Login, וניתוב אוטומטי של Admin ל-<code>admin.html</code> ומשתמש רגיל ל-<code>index.html</code>.</li>
            </ul>
        </div>

        <!-- 14. index.html / app.html -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 14. index.html / app.html</h3>
                <span class="type-badge">Frontend Main SPA (86KB)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> ממשק הארנק הדיגיטלי המלא. פועל כ-Single Page Application (SPA).</li>
                <li><strong>מודולים ומסכים פנימיים:</strong>
                    מסך בית (כרטיס יתרה Executive Midnight, פעולות מהירות, כרטיס דיגיטלי טיטניום, גלילת אנשי קשר אחרונים, תנועות אחרונות), מסך העברת כסף, מסך בקשת כסף, אנשי קשר, היסטוריית פעילות מלאה ומסוננת, אמצעי תשלום (כרטיסי אשראי וחשבונות בנק), יעדי חיסכון, ניתוח הוצאות וגרפים, סריקת QR, מרכז התראות והגדרות פרופיל.
                </li>
            </ul>
        </div>

        <!-- 15. admin.html -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 15. admin.html</h3>
                <span class="type-badge">Frontend Admin Panel (64KB)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> לוח הבקרה של מנהל המערכת. מוגן בבדיקת טוקן הרשאות Admin.</li>
                <li><strong>תכונות:</strong> Sidebar מודרני מעוגן בצד ימין (RTL), טבלת משתמשים עם חיפוש חי, מודאל הוספת משתמש חדש, מודאל עריכת משתמש ואיפוס סיסמה, מודאל מחיקת משתמש עם אישור, וכרטיסי סטטיסטיקות מערכת (סה"כ משתמשים, סטטוס חיבור למסד).</li>
            </ul>
        </div>

        <!-- 16. app.js -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 16. app.js</h3>
                <span class="type-badge">Frontend Core Engine (86KB • 2076 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> מנוע הלקוח הראשי המפעיל את ה-SPA.</li>
                <li><strong>ארכיטקטורה:</strong> מחולק לשני עוגנים מרכזיים:
                    1. <code>RivoStore</code>: מחלקת State Management המנהלת את יתרת המשתמש, פעולות העברה, משיכה, קבלת כסף, יעדי חיסכון ושמירה אוטומטית ב-<code>localStorage</code> תחת מפתח ייחודי למשתמש.
                    2. <code>UI</code>: אובייקט בקרת ה-UI המנהל את הניווט (Routing ע"י Hash), רינדור דינמי של כל המסכים, מודאלים, הודעות Toast, ומחולל אוואטרים מבוסס ראשי תיבות בעברית (SVG Inline).
                </li>
            </ul>
        </div>

        <!-- 17. style.css -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: var(--primary); font-size: 1.25rem;">📄 17. style.css</h3>
                <span class="type-badge">CSS3 Design System (59KB • 2680 שורות)</span>
            </div>
            <ul style="margin-right: 20px; line-height: 1.8; font-size: 0.95rem;">
                <li><strong>מיקום ותפקיד:</strong> גיליון העיצוב המרכזי של האפליקציה כולה.</li>
                <li><strong>עקרונות עיצוב:</strong> Design System עשיר המבוסס על משתני CSS (Tokens), תמיכה טבעית ב-RTL (כיווניות מימין לשמאל), פריסה רספונסיבית מלאה (שתי חוויות נפרדות: תפריט צד קבוע במחשב מול Bottom Dock Navigation בנייד), גימורי Executive Midnight, כפתורים טקטיליים, ואפס אלמנטים מלאכותיים של AI.</li>
            </ul>
        </div>
    </section>
    `
};
