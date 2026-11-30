module.exports = {
    render: () => `
    <section class="chapter-card" id="ch6">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ו' • מילון טכנולוגי מקצועי</span>
            <h2 class="chapter-title">פרק ו' – מושגים טכנולוגיים והנדסיים בפרויקט</h2>
            <p class="chapter-subtitle">הסבר פשוט, הגדרה מקצועית, מיקום בקוד ושאלת בוחן לכל מושג טכנולוגי שקיים בפועל במערכת.</p>
        </div>

        <div class="qa-grid">

            <!-- 1. REST API -->
            <div class="qa-card">
                <div class="qa-q">🌐 1. REST API (Representational State Transfer)</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> שפת התקשורת שבאמצעותה הדפדפן שולח פקודות ומקבל נתונים מהשרת בפורמט טקסט קל לקריאה (JSON).<br>
                    <strong>הסבר מקצועי:</strong> סגנון ארכיטקטורה מבוסס פרוטוקול HTTP, המשתמש במתודות סטנדרטיות (GET לשליפה, POST ליצירה, PUT לעדכון, DELETE למחיקה) ללא שמירת מצב (Stateless).<br>
                    <strong>היכן מופיע בפרויקט?</strong> בכל ה-Controllers (כמו <code>[HttpPost("login")]</code>, <code>[HttpGet("users")]</code>, <code>[HttpDelete("users/{id}")]</code>).<br>
                    <strong>דוגמה מהקוד:</strong> <code>[HttpPost("login")] public async Task&lt;IActionResult&gt; Login([FromBody] LoginRequest request)</code><br>
                    <strong>שאלת בוחן אפשרית:</strong> "מדוע בחרת ב-POST עבור התחברות ולא ב-GET?"<br>
                    <em>תשובה:</em> "ב-GET הנתונים מועברים בשורת הכתובת (URL Parameters), מה שחושף את הסיסמה בהיסטוריית הדפדפן וביומני השרת. ב-POST הנתונים מועברים מוצפנים בגוף הבקשה (Request Body)."
                </div>
            </div>

            <!-- 2. Entity Framework Core (ORM) -->
            <div class="qa-card">
                <div class="qa-q">🗄️ 2. Entity Framework Core & ORM</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> מתרגם שמאפשר לנו לעבוד עם מסד הנתונים בעזרת אובייקטים ומחלקות ב-C# במקום לכתוב פקודות SQL ידניות.<br>
                    <strong>הסבר מקצועי:</strong> Object-Relational Mapper (ORM) הממפה מחלקות (כמו <code>User</code>) לטבלאות ב-SQL Server. מייצר אוטומטית שאילתות T-SQL ומנהל שמירת שינויים (Change Tracking).<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>Data/AppDbContext.cs</code> וכל הפניות באמצעות <code>_context.Users</code>.<br>
                    <strong>דוגמה מהקוד:</strong> <code>await _context.Users.FirstOrDefaultAsync(u => u.Username == cleanInput);</code><br>
                    <strong>שאלת בוחן אפשרית:</strong> "איך ה-ORM מגן מפני מתקפת SQL Injection?"<br>
                    <em>תשובה:</em> "EF Core משתמש אוטומטית ב-Parameterized Queries, כך שכל קלט של משתמש מטופל כערך (Value) בלבד ולא כחלק מפקודת ה-SQL הניתנת להרצה."
                </div>
            </div>

            <!-- 3. Dependency Injection (DI) -->
            <div class="qa-card">
                <div class="qa-q">💉 3. Dependency Injection (הזרקת תלויות)</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> במקום שכל מחלקה תייצר בעצמה (באמצעות <code>new</code>) את הכלים שהיא צריכה, השרת "מזריק" לה אותם מוכנים דרך הבנאי שלה.<br>
                    <strong>הסבר מקצועי:</strong> תבנית עיצוב (Design Pattern) המממשת את עקרון Inversion of Control (IoC). ה-IoC Container של .NET אחראי על יצירת המופעים וניהול מחזור חייהם.<br>
                    <strong>שלושת מחזורי החיים בפרויקט:</strong>
                    1. <strong>Scoped:</strong> מופע יחיד לכל בקשת HTTP (כמו <code>AppDbContext</code> ו-<code>TokenService</code>).
                    2. <strong>Singleton:</strong> מופע יחיד לכל אורך ריצת השרת (כמו <code>PasswordResetManager</code>).
                    3. <strong>Transient:</strong> מופע חדש בכל פעם שמבקשים את השירות.<br>
                    <strong>דוגמה מהקוד:</strong> <code>builder.Services.AddScoped&lt;ITokenService, TokenService&gt;();</code> ב-<code>Program.cs</code>, והבנאי של <code>AuthController</code> שמקבל <code>ITokenService tokenService</code>.<br>
                    <strong>שאלת בוחן אפשרית:</strong> "מדוע בחרת ב-Singleton עבור PasswordResetManager?"<br>
                    <em>תשובה:</em> "כדי שרשומות קודי האימות וזמני ה-Cooldown של המשתמשים יישמרו בזיכרון השרת בין בקשות שונות של הדפדפן ולא יימחקו בסיום הבקשה."
                </div>
            </div>

            <!-- 4. PBKDF2 Hashing & Salt -->
            <div class="qa-card">
                <div class="qa-q">🔒 4. PBKDF2 Password Hashing & Salting</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> מנגנון שמערבל את הסיסמה עם תבלין אקראי (Salt) ומריץ עליה 100,000 סבבי הצפנה, כך שלעולם לא ניתן לחלץ ממנה את הסיסמה המקורית.<br>
                    <strong>הסבר מקצועי:</strong> Password-Based Key Derivation Function 2 (RFC 2898) – אלגוריתם Cryptographic Hash איטי במכוון. ה-Salt מונע התקפות של טבלאות Rainbow Tables, ומספר האיטרציות הגבוה מנטרל ניסיונות פריצה בכרטיסי מסך רבי-עוצמה (GPUs).<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>Services/PasswordHasher.cs</code>.<br>
                    <strong>דוגמה מהקוד:</strong> <code>Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(password), salt, 100000, HashAlgorithmName.SHA256, 32);</code><br>
                    <strong>שאלת בוחן אפשרית:</strong> "מה ההבדל בין הצפנה (Encryption) לבין גיבוב (Hashing)?"<br>
                    <em>תשובה:</em> "הצפנה היא פעולה דו-כיוונית שניתן לפענח עם מפתח (Decrypt). גיבוב (Hashing) הוא פעולה חד-כיוונית בלבד (One-Way) שלעולם לא ניתן להחזיר ממנה את הטקסט המקורי."
                </div>
            </div>

            <!-- 5. Timing Attacks & FixedTimeEquals -->
            <div class="qa-card">
                <div class="qa-q">⏱️ 5. Timing Attacks & CryptographicOperations.FixedTimeEquals</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> מניעת היכולת של האקרים לנחש סיסמאות או קודי אימות על ידי מדידת המאיות-שנייה שלוקח למחשב לבדוק את התווים.<br>
                    <strong>הסבר מקצועי:</strong> השוואת מחרוזות רגילה (<code>==</code>) עוצרת מיד בתו הראשון שאינו תואם (Short-Circuit Evaluation). הפונקציה <code>FixedTimeEquals</code> מבצעת בדיקה של כל הבתים תמיד באותו זמן קבוע (O(n)), ללא תלות במיקום הטעות.<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>PasswordHasher.Verify</code> ו-<code>PasswordResetManager.VerifyCode</code>.<br>
                    <strong>דוגמה מהקוד:</strong> <code>CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);</code>
                </div>
            </div>

            <!-- 6. MemoryCache & Sliding Expiration -->
            <div class="qa-card">
                <div class="qa-q">⚡ 6. MemoryCache & Sliding Expiration</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> שמירת מידע בזיכרון ה-RAM המהיר של השרת במקום במסד הנתונים, כאשר תוקף המידע מתחדש כל עוד המשתמש פעיל.<br>
                    <strong>הסבר מקצועי:</strong> מנגנון In-Memory Cache. ב-Sliding Expiration, בכל פעם שהמשתמש מבצע פעולה, תוקף הטוקן מתאפס ל-7 ימים מלאים קדימה. אם חלפו 7 ימים ללא פעילות – הסשן נמחק אוטומטית מהזיכרון.<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>Services/TokenService.cs</code>.<br>
                    <strong>דוגמה מהקוד:</strong> <code>_cache.Set(cacheKey, session, new MemoryCacheEntryOptions { SlidingExpiration = TimeSpan.FromDays(7) });</code>
                </div>
            </div>

            <!-- 7. CORS (Cross-Origin Resource Sharing) -->
            <div class="qa-card">
                <div class="qa-q">🌍 7. CORS (Cross-Origin Resource Sharing)</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> מנגנון אבטחה בדפדפן שמונע מאתרים בכתובת אחת (למשל localhost:5500) לפנות לשרת בכתובת אחרת (localhost:5000) ללא אישור מפורש מהשרת.<br>
                    <strong>הסבר מקצועי:</strong> השרת שולח כותרות HTTP מיוחדות (כגון <code>Access-Control-Allow-Origin: *</code>) המאשרות לדפדפן לבצע פניות AJAX / Fetch מכל מקור.<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>Program.cs</code> (שורות 24-32 ו-172).<br>
                    <strong>דוגמה מהקוד:</strong> <code>app.UseCors("AllowAll");</code>
                </div>
            </div>

            <!-- 8. WebSockets (בזמן אמת) -->
            <div class="qa-card">
                <div class="qa-q">🔌 8. WebSockets & Heartbeat (PING / PONG)</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> צינור תקשורת פתוח ורציף בין הדפדפן לשרת, המאפשר לשלוח הודעות מיידיות לשני הכיוונים ללא צורך לרענן את הדף.<br>
                    <strong>הסבר מקצועי:</strong> פרוטוקול רשת מעל TCP (<code>ws://</code>) המבצע Handshake ראשוני מעל HTTP וממשיך בחיבור Full-Duplex מתמשך. בפרויקט נבנה מנגנון בדיקת דופק (Heartbeat): הדפדפן שולח PING והשרת מחזיר PONG מיידי.<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>Program.cs</code> (שורה 175-178) ו-<code>Services/ServerStatusSocket.cs</code>.<br>
                    <strong>דוגמה מהקוד:</strong> <code>if (receivedText.Equals("PING")) await webSocket.SendAsync(pongBytes, ...);</code>
                </div>
            </div>

            <!-- 9. Single Page Application (SPA) & LocalStorage -->
            <div class="qa-card">
                <div class="qa-q">📱 9. Single Page Application (SPA) & LocalStorage State</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> אפליקציית ווב שרצה כולה בדף HTML יחיד שאינו מתרענן לעולם; המעבר בין מסכים מתבצע מיידית באמצעות JavaScript שמציג ומסתיר חלקים.<br>
                    <strong>הסבר מקצועי:</strong> ניתוב מבוסס Hash Routing (<code>#transfer</code>, <code>#contacts</code>, <code>#goals</code>). נתוני המשתמש (יתרה, כרטיסים, תנועות) מנוהלים ב-Reactive State ע"י מחלקת <code>RivoStore</code> ונשמרים ב-<code>localStorage</code> תחת מפתח ייחודי (<code>rivo_data_&lt;userID&gt;</code>).<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>index.html</code> ו-<code>app.js</code>.
                </div>
            </div>

            <!-- 10. Role-Based Access Control (RBAC) -->
            <div class="qa-card">
                <div class="qa-q">👑 10. Role-Based Access Control (RBAC)</div>
                <div class="qa-a">
                    <strong>הגדרה פשוטה:</strong> חלוקת סמכויות והרשאות במערכת לפי תפקיד המשתמש – משתמש רגיל יכול לראות רק את הארנק שלו, ואדמין יכול לצפות ולנהל את כל המשתמשים.<br>
                    <strong>הסבר מקצועי:</strong> ניהול הרשאות מבוסס דגל <code>IsAdmin</code> בתוך ה-<code>UserSession</code>. השרת מוודא את ההרשאה ב-<code>AdminController.CheckAdminAccess</code> וחוסם משתמשים רגילים עם <code>403 Forbidden</code>.<br>
                    <strong>היכן מופיע בפרויקט?</strong> <code>Controllers/AdminController.cs</code> ו-<code>TokenService.IsAdminUser</code>.
                </div>
            </div>

        </div>
    </section>
    `
};
