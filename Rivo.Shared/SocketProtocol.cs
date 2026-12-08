using System.Net.Sockets;
using System.Text;
using System.Text.Json;

namespace Rivo.Shared;

/// <summary>
/// מבנה בקשה אחיד בפרוטוקול הסוקטים של Rivo (משותף לשרת וללקוח)
/// </summary>
public class SocketRequest
{
    public string Type { get; set; } = string.Empty;      // סוג הפעולה: LOGIN, BALANCE, TRANSFER, PING, LOGOUT
    public string RequestId { get; set; } = string.Empty; // מזהה ייחודי לכל בקשה להתאמת תשובה ומניעת Replay
    public long Seq { get; set; }                         // מספר רצף עולה בכל הודעה למניעת שליחה חוזרת (Replay)
    public string Payload { get; set; } = string.Empty;   // תוכן הבקשה בפורמט JSON
}

/// <summary>
/// מבנה תשובה אחיד מהשרת ללקוח בפרוטוקול הסוקטים
/// </summary>
public class SocketResponse
{
    public string Type { get; set; } = string.Empty;      // KEY_EXCHANGE, OK, BALANCE, PONG, NOTIFY, ERROR
    public string RequestId { get; set; } = string.Empty;
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Data { get; set; } = string.Empty;
}

/// <summary>
/// מחלקת עזר למסגור הודעות TCP: כותרת אורך קבועה של 4 בתים (Big-Endian) + גוף ההודעה
/// </summary>
public static class SocketProtocol
{
    public const int MaxPacketSize = 65536; // הגבלת חבילה ל-64KB להגנה מפני הצפת זיכרון (DoS)

    // שולחת חבילה שלמה: קודם 4 בתים של האורך בסדר רשת (Big-Endian), ואז את התוכן
    public static void SendPacket(NetworkStream stream, byte[] payload)
    {
        byte[] lengthBytes = BitConverter.GetBytes(payload.Length);
        if (BitConverter.IsLittleEndian) Array.Reverse(lengthBytes); // המרה לסדר בתים אחיד ברשת
        stream.Write(lengthBytes, 0, 4);
        stream.Write(payload, 0, payload.Length);
        stream.Flush();
    }

    // קוראת חבילה שלמה מהזרם: קודם 4 בתים של האורך, ואז את כל גוף ההודעה
    public static byte[]? ReceivePacket(NetworkStream stream)
    {
        byte[]? lenBytes = ReadExactBytes(stream, 4);
        if (lenBytes == null) return null;
        if (BitConverter.IsLittleEndian) Array.Reverse(lenBytes);

        int length = BitConverter.ToInt32(lenBytes, 0);
        if (length <= 0 || length > MaxPacketSize) return null;

        return ReadExactBytes(stream, length);
    }

    // קוראת בלולאה עד שמגיעים בדיוק count בתים (כי TCP יכול לפצל הודעה למספר חלקים)
    private static byte[]? ReadExactBytes(NetworkStream stream, int count)
    {
        byte[] buffer = new byte[count];
        int totalRead = 0;
        while (totalRead < count)
        {
            int bytesRead = stream.Read(buffer, totalRead, count - totalRead);
            if (bytesRead == 0) return null; // הצד השני סגר את החיבור
            totalRead += bytesRead;
        }
        return buffer;
    }

    public static byte[] ToJsonBytes(object obj) => Encoding.UTF8.GetBytes(JsonSerializer.Serialize(obj));
}
