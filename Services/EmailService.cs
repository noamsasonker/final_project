// ספריות לתקשורת רשת, שליחת דוא"ל וטיפול ב-JSON
using System.Net;
using System.Net.Mail;
using System.Text;
using System.Text.Json;

namespace FinalProject.Services;

// מחלקה שאחראית על שליחת הודעות אימייל לאיפוס סיסמה
public class EmailService : IEmailService
{
    // משתנה לקריאת הגדרות מקובץ appsettings.json
    private readonly IConfiguration _configuration;
    // משתנה לכתיבת הודעות ביומן של השרת
    private readonly ILogger<EmailService> _logger;

    // בנאי שמקבל את ההגדרות ואת היומן
    public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    // בודק האם המערכת מוגדרת לשליחת מיילים
    public bool IsEmailConfigured()
    {
        // 1. בדיקת מפתח Brevo
        string? brevoKey = Environment.GetEnvironmentVariable("BREVO_API_KEY");
        if (string.IsNullOrWhiteSpace(brevoKey))
        {
            brevoKey = _configuration["EmailSettings:BrevoApiKey"];
        }
        if (!string.IsNullOrWhiteSpace(brevoKey) && !brevoKey.Contains("YOUR_"))
        {
            return true;
        }

        // 2. בדיקת מפתח Resend
        string? resendKey = Environment.GetEnvironmentVariable("RESEND_API_KEY");
        if (string.IsNullOrWhiteSpace(resendKey))
        {
            resendKey = _configuration["EmailSettings:ResendApiKey"];
        }
        if (!string.IsNullOrWhiteSpace(resendKey) && !resendKey.Contains("YOUR_"))
        {
            return true;
        }

        // 3. בדיקת הגדרות שרת SMTP
        string? host = Environment.GetEnvironmentVariable("EMAIL_HOST") ?? _configuration["EmailSettings:Host"];
        string? password = Environment.GetEnvironmentVariable("EMAIL_PASS") ?? _configuration["EmailSettings:Password"];

        if (!string.IsNullOrWhiteSpace(host) && !string.IsNullOrWhiteSpace(password) && !password.Contains("YOUR_SMTP_PASSWORD"))
        {
            return true;
        }

        return false;
    }

