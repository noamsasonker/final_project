using System.Net;
using System.Net.Mail;
using System.Text;
using System.Text.Json;

namespace FinalProject.Services;

// מחלקה שאחראית על שליחת הודעות אימייל לאיפוס סיסמה
public class EmailService : IEmailService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailService> _logger;
    private readonly IWebHostEnvironment _env;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger, IWebHostEnvironment env)
    {
        _configuration = configuration;
        _logger = logger;
        _env = env;
    }

    public bool IsEmailConfigured()
    {
        string? brevoKey = Environment.GetEnvironmentVariable("BREVO_API_KEY") ?? _configuration["EmailSettings:BrevoApiKey"];
        if (!string.IsNullOrWhiteSpace(brevoKey) && !brevoKey.Contains("YOUR_"))
        {
            return true;
        }

        string? resendKey = Environment.GetEnvironmentVariable("RESEND_API_KEY") ?? _configuration["EmailSettings:ResendApiKey"];
        if (!string.IsNullOrWhiteSpace(resendKey) && !resendKey.Contains("YOUR_"))
        {
            return true;
        }

        string? host = Environment.GetEnvironmentVariable("EMAIL_HOST") ?? _configuration["EmailSettings:Host"];
        string? password = Environment.GetEnvironmentVariable("EMAIL_PASS") ?? _configuration["EmailSettings:Password"];
        if (!string.IsNullOrWhiteSpace(host) && !string.IsNullOrWhiteSpace(password) && !password.Contains("YOUR_SMTP_PASSWORD"))
        {
            return true;
        }

        return false;
    }

    public async Task<EmailSendResult> SendPasswordResetEmailAsync(string toEmail, string username, string resetCode)
    {
        string subject = "Rivo - קוד אימות לאיפוס סיסמה";
        // קידוד שם המשתמש למניעת הזרקת HTML במייל
        string safeUsername = WebUtility.HtmlEncode(username);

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
        <h2>שלום {safeUsername},</h2>
        <p>קיבלנו בקשה לאיפוס הסיסמה לחשבונך בארנק Rivo.</p>
        <p>הקוד לאימות הוא:</p>
        <div class=""code"">{resetCode}</div>
        <p>הקוד תקף ל-10 דקות בלבד. אם לא ביקשת לאפס סיסמה, ניתן להתעלם מהודעה זו בבטחה.</p>
    </div>
</body>
</html>";

        string senderEmail = _configuration["EmailSettings:SenderEmail"] ?? "noamsasonker2@gmail.com";
        string senderName = _configuration["EmailSettings:SenderName"] ?? "Rivo Security";

        // 1. Brevo API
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
                    return new EmailSendResult { Success = true, Message = "קוד האימות נשלח בהצלחה לכתובת האימייל שלך" };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed sending email via Brevo API");
            }
        }

        // 2. Resend API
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
                    return new EmailSendResult { Success = true, Message = "המייל נשלח בהצלחה" };
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed sending via Resend API");
            }
        }

        // 3. SMTP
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
                return new EmailSendResult { Success = true, Message = "המייל נשלח בהצלחה" };
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to send email via SMTP");
            }
        }

        // 4. הדפסת הקוד ללוג מותרת רק בסביבת פיתוח (Development)
        if (_env.IsDevelopment())
        {
            _logger.LogInformation("[Dev Email Simulated] Reset email for {ToEmail} with code {Code}", toEmail, resetCode);
            return new EmailSendResult
            {
                Success = true,
                Message = "קוד אימות הופק בסביבת פיתוח",
                IsSimulated = true
            };
        }

        return new EmailSendResult
        {
            Success = false,
            Message = "שליחת האימייל נכשלה. נא לנסות שוב מאוחר יותר.",
            IsSimulated = false
        };
    }
}
