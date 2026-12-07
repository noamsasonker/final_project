using System.Net.Sockets;
using System.Text;
using System.Text.Json;

namespace Rivo.Shared;

public class SocketRequest
{
    public string Type { get; set; } = string.Empty;      // LOGIN, BALANCE, TRANSFER, PING, LOGOUT
    public string RequestId { get; set; } = string.Empty; // מזהה ייחודי לבקשה
    public long Seq { get; set; }                         // מספר רצף עולה נגד Replay
    public string Payload { get; set; } = string.Empty;
}

public class SocketResponse
{
    public string Type { get; set; } = string.Empty;      // KEY_EXCHANGE, OK, BALANCE, PONG, NOTIFY, ERROR
    public string RequestId { get; set; } = string.Empty;
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Data { get; set; } = string.Empty;
}

public static class SocketProtocol
{
    public const int MaxPacketSize = 65536;

    public static void SendPacket(NetworkStream stream, byte[] payload)
    {
        byte[] lengthBytes = BitConverter.GetBytes(payload.Length);
        if (BitConverter.IsLittleEndian) Array.Reverse(lengthBytes);
        stream.Write(lengthBytes, 0, 4);
        stream.Write(payload, 0, payload.Length);
        stream.Flush();
    }

    public static byte[]? ReceivePacket(NetworkStream stream)
    {
        byte[]? lenBytes = ReadExactBytes(stream, 4);
        if (lenBytes == null) return null;
        if (BitConverter.IsLittleEndian) Array.Reverse(lenBytes);

        int length = BitConverter.ToInt32(lenBytes, 0);
        if (length <= 0 || length > MaxPacketSize) return null;

        return ReadExactBytes(stream, length);
    }

    private static byte[]? ReadExactBytes(NetworkStream stream, int count)
    {
        byte[] buffer = new byte[count];
        int totalRead = 0;
        while (totalRead < count)
        {
            int bytesRead = stream.Read(buffer, totalRead, count - totalRead);
            if (bytesRead == 0) return null;
            totalRead += bytesRead;
        }
        return buffer;
    }

    public static byte[] ToJsonBytes(object obj) => Encoding.UTF8.GetBytes(JsonSerializer.Serialize(obj));
}
