using System.Net.WebSockets;
using System.Text;
using System.Text.Json;

namespace FinalProject.Services;

// מחלקה שמנהלת חיבור WebSocket לדופק השרת מול לוח הבקרה של המנהל
public static class ServerStatusSocket
{
    private static int _activeConnections = 0;
    private const int MaxConnections = 50;

    public static async Task CheckStatus(HttpContext http)
    {
        if (!http.WebSockets.IsWebSocketRequest)
        {
            http.Response.StatusCode = StatusCodes.Status400BadRequest;
            await http.Response.WriteAsync("WebSocket connection expected.");
            return;
        }

        if (Interlocked.Increment(ref _activeConnections) > MaxConnections)
        {
            Interlocked.Decrement(ref _activeConnections);
            http.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
            await http.Response.WriteAsync("Too many WebSocket connections.");
            return;
        }

        try
        {
            using var webSocket = await http.WebSockets.AcceptWebSocketAsync();
            var buffer = new byte[1024 * 4];

            var initialPayload = JsonSerializer.Serialize(new
            {
                type = "CONNECTED",
                status = "online",
                serverTime = DateTime.UtcNow.ToString("o"),
                message = "Server status WebSocket connected successfully"
            });
            byte[] initialBytes = Encoding.UTF8.GetBytes(initialPayload);
            await webSocket.SendAsync(new ArraySegment<byte>(initialBytes), WebSocketMessageType.Text, true, CancellationToken.None);

            while (webSocket.State == WebSocketState.Open)
            {
                // הגבלת זמן המתנה (Timeout) של 30 שניות לכל הודעה כדי למנוע חיבורים תקועים
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(30));
                var result = await webSocket.ReceiveAsync(new ArraySegment<byte>(buffer), cts.Token);

                if (result.MessageType == WebSocketMessageType.Close)
                {
                    await webSocket.CloseAsync(WebSocketCloseStatus.NormalClosure, "Closing", CancellationToken.None);
                    break;
                }

                if (result.MessageType == WebSocketMessageType.Text)
                {
                    string receivedText = Encoding.UTF8.GetString(buffer, 0, result.Count).Trim();

                    if (receivedText.Equals("PING", StringComparison.OrdinalIgnoreCase))
                    {
                        byte[] pongBytes = Encoding.UTF8.GetBytes("PONG");
                        await webSocket.SendAsync(new ArraySegment<byte>(pongBytes), WebSocketMessageType.Text, true, CancellationToken.None);
                    }
                    else
                    {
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
        catch (WebSocketException)
        {
            // ניתוק פתאומי של הלקוח - נסגר בצורה בטוחה בלי להפיל את השרת
        }
        catch (OperationCanceledException)
        {
            // חריגה מזמן ההמתנה (Timeout)
        }
        catch (Exception)
        {
            // כל שגיאת תקשורת אחרת מטופלת בשקט
        }
        finally
        {
            Interlocked.Decrement(ref _activeConnections);
        }
    }
}
