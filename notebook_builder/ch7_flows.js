module.exports = {
    render: () => `
    <section class="chapter-card" id="ch7">
        <div class="chapter-header">
            <span class="chapter-pill">פרק ז' • תרשימי זרימת מידע</span>
            <h2 class="chapter-title">פרק ז' – תרשימי זרימת מידע ותהליכים (System Flowcharts)</h2>
            <p class="chapter-subtitle">תרשימים הנדסיים מפורטים המדגימים צעד-אחר-צעד את נתיב המידע מהדפדפן לשרת, למסד הנתונים ובחזרה.</p>
        </div>

        <!-- Flow 1: Signup Flow -->
        <h3 style="font-size: 1.3rem; color: var(--primary); margin: 24px 0 14px;">1. תרשים תהליך הרשמת משתמש חדש (Signup Flow)</h3>
        <div class="flow-container">
            <div class="flow-step">
                <div class="flow-step-num">1</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">הזנת פרטים ובדיקת תקינות בלקוח (Client Validation)</div>
                    <div class="flow-step-details">
                        <strong>קובץ:</strong> <code>login.html</code><br>
                        המשתמש מזין שם משתמש, אימייל וסיסמה (לפחות 6 תווים). ה-JavaScript בודק שהשדות אינם ריקים ושהאימייל מכיל מבנה תקין.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">2</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">שליחת בקשת HTTP POST מוצפנת ב-JSON</div>
                    <div class="flow-step-details">
                        <strong>קריאה:</strong> <code>fetch('/api/signup', { method: 'POST', body: JSON.stringify(...) })</code><br>
                        הבקשה מועברת לשרת דרך צינור ה-Middleware (עוברת CORS ללא חסימות).
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">3</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">קליטה ובדיקת כפילויות במסד הנתונים</div>
                    <div class="flow-step-details">
                        <strong>קובץ:</strong> <code>Controllers/AuthController.cs (Signup)</code><br>
                        השרת מריץ <code>await _context.Users.AnyAsync(...)</code> לוודא ששם המשתמש והאימייל אינם תפוסים. אם תפוס – מחזיר <code>400 BadRequest</code>.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">4</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">הצפנת הסיסמה ב-PBKDF2 ושמירה ב-SQL Server</div>
                    <div class="flow-step-details">
                        <strong>קבצים:</strong> <code>Services/PasswordHasher.cs</code> ו-<code>Data/AppDbContext.cs</code><br>
                        מיוצר Salt אקראי של 16 בתים ומחושב האש ב-100,000 איטרציות. נוצר אובייקט <code>User</code> ונשמר במסד ע"י <code>_context.SaveChangesAsync()</code>.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">5</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">הנפקת טוקן התחברות וניתוב למסך הבית</div>
                    <div class="flow-step-details">
                        <strong>קובץ:</strong> <code>Services/TokenService.cs</code> ו-<code>login.html</code><br>
                        השרת מייצר טוקן ב-<code>MemoryCache</code> ומחזיר <code>200 OK</code>. הדפדפן שומר את הטוקן ב-<code>localStorage</code> ומעביר את המשתמש ישירות אל <code>index.html</code>.
                    </div>
                </div>
            </div>
        </div>

        <!-- Flow 2: Login Flow & Role Routing -->
        <h3 style="font-size: 1.3rem; color: var(--primary); margin: 36px 0 14px;">2. תרשים תהליך התחברות וניתוב לפי הרשאות (Login & Role Routing)</h3>
        <div class="flow-container">
            <div class="flow-step">
                <div class="flow-step-num">1</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">הזנת פרטי התחברות (שם משתמש/אימייל וסיסמה)</div>
                    <div class="flow-step-details"><strong>קובץ:</strong> <code>login.html</code> | שליחת <code>POST /api/login</code></div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">2</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">אימות הסיסמה המוצפנת ע"י PasswordHasher.Verify</div>
                    <div class="flow-step-details">
                        <strong>קובץ:</strong> <code>AuthController.cs</code> ו-<code>PasswordHasher.cs</code><br>
                        חילוץ ה-Salt והאיטרציות מהמסד, חישוב האש חוזר ב-FixedTimeEquals. אם שגוי – מוחזר 401 Unauthorized.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">3</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">זיהוי הרשאת מנהל מערכת ויצירת טוקן</div>
                    <div class="flow-step-details">
                        <strong>קובץ:</strong> <code>Controllers/AuthController.cs</code> | <strong>שירות:</strong> <code>TokenService.cs</code><br>
                        השרת בודק האם המשתמש הוא מנהל מערכת (נועם ששונקר), מייצר טוקן ב-<code>MemoryCache</code> ורושם בו <code>IsAdmin = true</code>.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">4</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">פיצול ניתוב בדפדפן (Client-Side Redirection)</div>
                    <div class="flow-step-details">
                        <strong>קובץ:</strong> <code>login.html</code><br>
                        אם <code>res.user.isAdmin === true</code> ⬅️ <strong>הפניה ישירה ללוח הבקרה ב-admin.html</strong>.<br>
                        אם משתמש רגיל (<code>isAdmin === false</code>) ⬅️ <strong>הפניה לארנק הדיגיטלי ב-index.html</strong>.
                    </div>
                </div>
            </div>
        </div>

        <!-- Flow 3: 3-Step Password Reset Flow -->
        <h3 style="font-size: 1.3rem; color: var(--primary); margin: 36px 0 14px;">3. תרשים איפוס סיסמה מאובטח בשלושה שלבים (3-Step Password Reset)</h3>
        <div class="flow-container">
            <div class="flow-step">
                <div class="flow-step-num">שלב 1</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">בקשת קוד אימות למייל (POST /api/forgot-password)</div>
                    <div class="flow-step-details">
                        1. המשתמש מזין אימייל. 2. <code>PasswordResetManager.CanRequestCode</code> בודק שחלפו 60 שניות (Cooldown). 3. מוגרל קוד בן 6 ספרות שנשמר ל-10 דקות בזיכרון. 4. <code>EmailService</code> שולח מייל מעוצב ב-HTML דרך Brevo/Resend/SMTP.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">שלב 2</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">בדיקת קוד האימות (POST /api/verify-reset-code)</div>
                    <div class="flow-step-details">
                        המשתמש מזין את הקוד שקיבל. <code>PasswordResetManager.VerifyCode</code> בודק תוקף ומשווה ב-FixedTimeEquals. אם טעה – סופר ניסיון ומציג כמה נשארו. אחרי 5 טעויות הקוד ננעל.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">שלב 3</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">שמירת סיסמה חדשה ושריפת הקוד (POST /api/reset-password)</div>
                    <div class="flow-step-details">
                        1. <code>ConsumeCode</code> שורף ומבטל את הקוד לצמיתות. 2. הסיסמה החדשה מוצפנת ב-PBKDF2. 3. נשמרת במסד הנתונים ע"י <code>_context.SaveChangesAsync()</code>. 4. המשתמש מועבר להתחברות.
                    </div>
                </div>
            </div>
        </div>

        <!-- Flow 4: Money Transfer Flow -->
        <h3 style="font-size: 1.3rem; color: var(--primary); margin: 36px 0 14px;">4. תרשים תהליך העברת כספים באפליקציה (P2P Money Transfer)</h3>
        <div class="flow-container">
            <div class="flow-step">
                <div class="flow-step-num">1</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">בחירת נמען וסכום במסך ההעברה</div>
                    <div class="flow-step-details"><strong>קובץ:</strong> <code>index.html</code> (view-transfer) | המשתמש בוחר איש קשר או מזין טלפון, סכום בש"ח והערה.</div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">2</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">בדיקת יתרה ולוגיקה ב-RivoStore</div>
                    <div class="flow-step-details"><strong>קובץ:</strong> <code>app.js</code> (transfer) | בדיקה ש-<code>amount &lt;= store.data.balance</code>. אם אין מספיק כסף – הצגת Toast שגיאה אדום ועצירת הפעולה.</div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">3</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">עדכון מאזנים, רישום תנועה ושמירה ב-LocalStorage</div>
                    <div class="flow-step-details">ניכוי הסכום מיתרת הארנק, הפקת מזהה תנועה ייחודי (<code>TX-XXXXXX</code>), עדכון רשימת התנועות ושמירה אוטומטית ע"י <code>store.save()</code>.</div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">4</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">רינדור ממשק מיידי (UI Re-render) וקבלה דיגיטלית</div>
                    <div class="flow-step-details">קריאה ל-<code>UI.renderHome()</code> לעדכון היתרה על המסך, עדכון הווידג'טים, והצגת קבלה דיגיטלית חגיגית עם פרטי ההעברה.</div>
                </div>
            </div>
        </div>

        <!-- Flow 5: Real-Time Admin Authorization & Immediate Revocation (Fail Closed) -->
        <h3 style="font-size: 1.3rem; color: #dc2626; margin: 36px 0 14px;">5. תרשים אימות הרשאות מנהל בזמן אמת, אבטחת שרת וביטול הרשאה מיידי (Fail Closed RBAC)</h3>
        <div class="flow-container">
            <div class="flow-step">
                <div class="flow-step-num">1</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">שליחת בקשה מוגנת לנתיבי Admin בשרת (/api/admin/*)</div>
                    <div class="flow-step-details">
                        <strong>כותרת (Header):</strong> <code>Authorization: Bearer rivo_xxxx</code><br>
                        הדפדפן שולח את הטוקן המוצפן. כל שינוי של <code>isAdmin</code> ב-localStorage או ב-Console אינו משפיע כהוא זה על השרת!
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">2</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">אימות הטוקן ב-TokenService.ValidateToken</div>
                    <div class="flow-step-details">
                        השרת בודק האם הטוקן קיים ב-<code>MemoryCache</code>. אם אינו קיים או שפג תוקפו ⬅️ <strong>401 Unauthorized</strong>.
                    </div>
                </div>
            </div>
            <div class="flow-connector"></div>
            <div class="flow-step">
                <div class="flow-step-num">3</div>
                <div class="flow-step-body">
                    <div class="flow-step-title">שומר סף לאימות מנהל מערכת: CheckAdminAccess</div>
                    <div class="flow-step-details">
                        <strong>קובץ:</strong> <code>AdminController.cs</code><br>
                        השרת בודק את שדה <code>session.IsAdmin</code> בזיכרון המטמון. אם המשתמש אינו מנהל ⬅️ <strong>הבקשה נדחית מיד ב-403 Forbidden!</strong>
                    </div>
                </div>
            </div>
        </div>

    </section>
    `
};
