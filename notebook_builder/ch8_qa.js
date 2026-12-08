module.exports = {
    render: () => `
    <section class="chapter-card" id="ch8">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ח' • הכנה מקיפה להגנת הפרויקט</span>
            <h2 class="chapter-title">פרק ח' – מאגר שאלות ותשובות להגנה (4 רמות קושי)</h2>
            <p class="chapter-subtitle">שאלות שהבוחנים שואלים בוועדות הגנה, עם תשובות מדויקות, הסברים בעל פה והפניות לשורות הקוד.</p>
        </div>

        <!-- LEVEL 1 -->
        <h3 style="font-size: 1.35rem; color: #0284c7; margin: 24px 0 14px; border-bottom: 2px solid #bae6fd; padding-bottom: 6px;">
            רמה 1: שאלות בסיסיות על הפרויקט והארכיטקטורה
        </h3>
        <div class="qa-grid">
            <div class="qa-card">
                <div class="qa-q">❓ 1. מה הפרויקט עושה, ובאילו טכנולוגיות השתמשת?</div>
                <div class="qa-meta">רמה: בסיסית | קבצים רלוונטיים: Program.cs, FinalProject.csproj, index.html</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> פרויקט Rivo הוא ארנק תשלומים דיגיטלי (P2P Payments & Digital Wallet). המערכת מחולקת לשני חלקים:<br>
                    <strong>צד השרת:</strong> פותח ב-ASP.NET Core Web API 9.0 ב-C#, הפועל מול מסד נתונים Microsoft SQL Server (SQLEXPRESS) באמצעות Entity Framework Core 9.0.<br>
                    <strong>צד הלקוח:</strong> ממשק Single Page Application (SPA) רספונסיבי מבוסס HTML5, CSS3 ו-Vanilla JavaScript (ES6+), ללא תלות בפריימוורקים כבדים, המבצע תקשורת REST API ו-WebSockets מול השרת.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 2. למה בחרת להפריד בין צד הלקוח לצד השרת (Decoupled Client-Server)?</div>
                <div class="qa-meta">רמה: בסיסית | קבצים רלוונטיים: Controllers/AuthController.cs, login.html</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> הפרדת Client-Server מאפשרת גמישות מרבית (Scalability & Maintainability). השרת מתפקד כ-REST API טהור המספק שירותי מידע ואבטחה. מחר ניתן לפתח אפליקציית מובייל ייעודית (למשל ב-React Native או Flutter) שתתחבר בדיוק לאותם Endpoints ללא שינוי שורת קוד אחת בשרת.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 3. מה ההבדל בין פעולה מסוג void לפעולה שמחזירה ערך?</div>
                <div class="qa-meta">רמה: בסיסית | שפת C#</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> פעולה מסוג <code>void</code> מבצעת סדרת פקודות אך אינה מחזירה שום תוצאה למי שקרא לה (לדוגמה: <code>TokenService.RevokeToken</code>). פעולה שמחזירה ערך (כמו <code>PasswordHasher.Hash</code> המחזירה <code>string</code>, או <code>AuthController.Login</code> המחזירה <code>Task&lt;IActionResult&gt;</code>) שולחת ערך מעובד חזרה לקורא כדי שיוכל להשתמש בו.
                </div>
            </div>
        </div>

        <!-- LEVEL 2 -->
        <h3 style="font-size: 1.35rem; color: #059669; margin: 34px 0 14px; border-bottom: 2px solid #a7f3d0; padding-bottom: 6px;">
            רמה 2: הבנת תחביר הקוד, בקרים ומסד הנתונים
        </h3>
        <div class="qa-grid">
            <div class="qa-card">
                <div class="qa-q">❓ 4. מה תפקיד הסימון [ApiController] ו-[Route("api")] בראש הבקר?</div>
                <div class="qa-meta">רמה: הבנת קוד | קובץ: Controllers/AuthController.cs (שורות 13-14)</div>
                <div class="qa-a">
                    <strong>תשובה:</strong>
                    <code>[ApiController]</code> מפעיל תכונות אוטומטיות של ASP.NET Core API: אימות אוטומטי של Model State (אם שדה חסר – מחזיר אוטומטית 400), הסקת מקורות הקלט (Inference rules), ותמיכה בקודי שגיאה לפי תקן ProblemDetails.<br>
                    <code>[Route("api")]</code> קובע את קידומת כתובת ה-URL עבור כל הפעולות בבקר זה.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 5. מה המשמעות של async ו-await בשאילתות מסד הנתונים?</div>
                <div class="qa-meta">רמה: הבנת קוד | קבצים: AuthController.cs, AdminController.cs</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> תכנות אסינכרוני מונע חסימת תהליכונים (Non-blocking I/O). כאשר השרת פונה ל-SQL Server, לוקח למסד מספר מילישניות לעבד את השאילתה. המילה <code>await</code> משחררת את ה-Thread של השרת בחזרה ל-ThreadPool כדי שיוכל לשרת בקשות של משתמשים אחרים. כשהתשובה חוזרת מ-SQL, השרת ממשיך את ביצוע הפונקציה מאותה נקודה. זה מאפשר לשרת לטפל באלפי משתמשים במקביל!
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 6. למה השתמשת ב-AsNoTracking() ב-AdminController.GetAllUsers?</div>
                <div class="qa-meta">רמה: הבנת קוד | קובץ: Controllers/AdminController.cs (שורה 81)</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> כברירת מחדל, Entity Framework עוקב אחרי כל אובייקט שנשלף מהמסד (Change Tracker) כדי לזהות אם שינינו בו ערכים. מכיוון שבפעולת שליפת המשתמשים מטרתנו היא <strong>קריאה בלבד (Read-Only)</strong> להצגה בטבלה, שימוש ב-<code>AsNoTracking()</code> מורה ל-EF Core לא לעקוב אחר האובייקטים, מה שחוסך זיכרון רב ומאיץ משמעותית את זמן התגובה.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 7. מהם DTOs ומדוע לא להחזיר ישירות את המחלקה User?</div>
                <div class="qa-meta">רמה: הבנת קוד | קבצים: DTOs/AuthDtos.cs, Models/User.cs</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> Data Transfer Objects הם אובייקטים ייעודיים להעברת מידע. אם היינו מחזירים את האובייקט <code>User</code> ישירות, שדה הסיסמה המוצפנת (<code>Password</code>) היה נשלח לדפדפן ונחשף ב-Network tab! בנוסף, DTO מונע התקפות Over-Posting שבהן משתמש מזריק שדות בלתי מורשים לבקשה.
                </div>
            </div>
        </div>

        <!-- LEVEL 3 -->
        <h3 style="font-size: 1.35rem; color: #d97706; margin: 34px 0 14px; border-bottom: 2px solid #fde68a; padding-bottom: 6px;">
            רמה 3: שאלות עומק, סייבר ואבטחת מידע
        </h3>
        <div class="qa-grid">
            <div class="qa-card">
                <div class="qa-q">❓ 8. מדוע בחרת ב-PBKDF2 ולא ב-SHA-256 רגיל להצפנת סיסמאות?</div>
                <div class="qa-meta">רמה: עומק ואבטחה | קובץ: Services/PasswordHasher.cs</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> SHA-256 תוכנן להיות אלגוריתם מהיר ביותר עבור חתימת קבצים. כרטיסי מסך מודרניים (GPUs) מסוגלים לחשב מיליארדי האשים בשנייה ולפרוץ סיסמאות ב-Brute Force. לעומת זאת, <strong>PBKDF2 הוא Key Derivation Function איטי במכוון</strong>, המריץ 600,000 סבבים עם Salt אקראי של 16 בתים. עלות החישוב של כל ניחוש מועצמת פי 600,000, מה שהופך פריצה למשימה בלתי אפשרית חישובית.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 9. מהי מתקפת Timing Attack וכיצד מנעת אותה?</div>
                <div class="qa-meta">רמה: עומק ואבטחה | קבצים: PasswordHasher.cs (שורה 75), PasswordResetManager.cs (שורה 149)</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> השוואת מחרוזות רגילה (<code>str1 == str2</code>) מבצעת בדיקה תו-אחר-תו ועוצרת מיד בתו הראשון שאינו תואם (Short-Circuit). האקר יכול לשלוח מיליוני בקשות, למדוד את זמן תגובת המעבד בננו-שניות, ולנחש את הסיסמה או קוד האימות תו אחרי תו. כדי לנטרל זאת, השתמשתי בפונקציה <code>CryptographicOperations.FixedTimeEquals</code>, שמבצעת השוואה בינארית מלאה של כל הבתים תמיד באותו זמן קבוע (Constant Time).
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 10. איך מנוהלות הרשאות ה-Admin בפרויקט? האם יש שמות משתמש או סיסמאות קשיחות בקוד (Hardcoded)?</div>
                <div class="qa-meta">רמה: עומק ואבטחה | קבצים: Controllers/AuthController.cs, Controllers/AdminController.cs, Services/TokenService.cs</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> המערכת מיישמת הפרדה ברורה בין משתמש רגיל למנהל מערכת:<br>
                    <strong>1. אימות צד שרת בלבד:</strong> בעת ההתחברות (ב-<code>AuthController</code>), השרת בודק האם המשתמש הוא מנהל המערכת (נועם ששונקר). במידה וכן, שירות ה-<code>TokenService</code> רושם ב-<code>UserSession</code> השמור ב-<code>MemoryCache</code> את המאפיין <code>IsAdmin = true</code>.<br>
                    <strong>2. שומר סף לכל פעולות הניהול:</strong> כל פעולה ב-<code>AdminController</code> קוראת לפונקציה <code>CheckAdminAccess</code> שבודקת את הסשן בזיכרון. אם המשתמש אינו מנהל מורשה – מוחזר <code>403 Forbidden</code> מיד!<br>
                    <strong>3. אבטחה כפולה:</strong> הדפדפן אינו קובע את ההרשאות, כך ששום מניפולציה מצד הלקוח אינה יכולה להעניק הרשאות מנהל.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 11. מה קורה אם משתמש משנה לעצמו את isAdmin דרך ה-Console או ה-localStorage בדפדפן?</div>
                <div class="qa-meta">רמה: עומק ואבטחה | שאלת סייבר נפוצה במבחן מה"ט</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> <strong>הוא לא יקבל שום גישה למידע או לפעולות המערכת!</strong><br>
                    הדפדפן אינו מקור האמת. צד הלקוח שולח כותרת <code>Authorization: Bearer rivo_xxxx</code>. השרת פותח את הסשן מתוך ה-<code>MemoryCache</code> ובודק את <code>session.IsAdmin</code>. אם בזיכרון המאובטח של השרת הערך הוא <code>false</code>, השרת חוסם את הבקשה ומחזיר <code>403 Forbidden</code>. אין שום אפשרות לעקוף הגנה זו מצד הלקוח.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 12. מה יקרה אם משתמש מנסה לפתוח ישירות את דף admin.html בדפדפן?</div>
                <div class="qa-meta">רמה: עומק ואבטחה | שאלת Frontend ו-Fail Closed</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> בעליית הדף <code>admin.html</code> מתבצעת מיד פונקציית <code>checkAdminAuth()</code>. היא שולחת בקשת אימות לשרת (<code>GET /api/me</code>). אם אין טוקן או שהשרת מחזיר שהמשתמש אינו מנהל – המשתמש מועבר מיד לעמוד <code>login.html</code>. בנוסף, גם אם מישהו יצליח להציג את ה-HTML, טבלת הנתונים תישאר ריקה לחלוטין מכיוון שקריאות ה-API ל-<code>/api/admin/users</code> חסומות בשרת ב-<code>403 Forbidden</code>.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 13. מה זה Fail Closed ומדוע המערכת בנויה כך?</div>
                <div class="qa-meta">רמה: עומק ואבטחה | עקרון Secure by Design</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> <strong>Fail Closed</strong> (סגור כברירת מחדל) הוא עיקרון יסוד באבטחת מידע האומר שבכל מקרה של תקלה, אי-ודאות, שגיאת רשת, או חריגה לא צפויה – <strong>ברירת המחדל היא חסימת גישה מוחלטת</strong> ולא מתן הרשאות.<br>
                    בפרויקט שלי: אם השרת מנותק, אם הטוקן אינו תקין, או אם בדיקת ההרשאה נכשלת – הגישה ל-Admin חסומה מיד.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 15. מדוע בחרת ב-ConcurrentDictionary ב-PasswordResetManager?</div>
                <div class="qa-meta">רמה: עומק ואבטחה | קובץ: Services/PasswordResetManager.cs (שורה 28)</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> שרת אינטרנט עובד בסביבה מרובת תהליכונים (Multi-Threaded). אם שני משתמשים יבקשו או יאמתו קוד בו-זמנית ומילון הנתונים היה <code>Dictionary</code> רגיל, המערכת הייתה עלולה להתרסק עם שגיאת Thread Safety או להיכנס למצב של Race Condition. <code>ConcurrentDictionary</code> מבטיח נעילה פנימית בטוחה ויעילה לכל פעולת קריאה וכתיבה.
                </div>
            </div>
        </div>

        <!-- LEVEL 4 -->
        <h3 style="font-size: 1.35rem; color: #dc2626; margin: 34px 0 14px; border-bottom: 2px solid #fecaca; padding-bottom: 6px;">
            רמה 4: שאלות מאתגרות, אופטימיזציה והרחבות עתידיות
        </h3>
        <div class="qa-grid">
            <div class="qa-card">
                <div class="qa-q">❓ 16. מה היה קורה אילו שני משתמשים היו מעבירים כסף מאותו ארנק בו-זמנית (Race Condition)? כיצד היית פותר זאת בבנקאות אמיתית?</div>
                <div class="qa-meta">רמה: מומחה / ארכיטקטורה פיננסית</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> אם שני תהליכים בודקים יתרה של 100 ש"ח בו-זמנית ושניהם מאשרים העברה של 100 ש"ח, ייתכן מצב של משיכת יתר כפולה (Double Spending). בבנקאות אמיתית פותרים זאת באמצעות <strong>Database Transactions</strong> ברמת בידוד גבוהה (Serializable Isolation Level) או באמצעות מנגנון <strong>Optimistic Concurrency Control (RowVersion / Timestamp)</strong>: פעולת העדכון של היתרה מתבצעת כפעולה אטומית אחת ב-SQL: <code>UPDATE Wallets SET Balance = Balance - @amount WHERE UserID = @id AND Balance &gt;= @amount;</code>. אם מספר השורות שהושפעו הוא 0 – הפעולה מתבטלת מיד.
                </div>
            </div>

            <div class="qa-card">
                <div class="qa-q">❓ 17. מה יקרה אם שרת ה-SQL Server ייפול בזמן פעולת המערכת?</div>
                <div class="qa-meta">רמה: מומחה / שרידות מערכת</div>
                <div class="qa-a">
                    <strong>תשובה:</strong> פעולות ההתחברות וההרשמה מול ה-API יחזירו שגיאת <code>500 Internal Server Error</code> עם רישום מסודר ביומן השרת (ILogger). אולם, <strong>ה-Admin Dashboard מוגן במיוחד:</strong> ב-<code>AdminController.GetStats</code> עטפתי את השאילתה ב-<code>try-catch</code> הבודק <code>CanConnectAsync()</code>; אם המסד נופל, הפונקציה לא קורסת אלא מחזירה סטטוס <code>DatabaseConnected = false</code>, והממשק מציג באדום שהמסד מנותק ללא קריסת הדף!
                </div>
            </div>
            <div class="qa-card">
                <div class="qa-q">❓ 18. איך סוקט ה-TCP מוגן מפני MITM, Brute-Force ו-Replay, ומה תפקיד הספרייה Rivo.Shared?</div>
                <div class="qa-meta">רמה: אבטחת תקשורת וארכיטקטורה</div>
                <div class="qa-a">
                    <strong>תשובה:</strong><br>
                    1. <strong>נגד MITM:</strong> השרת טוען מפתח <code>RSA-2048</code> קבוע מ-<code>rsa_key.xml</code> (מוחרג מ-Git), והלקוח מאמת טביעת אצבע <code>SHA-256</code> (Pinning) לפני שליחת מפתח ה-<code>AES-256</code>.<br>
                    2. <strong>נגד Brute-Force:</strong> ב-<code>TcpClientHandler.HandleLogin</code> מונה הכישלונות ב-<code>IMemoryCache</code> נועל לאחר 5 טעויות ל-15 דקות ומנתק.<br>
                    3. <strong>נגד Replay:</strong> כל בקשה ב-<code>SocketRequest</code> כוללת <code>Seq</code> עולה ו-<code>RequestId</code> ייחודי; השרת דוחה כפילויות.<br>
                    4. <strong>Rivo.Shared ו-wwwroot:</strong> הפרוטוקול וההצפנה מרוכזים בספרייה משותפת לשרת וללקוח, קובצי האתר מוגשים מ-<code>wwwroot</code> בלבד תחת <code>CSP script-src 'self'</code>, ול-<code>WalletAccount</code> יש <code>[Timestamp] RowVersion</code>.
                </div>
            </div>
        </div>

    </section>
    `
};
