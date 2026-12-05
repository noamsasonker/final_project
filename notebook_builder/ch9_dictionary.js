module.exports = {
    render: () => `
    <section class="chapter-card" id="ch9">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ט' • מילון מונחים אלפביתי</span>
            <h2 class="chapter-title">פרק ט' – מילון מושגים אישי לפרויקט (A-Z / א-ת)</h2>
            <p class="chapter-subtitle">חיפוש מהיר של כל מילה, פקודה, קיצור ומחלקה שמופיעים בקוד הפרויקט.</p>
        </div>

        <div class="table-wrap">
            <table class="custom-table">
                <thead>
                    <tr>
                        <th style="width: 20%;">מונח / פקודה</th>
                        <th style="width: 35%;">מה זה אומר ומה זה עושה?</th>
                        <th style="width: 25%;">למה זה קיים בפרויקט?</th>
                        <th style="width: 20%;">איפה מופיע בקוד?</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><code>AddDbContext</code></td>
                        <td>רושם את מחלקת ה-Context במיכל ה-DI ומגדיר את חיבור ה-SQL.</td>
                        <td>מאפשר ל-Controllers להזריק את מסד הנתונים אוטומטית.</td>
                        <td><code>Program.cs (Line 20)</code></td>
                    </tr>
                    <tr>
                        <td><code>AddScoped</code></td>
                        <td>רושם שירות כך שייווצר מופע אחד לכל בקשת HTTP וינוקה בסיומה.</td>
                        <td>מבטיח הפרדה בין משתמשים שונים ומונע דליפת נתונים.</td>
                        <td><code>Program.cs (Lines 38, 44)</code></td>
                    </tr>
                    <tr>
                        <td><code>AddSingleton</code></td>
                        <td>רושם שירות כך שייווצר מופע יחיד הנשמר לכל אורך ריצת השרת.</td>
                        <td>נחוץ כדי לשמור את קודי האימות בזיכרון השרת בין בקשות.</td>
                        <td><code>Program.cs (Line 41)</code></td>
                    </tr>
                    <tr>
                        <td><code>AnyAsync</code></td>
                        <td>פעולת LINQ הבודקת האם קיימת לפחות רשומה אחת התואמת לתנאי ב-SQL.</td>
                        <td>בודק במהירות שיא אם שם משתמש או אימייל כבר תפוסים.</td>
                        <td><code>AuthController.cs (Lines 148, 159)</code></td>
                    </tr>
                    <tr>
                        <td><code>AsNoTracking</code></td>
                        <td>מבטל את מעקב השינויים (Change Tracker) של Entity Framework.</td>
                        <td>מאיץ את ביצועי שאילתת שליפת המשתמשים באדמין וחוסך זיכרון.</td>
                        <td><code>AdminController.cs (Line 81)</code></td>
                    </tr>
                    <tr>
                        <td><code>async / await</code></td>
                        <td>מילות מפתח ב-C# המאפשרות תכנות אסינכרוני ללא חסימת Thread.</td>
                        <td>מאפשר לשרת לטפל באלפי משתמשים במקביל בזמן פניות ל-SQL.</td>
                        <td><code>AuthController, AdminController</code></td>
                    </tr>
                    <tr>
                        <td><code>BadRequest (400)</code></td>
                        <td>מחזיר תשובת HTTP המעידה על שגיאת קלט מצד הלקוח.</td>
                        <td>נשלח כאשר משתמש שכח שדה חובה או הזין סיסמה קצרה מדי.</td>
                        <td><code>AuthController.cs, AdminController.cs</code></td>
                    </tr>
                    <tr>
                        <td><code>Bearer Token</code></td>
                        <td>שיטת העברת טוקן אימות בכותרת ה-Authorization של HTTP.</td>
                        <td>מאפשרת לדפדפן להוכיח את זהות המשתמש בכל בקשה מאובטחת.</td>
                        <td><code>TokenService.cs (Lines 71, 98)</code></td>
                    </tr>
                    <tr>
                        <td><code>ConcurrentDictionary</code></td>
                        <td>מילון מפתח-ערך בזיכרון המוגן מפני התנגשויות תהליכונים (Thread-Safe).</td>
                        <td>שומר את קודי איפוס הסיסמה בבטחה בסביבת שרת מרובת משתמשים.</td>
                        <td><code>PasswordResetManager.cs (Line 28)</code></td>
                    </tr>
                    <tr>
                        <td><code>CORS</code></td>
                        <td>Cross-Origin Resource Sharing – הגדרת הרשאות גלישה בין דומיינים.</td>
                        <td>מאפשר לדפי האתר לפנות ל-API ללא חסימת אבטחה של הדפדפן.</td>
                        <td><code>Program.cs (Lines 24-32)</code></td>
                    </tr>
                    <tr>
                        <td><code>FixedTimeEquals</code></td>
                        <td>השוואת מערכי בתים בזמן קבוע ללא קיצורי דרך.</td>
                        <td>חוסם לחלוטין התקפות סייבר מסוג Timing Attacks.</td>
                        <td><code>PasswordHasher.cs, ResetManager.cs</code></td>
                    </tr>
                    <tr>
                        <td><code>[FromBody]</code></td>
                        <td>מנחה את השרת לקרוא את תוכן ה-JSON מתוך גוף הבקשה (Body).</td>
                        <td>ממיר אוטומטית נתוני JSON לאובייקט DTO ב-C#.</td>
                        <td><code>AuthController.cs, AdminController.cs</code></td>
                    </tr>
                    <tr>
                        <td><code>IMemoryCache</code></td>
                        <td>שירות זיכרון מטמון מהיר מובנה ב-.NET בתוך ה-RAM של השרת.</td>
                        <td>שומר את טוקני ההתחברות ומאפשר אימות במיקרו-שניות.</td>
                        <td><code>TokenService.cs (Line 13)</code></td>
                    </tr>
                    <tr>
                        <td><code>PBKDF2</code></td>
                        <td>אלגוריתם גזירת מפתח מאובטח המבוסס על איטרציות מרובות ו-Salt.</td>
                        <td>הצפנת סיסמאות המשתמשים ברמה שלא מאפשרת פיצוח בכרטיסי מסך.</td>
                        <td><code>PasswordHasher.cs (Line 30)</code></td>
                    </tr>
                    <tr>
                        <td><code>RandomNumberGenerator</code></td>
                        <td>מחולל מספרים ובתים אקראיים קריפטוגרפיים (CSPRNG).</td>
                        <td>מייצר את ה-Salt של הסיסמאות ואת קודי האימות ב-6 ספרות.</td>
                        <td><code>PasswordHasher.cs, TokenService.cs</code></td>
                    </tr>
                    <tr>
                        <td><code>RivoStore</code></td>
                        <td>מחלקת ניהול המצב (State Management) בריצת ה-JavaScript בלקוח.</td>
                        <td>מנהלת את יתרת החשבון, התנועות והחיסכון מול ה-localStorage.</td>
                        <td><code>app.js (Lines 50-660)</code></td>
                    </tr>
                    <tr>
                        <td><code>SlidingExpiration</code></td>
                        <td>הגדרת פקיעת תוקף שמתחדשת אוטומטית בכל פעם שהמשתמש פעיל.</td>
                        <td>משאיר את המשתמש מחובר ל-7 ימים נוספים בכל כניסה לאתר.</td>
                        <td><code>TokenService.cs (Line 50)</code></td>
                    </tr>
                    <tr>
                        <td><code>Unauthorized (401)</code></td>
                        <td>קוד סטטוס HTTP המעיד שהמשתמש אינו מזוהה או שהסיסמה שגויה.</td>
                        <td>נשלח בעת ניסיון התחברות כושל או טוקן פג תוקף.</td>
                        <td><code>AuthController.cs, AdminController.cs</code></td>
                    </tr>
                    <tr>
                        <td><code>WebSocket</code></td>
                        <td>פרוטוקול תקשורת דו-כיווני בזמן אמת מעל חיבור TCP מתמשך.</td>
                        <td>משמש לבדיקת דופק חיה של השרת (Heartbeat PING-PONG).</td>
                        <td><code>ServerStatusSocket.cs (Line 23)</code></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
    `
};
