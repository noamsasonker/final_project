module.exports = {
    render: () => `
    <section class="chapter-card" id="ch10">
        <div class="chapter-header">
            <span class="chapter-pill">פרק י' • תרגול ומבחן מעשי בלייב</span>
            <h2 class="chapter-title">פרק י' – הכנה למבחן מעשי (תרחישי שינוי קוד בזמן אמת)</h2>
            <p class="chapter-subtitle">שש משימות קידוד מעשיות נפוצות שבוחן עשוי לבקש ממך לבצע על המחשב במקום, עם הנחיות מדויקות שלב-אחר-שלב.</p>
        </div>

        <div class="speech-box">
            <div class="speech-box-title">💡 טיפ זהב לביצוע משימות קוד מול הבוחן:</div>
            <div class="speech-box-text">
                "אם הבוחן מבקש ממך לשנות משהו בקוד – אל תמהר להקליד! עצור לשתי שניות, הסבר לו בקול רם מה אתה עומד לעשות, באיזה קובץ אתה פותח את השינוי ואיך זה ישפיע על שאר הקבצים. גישה כזו מוכיחה שליטה מוחלטת בארכיטקטורה!"
            </div>
        </div>

        <!-- Task 1 -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.2rem; margin-bottom: 8px;">🛠️ משימה 1: הוספת שדה טלפון (PhoneNumber) למשתמש במסד הנתונים</h3>
            <p style="font-size: 0.93rem; color: var(--text-secondary); margin-bottom: 12px;"><strong>תרחיש בוחן:</strong> "תוסיף למערכת אפשרות לשמור גם מספר טלפון של המשתמש בטבלת ה-Users."</p>
            <div style="background: white; border: 1px solid var(--border); border-radius: 8px; padding: 14px; font-size: 0.92rem; line-height: 1.7;">
                <strong>שלב 1 – פתיחת הקובץ <code>Models/User.cs</code>:</strong><br>
                נוסיף את השדה הבא מתחת ל-Email:<br>
                <div class="code-inline">[MaxLength(20)] public string? PhoneNumber { get; set; }</div><br><br>
                <strong>שלב 2 – עדכון המיפוי ב-<code>Data/AppDbContext.cs</code>:</strong><br>
                בתוך הפעולה <code>OnModelCreating</code>, נוסיף:<br>
                <div class="code-inline">entity.Property(e => e.PhoneNumber).HasMaxLength(20);</div><br><br>
                <strong>שלב 3 – עדכון ה-DTO ב-<code>DTOs/AuthDtos.cs</code>:</strong><br>
                נוסיף את השדה ל-<code>SignupRequest</code> ול-<code>UserDto</code> כדי שהלקוח יוכל לשלוח ולקבל אותו.<br><br>
                <strong>השפעה על המערכת:</strong> הודות ל-<code>EnsureCreated()</code> ב-<code>Program.cs</code>, השרת יעדכן את מסד הנתונים. המאפיין מוגדר כ-Nullable (סימן שאלה), ולכן משתמשים קיימים לא ייפגעו!
            </div>
        </div>

        <!-- Task 2 -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.2rem; margin-bottom: 8px;">🛠️ משימה 2: שינוי אורך קוד האימות מ-6 ספרות ל-4 ספרות</h3>
            <p style="font-size: 0.93rem; color: var(--text-secondary); margin-bottom: 12px;"><strong>תרחיש בוחן:</strong> "הלקוחות מתלוננים שקוד של 6 ספרות ארוך מדי. שנה את המערכת שתפיק קוד בן 4 ספרות בלבד."</p>
            <div style="background: white; border: 1px solid var(--border); border-radius: 8px; padding: 14px; font-size: 0.92rem; line-height: 1.7;">
                <strong>שלב 1 – פתיחת <code>Services/PasswordResetManager.cs</code>:</strong><br>
                בפונקציה <code>GenerateCode</code> (שורה 76), נשנה את טווח המספרים מ-100000..1000000 ל-1000..10000:<br>
                <div class="code-inline">int randomNumber = RandomNumberGenerator.GetInt32(1000, 10000);</div><br><br>
                <strong>שלב 2 – פתיחת <code>DTOs/AuthDtos.cs</code>:</strong><br>
                במחלקה <code>VerifyResetCodeRequest</code> (שורה 97), נשנה את ה-Annotation מ-6 ל-4:<br>
                <div class="code-inline">[StringLength(4, MinimumLength = 4, ErrorMessage = "קוד האימות חייב להכיל 4 ספרות")]</div><br><br>
                <strong>שלב 3 – צד לקוח ב-<code>login.html</code>:</strong><br>
                בשדה הקלט של הקוד נשנה את ה-<code>maxlength="6"</code> ל-<code>maxlength="4"</code>.
            </div>
        </div>

        <!-- Task 3 -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.2rem; margin-bottom: 8px;">🛠️ משימה 3: הוספת בדיקת חוזק סיסמה (אות גדולה ומספר) בעת הרשמה</h3>
            <p style="font-size: 0.93rem; color: var(--text-secondary); margin-bottom: 12px;"><strong>תרחיש בוחן:</strong> "תוסיף חוק אבטחה שדורש מהמשתמש סיסמה חזקה עם לפחות אות גדולה באנגלית ומספר אחד."</p>
            <div style="background: white; border: 1px solid var(--border); border-radius: 8px; padding: 14px; font-size: 0.92rem; line-height: 1.7;">
                <strong>קובץ לעריכה:</strong> <code>Controllers/AuthController.cs</code> בתוך <code>Signup</code> (לפני יצירת המשתמש):<br>
                <div class="code-block-container" style="margin: 10px 0;">
                    <div class="code-block-content" style="padding: 10px 14px; font-size: 0.84rem;">bool hasUpper = request.Password.Any(char.IsUpper);
bool hasDigit = request.Password.Any(char.IsDigit);

if (!hasUpper || !hasDigit)
{
    return BadRequest(new ApiResponse
    {
        Success = false,
        Message = "הסיסמה חייבת להכיל לפחות אות גדולה אחת באנגלית ומספר אחד"
    });
}</div>
                </div>
                <strong>הסבר לבוחן:</strong> השתמשנו בפונקציות המובנות של שפת C# (<code>char.IsUpper</code>, <code>char.IsDigit</code>) עם LINQ, המבצעות בדיקה יעילה ללא צורך בספריות חיצוניות כבדות.
            </div>
        </div>

        <!-- Task 4 -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.2rem; margin-bottom: 8px;">🛠️ משימה 4: הוספת Endpoint חדש של ספירת משתמשים ציבורית</h3>
            <p style="font-size: 0.93rem; color: var(--text-secondary); margin-bottom: 12px;"><strong>תרחיש בוחן:</strong> "תוסיף נתיב ציבורי GET /api/public-stats שמחזיר כמה משתמשים רשומים בארנק, בלי צורך בטוקן."</p>
            <div style="background: white; border: 1px solid var(--border); border-radius: 8px; padding: 14px; font-size: 0.92rem; line-height: 1.7;">
                <strong>קובץ לעריכה:</strong> <code>Controllers/AuthController.cs</code>:<br>
                <div class="code-block-container" style="margin: 10px 0;">
                    <div class="code-block-content" style="padding: 10px 14px; font-size: 0.84rem;">[HttpGet("public-stats")]
public async Task&lt;IActionResult&gt; GetPublicStats()
{
    int totalCount = await _context.Users.CountAsync();
    return Ok(new { totalUsers = totalCount, timestamp = DateTime.UtcNow });
}</div>
                </div>
                <strong>הסבר לבוחן:</strong> השתמשנו ב-<code>CountAsync()</code> מול ה-<code>AppDbContext</code>. הפעולה מחזירה אובייקט אנונימי (Anonymous Object) שהופך אוטומטית ל-JSON עם HTTP 200 OK.
            </div>
        </div>

        <!-- Task 5 -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
            <h3 style="color: var(--primary); font-size: 1.2rem; margin-bottom: 8px;">🛠️ משימה 5: הגבלת סכום העברה מקסימלי (למשל עד 5,000 ₪ להעברה)</h3>
            <p style="font-size: 0.93rem; color: var(--text-secondary); margin-bottom: 12px;"><strong>תרחיש בוחן:</strong> "רגולציה מחייבת להגביל כל העברה בודדת לעד 5,000 ש"ח. איפה ואיך תשנה?"</p>
            <div style="background: white; border: 1px solid var(--border); border-radius: 8px; padding: 14px; font-size: 0.92rem; line-height: 1.7;">
                <strong>קובץ לעריכה:</strong> <code>app.js</code> בתוך המתודה <code>transfer</code> של <code>RivoStore</code>:<br>
                <div class="code-block-container" style="margin: 10px 0;">
                    <div class="code-block-content" style="padding: 10px 14px; font-size: 0.84rem;">if (amount > 5000) {
    return { success: false, message: 'סכום ההעברה המקסימלי לפעולה בודדת מוגבל ל-5,000 ₪' };
}</div>
                </div>
                <strong>הסבר לבוחן:</strong> הבדיקה מבוצעת עוד לפני בדיקת היתרה. אם המשתמש מנסה להעביר יותר מ-5,000 ש"ח, הפעולה נחסמת מיד ומוחזרת הודעת Toast מתאימה למשתמש.
            </div>
        </div>

        <!-- Task 6 -->
        <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 12px; padding: 22px;">
            <h3 style="color: var(--primary); font-size: 1.2rem; margin-bottom: 8px;">🛠️ משימה 6: הבוחן מחק את המילה await בשאילתה – מה קורה ואיך לתקן?</h3>
            <p style="font-size: 0.93rem; color: var(--text-secondary); margin-bottom: 12px;"><strong>תרחיש בוחן:</strong> "מחקתי את ה-await בשורה <code>var user = _context.Users.FirstOrDefaultAsync(...)</code>. מדוע הקוד לא עובד ואיך לתקן?"</p>
            <div style="background: white; border: 1px solid var(--border); border-radius: 8px; padding: 14px; font-size: 0.92rem; line-height: 1.7;">
                <strong>ההסבר למשבר:</strong> ללא <code>await</code>, המשתנה <code>user</code> אינו מכיל אובייקט מסוג <code>User</code>, אלא אובייקט מסוג <code>Task&lt;User?&gt;</code> שמייצג את ההבטחה (Promise) של הפעולה העתידית! כאשר מנסים לגשת ל-<code>user.Password</code> או לבדוק <code>user == null</code>, הקומפיילר יזרוק שגיאת טיפוסים (Type Mismatch).<br><br>
                <strong>התיקון המיידי:</strong> מחזירים את המילה <code>await</code> לפני הפקודה, ומוודאים שבחתימת הפונקציה קיים המודיפייר <code>async</code> וסוג ההחזרה עטוף ב-<code>Task&lt;IActionResult&gt;</code>.
            </div>
        </div>

    </section>
    `
};
