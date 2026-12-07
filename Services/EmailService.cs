using System.Net;
using System.Net.Mail;

namespace FinalProject.Services;

// שירות שליחת אימיילים פשוט וברור דרך SMTP (עם הדמיית פיתוח כשאין מפתחות)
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
        string? host = Environment.GetEnvironmentVariable("EMAIL_HOST") ?? _configuration["EmailSettings:Host"];
        string? password = Environment.GetEnvironmentVariable("EMAIL_PASS") ?? _configuration["EmailSettings:Password"];
        return !string.IsNullOrWhiteSpace(host) &&
               !string.IsNullOrWhiteSpace(password) &&
               !password.Contains("YOUR_SMTP_PASSWORD");
    }

    public async Task<EmailSendResult> SendPasswordResetEmailAsync(string toEmail, string username, string resetCode)
    {
        string subject = "Rivo - קוד אימות לאיפוס סיסמה";
        string safeUsername = WebUtility.HtmlEncode(username);
        string htmlBody = $"<div dir='rtl' style='font-family:Arial,sans-serif;padding:20px;'>" +
                          $"<h2>שלום {safeUsername},</h2>" +
                          $"<p>קוד האימות שלך לאיפוס הסיסמה בארנק Rivo הוא:</p>" +
                          $"<h1 style='color:#2563eb;letter-spacing:4px;'>{resetCode}</h1>" +
                          $"<p>הקוד תקף ל-10 דקות בלבד.</p></div>";

        string senderEmail = _configuration["EmailSettings:SenderEmail"] ?? "noamsasonker2@gmail.com";
        string senderName = _configuration["EmailSettings:SenderName"] ?? "Rivo Security";

        if (IsEmailConfigured())
        {
            try
            {
                string host = Environment.GetEnvironmentVariable("EMAIL_HOST") ?? _configuration["EmailSettings:Host"]!;
                string password = Environment.GetEnvironmentVariable("EMAIL_PASS") ?? _configuration["EmailSettings:Password"]!;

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
                    Credentials = new NetworkCredential(senderEmail, password),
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

        // בסביבת פיתוח בלבד מדפיסים את הקוד ללוג לצורך בדיקה מקומית
        if (_env.IsDevelopment())
        {
            _logger.LogInformation("[Dev Email Simulated] Reset code for {ToEmail}: {Code}", toEmail, resetCode);
            return new EmailSendResult { Success = true, Message = "קוד אימות הופק בסביבת פיתוח", IsSimulated = true };
        }

        return new EmailSendResult { Success = false, Message = "שליחת האימייל נכשלה" };
    }
}