    // פעולה אסינכרונית ששולחת את המייל למשתמש
    public async Task<EmailSendResult> SendPasswordResetEmailAsync(string toEmail, string username, string resetCode)
    {
        string subject = "Rivo - קוד אימות לאיפוס סיסמה";

        // עיצוב הודעת הדוא"ל ב-HTML פשוט ויפה
        string htmlBody = $@"
<!DOCTYPE html>
<html dir=""rtl"" lang=""he"">
<head>
    <meta charset=""utf-8"">
    <style>
        body {{ font-family: Arial, sans-serif; background-color: #f8fafc; padding: 20px; }}
        .card {{ background: #ffffff; max-width: 500px; margin: auto; padding: 30px; border-radius: 12px; direction: rtl; }}
        .brand {{ color: #1e3a8a; font-size: 28px; font-weight: bold; text-align: center; }}
        .code {{ font-size: 32px; font-weight: bold; letter-spacing: 6px; text-align: center; color: #2563eb; background: #eff6ff; padding: 14px; border-radius: 8px; margin: 20px 0; }}
        p {{ color: #334155; line-height: 1.6; font-size: 16px; }}
    </style>
</head>
<body>
    <div class=""card"">
        <div class=""brand"">Rivo</div>
        <h2>שלום {username},</h2>
        <p>קיבלנו בקשה לאיפוס הסיסמה לחשבונך בארנק Rivo.</p>
        <p>הקוד לאימות הוא:</p>
        <div class=""code"">{resetCode}</div>
        <p>הקוד תקף ל-10 דקות בלבד. אם לא ביקשת לאפס סיסמה, ניתן להתעלם מהודעה זו בבטחה.</p>
    </div>
</body>
</html>";

        _logger.LogInformation("Preparing password reset email for {ToEmail}", toEmail);

        string senderEmail = _configuration["EmailSettings:SenderEmail"] ?? "noamsasonker2@gmail.com";
        string senderName = _configuration["EmailSettings:SenderName"] ?? "Rivo Security";

        // 1. ניסיון שליחה דרך Brevo API
        string? brevoKey = Environment.GetEnvironmentVariable("BREVO_API_KEY") ?? _configuration["EmailSettings:BrevoApiKey"];
        if (!string.IsNullOrWhiteSpace(brevoKey) && !brevoKey.Contains("YOUR_"))
        {
            try
            {
                using var client = new HttpClient();
                client.DefaultRequestHeaders.Add("api-key", brevoKey);
                client.DefaultRequestHeaders.Add("Accept", "application/json");

                var payload = new
                {
                    sender = new { name = senderName, email = senderEmail },
                    to = new[] { new { email = toEmail, name = username } },
                    subject = subject,
                    htmlContent = htmlBody
                };

                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                var res = await client.PostAsync("https://api.brevo.com/v3/smtp/email", content);

                if (res.IsSuccessStatusCode)
                {
                    _logger.LogInformation("Email sent successfully via Brevo to {ToEmail}", toEmail);
                    return new EmailSendResult
                    {
                        Success = true,
                        Message = "קוד האימות נשלח בהצלחה לכתובת האימייל שלך דרך Brevo",
                        IsSimulated = false
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed sending email via Brevo API");
            }
        }

        // 2. ניסיון שליחה דרך Resend API
        string? resendKey = Environment.GetEnvironmentVariable("RESEND_API_KEY") ?? _configuration["EmailSettings:ResendApiKey"];
        if (!string.IsNullOrWhiteSpace(resendKey) && !resendKey.Contains("YOUR_"))
        {
            try
            {
                using var client = new HttpClient();
                client.DefaultRequestHeaders.Add("Authorization", "Bearer " + resendKey);

                var payload = new
                {
                    from = senderEmail,
                    to = new[] { toEmail },
                    subject = subject,
                    html = htmlBody
                };

                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                var res = await client.PostAsync("https://api.resend.com/emails", content);

                if (res.IsSuccessStatusCode)
                {
                    _logger.LogInformation("Email sent successfully via Resend to {ToEmail}", toEmail);
                    return new EmailSendResult
                    {
                        Success = true,
                        Message = "המייל נשלח בהצלחה באמצעות Resend",
                        IsSimulated = false
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed sending via Resend API");
            }
        }

        // 3. ניסיון שליחה דרך שרת SMTP (Gmail)
        string? host = Environment.GetEnvironmentVariable("EMAIL_HOST") ?? _configuration["EmailSettings:Host"];
        string? passwordEnv = Environment.GetEnvironmentVariable("EMAIL_PASS") ?? _configuration["EmailSettings:Password"];

        if (!string.IsNullOrWhiteSpace(host) && !string.IsNullOrWhiteSpace(passwordEnv) && !passwordEnv.Contains("YOUR_SMTP_PASSWORD"))
        {
            try
            {
                using var message = new MailMessage
                {
                    From = new MailAddress(senderEmail, senderName),
                    Subject = subject,
                    Body = htmlBody,
                    IsBodyHtml = true
                };
                message.To.Add(new MailAddress(toEmail));

                using var smtp = new SmtpClient(host, 587)
                {
                    EnableSsl = true,
                    UseDefaultCredentials = false,
                    Credentials = new NetworkCredential(senderEmail, passwordEnv),
                    Timeout = 10000
                };

                await smtp.SendMailAsync(message);
                _logger.LogInformation("Email sent successfully via SMTP to {ToEmail}", toEmail);

                return new EmailSendResult
                {
                    Success = true,
                    Message = "המייל נשלח בהצלחה לכתובת האימייל שלך",
                    IsSimulated = false
                };
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to send email via SMTP to {ToEmail}", toEmail);
            }
        }

        // 4. מצב בדיקה והדמיה מקומית (אם אין חיבור לאינטרנט או שחסרים מפתחות)
        _logger.LogInformation("[Email Simulated] Reset email generated for {ToEmail} with code {Code}", toEmail, resetCode);

        return new EmailSendResult
        {
            Success = true,
            Message = "קוד אימות בן 6 ספרות הופק ונשלח לכתובת " + toEmail,
            IsSimulated = true
        };
    }
}
