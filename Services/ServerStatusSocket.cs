// ספריות לעבודה עם WebSockets וטקסט ב-JSON
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;

namespace FinalProject.Services;

// מחלקה שמנהלת חיבור סוקט (WebSocket) ישיר בין השרת לדפדפן בזמן אמת
public static class ServerStatusSocket
{
    // פעולה שמקבלת את הפנייה מהדפדפן ופותחת ערוץ סוקט דו-כיווני
    public static async Task CheckStatus(HttpContext http)
    {
        // בדיקה שהפנייה היא אכן בקשת סוקט ולא גלישה רגילה
        if (!http.WebSockets.IsWebSocketRequest)
        {
            http.Response.StatusCode = StatusCodes.Status400BadRequest;
            await http.Response.WriteAsync("WebSocket connection expected.");
            return;
        }

        // מקבלים את החיבור ומשדרגים אותו ל-WebSocket
        using var webSocket = await http.WebSockets.AcceptWebSocketAsync();
        var buffer = new byte[1024 * 4];

        // שולחים לדפדפן הודעה ראשונית שהחיבור הצליח
        var initialPayload = JsonSerializer.Serialize(new
        {
            type = "CONNECTED",
            status = "online",
            serverTime = DateTime.UtcNow.ToString("o"),
            message = "Server status WebSocket connected successfully"
        });
        byte[] initialBytes = Encoding.UTF8.GetBytes(initialPayload);
        await webSocket.SendAsync(new ArraySegment<byte>(initialBytes), WebSocketMessageType.Text, true, CancellationToken.None);

        // לולאה שרצה כל עוד הדפדפן מחובר
        while (webSocket.State == WebSocketState.Open)
        {
            // ממתינים להודעה מהדפדפן
            var result = await webSocket.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);

            // אם המשתמש סגר את הדף
            if (result.MessageType == WebSocketMessageType.Close)
            {
                await webSocket.CloseAsync(WebSocketCloseStatus.NormalClosure, "Closing", CancellationToken.None);
                break;
            }

            // אם התקבלה הודעת טקסט
            if (result.MessageType == WebSocketMessageType.Text)
            {
                string receivedText = Encoding.UTF8.GetString(buffer, 0, result.Count).Trim();

                // אם הדפדפן שאל PING (בדיקת דופק) - השרת עונה מיד PONG
                if (receivedText.Equals("PING", StringComparison.OrdinalIgnoreCase))
                {
                    byte[] pongBytes = Encoding.UTF8.GetBytes("PONG");
                    await webSocket.SendAsync(new ArraySegment<byte>(pongBytes), WebSocketMessageType.Text, true, CancellationToken.None);
                }
                else
                {
                    // אם הדפדפן ביקש נתונים - מחזירים לו כמה שניות השרת רץ ושם המסד
                    var statusPayload = JsonSerializer.Serialize(new
                    {
                        type = "STATUS_UPDATE",
                        status = "online",
                        serverTime = DateTime.UtcNow.ToString("o"),
                        uptimeSeconds = Environment.TickCount64 / 1000,
                        database = "FinalProjectDB"
                    });
                    byte[] statusBytes = Encoding.UTF8.GetBytes(statusPayload);
                    await webSocket.SendAsync(new ArraySegment<byte>(statusBytes), WebSocketMessageType.Text, true, CancellationToken.None);
                }
            }
        }
    }
}
