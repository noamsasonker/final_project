module.exports = {
    render: () => `
    <section class="chapter-card" id="ch1">
        <div class="chapter-header">
            <span class="chapter-pill">פרק א' • מבוא וארכיטקטורה</span>
            <h2 class="chapter-title">פרק א' – היכרות מעמיקה עם פרויקט Rivo</h2>
            <p class="chapter-subtitle">סקירת על של המערכת, הבעיה העסקית וההנדסית שהיא פותרת, קהל היעד ותרשים הארכיטקטורה המלא.</p>
        </div>

        <div class="speech-box">
            <div class="speech-box-title">🎤 איך לפתוח את ההגנה מול הבוחן (נאום 60 שניות מנצח):</div>
            <div class="speech-box-text">
                "שלום. פרויקט <strong>Rivo</strong> הוא אפליקציית ארנק דיגיטלי ותשלומים (Fintech / P2P Payments) מלאה ומאובטחת, המאפשרת העברות כספים, ניהול אמצעי תשלום, יעדי חיסכון ובקשות תשלום. המערכת בנויה בארכיטקטורת Client-Server מודרנית: בצד השרת פועל <strong>ASP.NET Core Web API 9.0</strong> מול מסד נתונים <strong>SQL Server</strong> באמצעות <strong>Entity Framework Core</strong>. האבטחה מבוססת על אלגוריתם הצפנת סיסמאות <strong>PBKDF2</strong> עם 100,000 איטרציות, ניהול טוקנים מהיר ב-<strong>MemoryCache</strong>, מנגנון איפוס סיסמאות מאובטח עם הגנת ספאם (Rate Limiting) ושליחת מיילים ב-SMTP ו-API, לצד תקשורת זמן אמת ב-<strong>WebSockets</strong>. בצד הלקוח פיתחתי ממשק Single Page Application (SPA) רספונסיבי לחלוטין התומך במחשב ובמובייל עם פאנל ניהול אדמין מתקדם."
            </div>
        </div>

        <h3 style="font-size: 1.3rem; margin: 24px 0 12px; color: var(--primary);">1. מה הפרויקט עושה ואיזו בעיה הוא פותר?</h3>
        <p style="margin-bottom: 14px;">
            בעולם הפיננסי המודרני, משתמשים דורשים פתרונות תשלום מהירים, נוחים ומאובטחים כמו Bit, PayBox ו-Apple Wallet. פרויקט <strong>Rivo</strong> נבנה כדי לתת מענה כולל לארנק תשלומים דיגיטלי:
        </p>
        <ul style="margin-right: 24px; margin-bottom: 20px; line-height: 1.8;">
            <li><strong>העברות כספים מיידיות (P2P):</strong> העברת כספים מיידית לאנשי קשר לפי מספר טלפון או שם.</li>
            <li><strong>בקשות כסף וסריקת QR:</strong> יצירת דרישות תשלום ושיתוף מהיר.</li>
            <li><strong>ניהול אמצעי תשלום:</strong> קישור כרטיסי אשראי וירטואליים וחשבונות בנק עם אפשרות הקפאה מיידית של כרטיס.</li>
            <li><strong>יעדי חיסכון (Smart Savings Goals):</strong> יצירת קופות חיסכון מותאמות אישית והפקדה מתוך היתרה בארנק.</li>
            <li><strong>ניתוח הוצאות ותקציב:</strong> מעקב חודשי אחר הכנסות מול הוצאות עם חלוקה לקטגוריות.</li>
            <li><strong>אבטחת מידע קפדנית:</strong> הגנה על נתוני משתמשים, חסימת גישה לקבצי קוד רגישים, ומניעת מתקפות סייבר (Brute Force, Timing Attacks, SQL Injection).</li>
        </ul>

        <h3 style="font-size: 1.3rem; margin: 24px 0 12px; color: var(--primary);">2. קהל היעד של המערכת</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px;">
            <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 10px; padding: 18px;">
                <h4 style="color: var(--blue); margin-bottom: 8px;">👤 משתמשי קצה (Regular Users)</h4>
                <p style="font-size: 0.93rem; color: var(--text-secondary);">
                    אנשים פרטיים המבצעים עסקאות יומיומיות: העברות בין חברים, תשלום לעסקים, ניהול כרטיסי אשראי, צפייה בהיסטוריית תנועות וניהול תקציב אישי.
                </p>
            </div>
            <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 10px; padding: 18px;">
                <h4 style="color: var(--primary-accent); margin-bottom: 8px;">🛡️ מנהלי מערכת (System Administrators)</h4>
                <p style="font-size: 0.93rem; color: var(--text-secondary);">
                    צוות הפיקוח והבקרה: צפייה בכלל המשתמשים הרשומים, עריכת פרטים, איפוס סיסמאות יזום, מחיקת משתמשים, ובדיקת ביצועים וחיבור למסד הנתונים.
                </p>
            </div>
        </div>

        <h3 style="font-size: 1.3rem; margin: 24px 0 12px; color: var(--primary);">3. תרשים ארכיטקטורת המערכת הכולל (Full System Architecture)</h3>
        <p style="margin-bottom: 16px;">המערכת מבוססת על הפרדה מלאה (Decoupled Architecture) בין צד הלקוח לבין צד השרת:</p>

        <div style="background: #0f172a; color: #f8fafc; border-radius: 12px; padding: 22px; margin-bottom: 24px; font-family: 'JetBrains Mono', monospace; font-size: 0.88rem; line-height: 1.8; direction: ltr; overflow-x: auto;">
+-----------------------------------------------------------------------------------+
|                            CLIENT SIDE (SPA / Browser)                            |
|  [ index.html / app.html ]     [ login.html ]             [ admin.html ]          |
|  - RivoStore (State Manager)   - 3-Step Reset Password    - Admin Dashboard (RTL) |
|  - UI Controller (Routing)     - Google / Facebook SDK    - User Management Table |
|  - Dual Layout (Desk / Mobile) - Client Validation        - Real-Time Stats       |
+-----------------------------------------+-----------------------------------------+
                                          | HTTP / JSON (REST API) & WebSockets
                                          v
+-----------------------------------------------------------------------------------+
|                        SERVER SIDE (.NET 9.0 Web API)                             |
|                                                                                   |
|  [ Middleware Pipeline ]                                                          |
|  - CORS Policy ("AllowAll")                                                       |
|  - Security Middleware (Block .cs, .json, .secrets, .git -> 403 Forbidden)        |
|  - Static Files Handler (Serve HTML, CSS, JS, Media)                              |
|  - WebSockets Engine (/ws/status -> Heartbeat PING/PONG)                          |
|                                                                                   |
|  [ Controllers Layer ]                                                            |
|  - AuthController: Login, Signup, OAuth (Google/FB), 3-Step Password Reset        |
|  - AdminController: Get Users, Create User, Update User, Delete User, Stats       |
|                                                                                   |
|  [ Services & Security Layer ]                                                    |
|  - PasswordHasher: PBKDF2 (100,000 iterations, 16-byte Salt, FixedTimeEquals)     |
|  - TokenService: MemoryCache Token Manager (Sliding Expiration: 7 Days)           |
|  - PasswordResetManager: ConcurrentDictionary (10-min Expiry, 60s Cooldown, Lock) |
|  - EmailService: Brevo API / Resend API / SMTP Gmail / Local Simulator            |
|                                                                                   |
|  [ Data Access Layer (Entity Framework Core 9.0) ]                                |
|  - AppDbContext (DbContext, DbSet&lt;User&gt;, ModelBuilder Fluent API)                |
+-----------------------------------------+-----------------------------------------+
                                          | T-SQL / ADO.NET (Port 1433)
                                          v
+-----------------------------------------------------------------------------------+
|                       DATABASE LAYER (Microsoft SQL Server)                       |
|  - Instance: .\\SQLEXPRESS                                                         |
|  - Database: FinalProjectDB                                                       |
|  - Table: Users (UserID [PK, Identity], Username, Email, Password [NVARCHAR(255)])|
+-----------------------------------------------------------------------------------+
        </div>

        <h3 style="font-size: 1.3rem; margin: 24px 0 12px; color: var(--primary);">4. מבנה תיקיות וקבצי הפרויקט (Directory Structure)</h3>
        <div class="table-wrap">
            <table class="custom-table">
                <thead>
                    <tr>
                        <th>תיקייה / קובץ</th>
                        <th>סוג</th>
                        <th>תפקיד מרכזי במערכת</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Program.cs</strong></td>
                        <td><span class="type-badge">C# Entry Point</span></td>
                        <td>הגדרת השרת, הזרקת תלויות (DI), חיבור ל-DB, הגדרת אבטחה וצינור הבקשות (Pipeline).</td>
                    </tr>
                    <tr>
                        <td><strong>Controllers/</strong></td>
                        <td><span class="type-badge">C# Controllers</span></td>
                        <td>מכילה את AuthController (אימות, הרשמה, איפוס סיסמה) ואת AdminController (פאנל ניהול).</td>
                    </tr>
                    <tr>
                        <td><strong>Data/</strong></td>
                        <td><span class="type-badge">EF Core Data</span></td>
                        <td>מכילה את AppDbContext המקשרת בין מחלקות C# לטבלאות ב-SQL Server.</td>
                    </tr>
                    <tr>
                        <td><strong>Models/</strong></td>
                        <td><span class="type-badge">Entities</span></td>
                        <td>מכילה את המחלקה User המייצגת את ישות המשתמש במסד הנתונים.</td>
                    </tr>
                    <tr>
                        <td><strong>DTOs/</strong></td>
                        <td><span class="type-badge">Data Transfer</span></td>
                        <td>מכילה את כל אובייקטי הבקשה והתגובה המועברים ב-JSON בין הלקוח לשרת.</td>
                    </tr>
                    <tr>
                        <td><strong>Services/</strong></td>
                        <td><span class="type-badge">Business Logic</span></td>
                        <td>שירותי הצפנה (PasswordHasher), ניהול טוקנים (TokenService), איפוס סיסמאות, מיילים וסוקטים.</td>
                    </tr>
                    <tr>
                        <td><strong>appsettings.json</strong></td>
                        <td><span class="type-badge">Configuration</span></td>
                        <td>הגדרות מחרוזת החיבור ל-SQL Server, מפתחות Google/Facebook והגדרות SMTP.</td>
                    </tr>
                    <tr>
                        <td><strong>index.html / app.html</strong></td>
                        <td><span class="type-badge">Frontend SPA</span></td>
                        <td>ממשק המשתמש הראשי של הארנק הדיגיטלי (ארנק, העברות, אנשי קשר, יעדים, ניתוחים).</td>
                    </tr>
                    <tr>
                        <td><strong>login.html</strong></td>
                        <td><span class="type-badge">Frontend Auth</span></td>
                        <td>מסך התחברות והרשמה יוקרתי, אימות גוגל/פייסבוק ומודאל איפוס סיסמה ב-3 שלבים.</td>
                    </tr>
                    <tr>
                        <td><strong>admin.html</strong></td>
                        <td><span class="type-badge">Frontend Admin</span></td>
                        <td>פאנל ניהול מנהל מערכת (ניהול משתמשים, סטטיסטיקות, הוספה ועריכה בזמן אמת).</td>
                    </tr>
                    <tr>
                        <td><strong>app.js</strong></td>
                        <td><span class="type-badge">Vanilla JS</span></td>
                        <td>מנוע הלקוח: ניהול State מקומי (RivoStore), בקרת תצוגה (UI Controller), אנימציות ואירועים.</td>
                    </tr>
                    <tr>
                        <td><strong>style.css</strong></td>
                        <td><span class="type-badge">CSS3 Stylesheet</span></td>
                        <td>מערכת עיצוב מקיפה (Design System), תמיכה ב-RTL, גרסאות מחשב ומובייל וכרטיסים יוקרתיים.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
    `
};
