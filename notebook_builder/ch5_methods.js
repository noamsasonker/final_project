module.exports = {
    render: () => `
    <section class="chapter-card" id="ch5">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ה' • ניתוח פונקציות ומתודות</span>
            <h2 class="chapter-title">פרק ה' – פעולות ופונקציות (Methods & Functions)</h2>
            <p class="chapter-subtitle">פירוק מקיף לכל פונקציה: מטרתה, מי קורא לה, פרמטרים, ערך מוחזר, שלבי ביצוע, טיפול בשגיאות ודוגמת ריצה.</p>
        </div>

        <div class="table-wrap">
            <table class="custom-table">
                <thead>
                    <tr>
                        <th style="width: 20%;">שם הפעולה</th>
                        <th style="width: 25%;">פרמטרים וערך מוחזר</th>
                        <th style="width: 35%;">שלבי ביצוע ולוגיקה</th>
                        <th style="width: 20%;">טיפול בשגיאות ומקרי קצה</th>
                    </tr>
                </thead>
                <tbody>
                    <!-- Login -->
                    <tr>
                        <td>
                            <strong>AuthController.Login</strong><br>
                            <span class="method-badge post">POST</span> <code>/api/login</code>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>[FromBody] LoginRequest request</code> (Username, Password)<br>
                            <strong>פלט:</strong> <code>Task&lt;IActionResult&gt;</code> (מחזיר 200 OK עם Token ו-UserDto או 400/401)
                        </td>
                        <td>
                            1. בדיקת תקינות שהשדות אינם ריקים.<br>
                            2. חיפוש המשתמש במסד לפי שם משתמש או אימייל.<br>
                            3. אימות הסיסמה בעזרת <code>PasswordHasher.Verify</code>.<br>
                            4. שדרוג שקט להצפנת PBKDF2 אם נדרש.<br>
                            5. יצירת טוקן חדש ב-MemoryCache והחזרתו ללקוח.
                        </td>
                        <td>אם המשתמש לא נמצא או הסיסמה שגויה – מוחזר <code>401 Unauthorized</code> עם הודעה אחידה למניעת User Enumeration.</td>
                    </tr>

                    <!-- Signup -->
                    <tr>
                        <td>
                            <strong>AuthController.Signup</strong><br>
                            <span class="method-badge post">POST</span> <code>/api/signup</code>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>[FromBody] SignupRequest request</code> (Username, Email, Password)<br>
                            <strong>פלט:</strong> <code>Task&lt;IActionResult&gt;</code> (200 OK או 400 BadRequest)
                        </td>
                        <td>
                            1. ולידציה של שדות החובה.<br>
                            2. בדיקת קיום שם משתמש במסד (<code>AnyAsync</code>).<br>
                            3. בדיקת קיום כתובת אימייל במסד.<br>
                            4. הצפנת הסיסמה ע"י <code>PasswordHasher.Hash</code>.<br>
                            5. שמירת המשתמש ב-SQL Server והנפקת טוקן התחברות מיידי.
                        </td>
                        <td>אם שם המשתמש או האימייל כבר קיימים – מוחזר <code>400 BadRequest</code> עם הודעת שגיאה ברורה בעברית.</td>
                    </tr>

                    <!-- ForgotPassword -->
                    <tr>
                        <td>
                            <strong>AuthController.ForgotPassword</strong><br>
                            <span class="method-badge post">POST</span> <code>/api/forgot-password</code>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>[FromBody] ForgotPasswordRequest request</code> (EmailOrUsername)<br>
                            <strong>פלט:</strong> <code>Task&lt;IActionResult&gt;</code> (200 OK, 404, 429)
                        </td>
                        <td>
                            1. איתור המשתמש לפי אימייל או שם משתמש.<br>
                            2. בדיקת Rate Limiting (המתנה של 60 שניות).<br>
                            3. הפקת קוד 6 ספרות אקראי ע"י <code>PasswordResetManager</code>.<br>
                            4. שליחת הודעת דוא"ל מעוצבת ע"י <code>EmailService</code>.
                        </td>
                        <td>אם המשתמש ביקש קוד לפני שחלפו 60 שניות – מוחזר <code>429 Too Many Requests</code> עם מספר השניות שנותר להמתין.</td>
                    </tr>

                    <!-- VerifyResetCode -->
                    <tr>
                        <td>
                            <strong>AuthController.VerifyResetCode</strong><br>
                            <span class="method-badge post">POST</span> <code>/api/verify-reset-code</code>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>[FromBody] VerifyResetCodeRequest request</code> (Email, Code)<br>
                            <strong>פלט:</strong> <code>Task&lt;IActionResult&gt;</code> (200 OK או 400)
                        </td>
                        <td>
                            1. אימות שהקוד בתוקף (פחות מ-10 דקות).<br>
                            2. בדיקה שהקוד לא נוצל בעבר.<br>
                            3. בדיקה שהקוד לא ננעל עקב 5 טעויות.<br>
                            4. השוואה בטוחה של הקוד (FixedTimeEquals).
                        </td>
                        <td>אם הקוד שגוי – סופר ניסיון כושל ומחזיר למשתמש כמה ניסיונות נותרו לו עד נעילה.</td>
                    </tr>

                    <!-- ResetPassword -->
                    <tr>
                        <td>
                            <strong>AuthController.ResetPassword</strong><br>
                            <span class="method-badge post">POST</span> <code>/api/reset-password</code>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>[FromBody] ResetPasswordRequest request</code> (Email, Code, NewPassword)<br>
                            <strong>פלט:</strong> <code>Task&lt;IActionResult&gt;</code> (200 OK או 400)
                        </td>
                        <td>
                            1. שריפת הקוד וביטולו (<code>ConsumeCode</code>).<br>
                            2. אימות אורך הסיסמה החדשה (לפחות 6 תווים).<br>
                            3. הצפנת הסיסמה החדשה ב-PBKDF2 ושמירתה במסד הנתונים.
                        </td>
                        <td>אם הקוד כבר נוצל או פג תוקפו – מוחזר <code>400 BadRequest</code> והסיסמה אינה משתנה.</td>
                    </tr>

                    <!-- PasswordHasher.Hash -->
                    <tr>
                        <td>
                            <strong>PasswordHasher.Hash</strong><br>
                            <span class="type-badge">Static Crypto Method</span>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>string password</code><br>
                            <strong>פלט:</strong> <code>string</code> (בפורמט <code>pbkdf2$100000$salt$hash</code>)
                        </td>
                        <td>
                            1. הגרלת 16 בתים אקראיים (Salt) בעזרת <code>RandomNumberGenerator</code>.<br>
                            2. הפעלת <code>Rfc2898DeriveBytes.Pbkdf2</code> עם 600,000 איטרציות, SHA-256 ו-KeySize של 32 בתים.<br>
                            3. המרת הבתים ל-Base64 והרכבת מחרוזת המודולר.
                        </td>
                        <td>אם הסיסמה ריקה או null – מחזיר מחרוזת ריקה.</td>
                    </tr>

                    <!-- PasswordHasher.Verify -->
                    <tr>
                        <td>
                            <strong>PasswordHasher.Verify</strong><br>
                            <span class="type-badge">Static Crypto Method</span>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>string enteredPassword, string storedPassword</code><br>
                            <strong>פלט:</strong> <code>bool</code> (true אם הסיסמה תקינה, אחרת false)
                        </td>
                        <td>
                            1. פירוק המחרוזת השמורה לפי הדולר (<code>$</code>).<br>
                            2. חילוץ מספר האיטרציות, ה-Salt וההאש המקורי.<br>
                            3. חישוב האש מחדש עבור הסיסמה שהוקלדה.<br>
                            4. השוואה ע"י <code>CryptographicOperations.FixedTimeEquals</code>.
                        </td>
                        <td>תומך גם בבדיקת סיסמאות ישנות (Legacy SHA-256) במידה והסיסמה לא מתחילה ב-<code>pbkdf2$</code>.</td>
                    </tr>

                    <!-- TokenService.CreateToken -->
                    <tr>
                        <td>
                            <strong>TokenService.CreateToken</strong><br>
                            <span class="type-badge">Service Method</span>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>User user</code><br>
                            <strong>פלט:</strong> <code>string</code> (טוקן התחברות בפורמט <code>rivo_hex</code>)
                        </td>
                        <td>
                            1. יצירת 32 בתים אקראיים והמרתם ל-Hex.<br>
                            2. יצירת אובייקט <code>UserSession</code> עם מזהה, שם, אימייל ודגל אדמין.<br>
                            3. שמירה ב-<code>IMemoryCache</code> עם Sliding Expiration של 7 ימים.
                        </td>
                        <td>מחזיר את הטוקן לדפדפן כדי שיישמר ב-<code>localStorage</code> ויועבר בכל כותרת Authorization.</td>
                    </tr>

                    <!-- AdminController.CheckAdminAccess -->
                    <tr>
                        <td>
                            <strong>AdminController.CheckAdminAccess</strong><br>
                            <span class="type-badge">Security Guard Method</span>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>out IActionResult? errorResult</code> (קורא מ-<code>Request.Headers["Authorization"]</code>)<br>
                            <strong>פלט:</strong> <code>bool</code> (true אם מורשה, false אם חסום)
                        </td>
                        <td>
                            1. שליפת כותרת <code>Authorization: Bearer rivo_xxxx</code> מהבקשה.<br>
                            2. אימות הטוקן ב-<code>TokenService.ValidateToken</code> (אם פג/שגוי – מחזיר <code>401 Unauthorized</code>).<br>
                            3. בדיקה האם המשתמש הוא מנהל מערכת (<code>session.IsAdmin == true</code>).<br>
                            4. אם אינו מנהל – מחזיר <code>403 Forbidden</code>.<br>
                            5. אם מנהל מאומת – מחזיר <code>true</code> ומאפשר את ביצוע הפעולה.
                        </td>
                        <td>שומר סף קריטי שמגן על כל נקודות הקצה של הניהול (GetUsers, CreateUser, UpdateUser, DeleteUser, GetStats).</td>
                    </tr>

                    <!-- RivoStore.transfer (Client) -->
                    <tr>
                        <td>
                            <strong>RivoStore.transfer</strong><br>
                            <span class="type-badge">Client Store Method (JS)</span>
                        </td>
                        <td>
                            <strong>קלט:</strong> <code>toPhone, toName, amount, note, source</code><br>
                            <strong>פלט:</strong> <code>{ success: boolean, message: string, tx: object }</code>
                        </td>
                        <td>
                            1. המרת הסכום למספר עשרוני ווידוא שהוא חיובי.<br>
                            2. בדיקה שיתרת הארנק גדולה או שווה לסכום ההעברה.<br>
                            3. הפחתת הסכום מ-<code>this.data.balance</code>.<br>
                            4. יצירת רשומת תנועה (Transaction) חדשה והוספתה לראש הרשימה.<br>
                            5. שמירת הנתונים המעודכנים ב-<code>localStorage</code> (<code>this.save()</code>).
                        </td>
                        <td>אם היתרה אינה מספיקה – הפעולה נעצרת מיד ומחזירה הודעת שגיאה בעברית "יתרת הארנק אינה מספיקה".</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
    `
};
