using System.Security.Cryptography;

namespace Rivo.Shared;

/// <summary>
/// מחלקת עזר להצפנת התעבורה בסוקט: AES-256-GCM להודעות וטביעת אצבע SHA-256 לאימות מפתח השרת
/// </summary>
public static class CryptoHelper
{
    private const int NonceSize = 12; // 12 בתים אקראיים חד-פעמיים לכל הודעה ב-AES-GCM
    private const int TagSize = 16;   // 16 בתים לחתימת אימות (Authentication Tag) נגד שינוי הודעה

    // מחשבת טביעת אצבע SHA-256 של המפתח הציבורי של השרת (Pinning נגד MITM)
    public static string GetPublicKeyFingerprint(byte[] spkiBytes)
    {
        byte[] hash = SHA256.HashData(spkiBytes);
        return Convert.ToHexString(hash);
    }

    // מצפינה נתונים עם מפתח AES-256 משותף ומחזירה: [Nonce (12B)] + [Tag (16B)] + [טקסט מוצפן]
    public static byte[] EncryptAesGcm(byte[] plaintext, byte[] aesKey)
    {
        byte[] nonce = RandomNumberGenerator.GetBytes(NonceSize);
        byte[] ciphertext = new byte[plaintext.Length];
        byte[] tag = new byte[TagSize];

        using var aes = new AesGcm(aesKey, TagSize);
        aes.Encrypt(nonce, plaintext, ciphertext, tag);

        byte[] result = new byte[NonceSize + TagSize + ciphertext.Length];
        Buffer.BlockCopy(nonce, 0, result, 0, NonceSize);
        Buffer.BlockCopy(tag, 0, result, NonceSize, TagSize);
        Buffer.BlockCopy(ciphertext, 0, result, NonceSize + TagSize, ciphertext.Length);
        return result;
    }

    // מפרקת את החבילה המוצפנת, מאמתת את ה-Tag ומפענחת חזרה לטקסט המקורי
    public static byte[] DecryptAesGcm(byte[] encryptedPacket, byte[] aesKey)
    {
        if (encryptedPacket.Length < NonceSize + TagSize)
            throw new CryptographicException("חבילה מוצפנת קצרה מדי");

        byte[] nonce = new byte[NonceSize];
        byte[] tag = new byte[TagSize];
        int cipherLength = encryptedPacket.Length - NonceSize - TagSize;
        byte[] ciphertext = new byte[cipherLength];
        byte[] plaintext = new byte[cipherLength];

        Buffer.BlockCopy(encryptedPacket, 0, nonce, 0, NonceSize);
        Buffer.BlockCopy(encryptedPacket, NonceSize, tag, 0, TagSize);
        Buffer.BlockCopy(encryptedPacket, NonceSize + TagSize, ciphertext, 0, cipherLength);

        using var aes = new AesGcm(aesKey, TagSize);
        aes.Decrypt(nonce, ciphertext, tag, plaintext);
        return plaintext;
    }
}
