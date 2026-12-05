using System.Net.Sockets;
using System.Text;
using System.Text.Json;

namespace FinalProject.Services;

// מבנה בקשה בפרוטוקול הסוקטים של Rivo
public class SocketRequest
{
    public string Type { get; set; } = string.Empty;      // LOGIN, BALANCE, TRANSFER, LOGOUT
    public string RequestId { get; set; } = string.Empty; // מזהה ייחודי לבקשה
    public string Payload { get; set; } = string.Empty;   // תוכן הבקשה ב-JSON
}

// מבנה תשובה בפרוטוקול הסוקטים של Rivo
public class SocketResponse
{
    public string Type { get; set; } = string.Empty;      // KEY_EXCHANGE, OK, BALANCE, NOTIFY, ERROR
    public string RequestId { get; set; } = string.Empty;
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Data { get; set; } = string.Empty;
}

// מחלקת עזר לשליחה וקבלה של הודעות ממוסגרות (4 בתים אורך + גוף ההודעה)
public static class SocketProtocol
{
    private const int MaxPacketSize = 65536; // 64KB הגנה מפני חבילות ענק

    // שליחת מערך בתים עם כותרת אורך של 4 בתים (Big-Endian)
    public static void SendPacket(NetworkStream stream, byte[] payload)
    {
        byte[] lengthBytes = BitConverter.GetBytes(payload.Length);
        if (BitConverter.IsLittleEndian)
        {
            Array.Reverse(lengthBytes);
        }

        stream.Write(lengthBytes, 0, 4);
        stream.Write(payload, 0, payload.Length);
        stream.Flush();
    }

    // קריאת חבילה שלמה בלולאה עד שכל הבתים הגיעו
    public static byte[]? ReceivePacket(NetworkStream stream)
    {
        byte[]? lengthBytes = ReadExactBytes(stream, 4);
        if (lengthBytes == null)
        {
            return null;
        }

        if (BitConverter.IsLittleEndian)
        {
            Array.Reverse(lengthBytes);
        }

        int length = BitConverter.ToInt32(lengthBytes, 0);
        if (length <= 0 || length > MaxPacketSize)
        {
            return null;
        }

        return ReadExactBytes(stream, length);
    }

    // קריאה בלולאה כדי לוודא שקיבלנו בדיוק count בתים מהרשת
    private static byte[]? ReadExactBytes(NetworkStream stream, int count)
    {
        byte[] buffer = new byte[count];
        int totalRead = 0;

        while (totalRead < count)
        {
            int bytesRead = stream.Read(buffer, totalRead, count - totalRead);
            if (bytesRead == 0)
            {
                return null; // הלקוח התנתק
            }
            totalRead += bytesRead;
        }

        return buffer;
    }

    public static byte[] ToJsonBytes(object obj)
    {
        string json = JsonSerializer.Serialize(obj);
        return Encoding.UTF8.GetBytes(json);
    }
}
