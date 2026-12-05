using System.Security.Cryptography;

namespace FinalProject.Services;

// מחלקת עזר להצפנת התעבורה בסוקט: החלפת מפתחות RSA והצפנת הודעות ב-AES-GCM
public static class CryptoHelper
{
    private const int NonceSize = 12;
    private const int TagSize = 16;

    // הצפנת נתונים עם מפתח AES-256 משותף
    public static byte[] EncryptAesGcm(byte[] plaintext, byte[] aesKey)
    {
        byte[] nonce = RandomNumberGenerator.GetBytes(NonceSize);
        byte[] ciphertext = new byte[plaintext.Length];
        byte[] tag = new byte[TagSize];

        using var aes = new AesGcm(aesKey, TagSize);
        aes.Encrypt(nonce, plaintext, ciphertext, tag);

        // מבנה החבילה המוצפנת: [12 בתים Nonce] + [16 בתים Tag] + [תוכן מוצפן]
        byte[] result = new byte[NonceSize + TagSize + ciphertext.Length];
        Buffer.BlockCopy(nonce, 0, result, 0, NonceSize);
        Buffer.BlockCopy(tag, 0, result, NonceSize, TagSize);
        Buffer.BlockCopy(ciphertext, 0, result, NonceSize + TagSize, ciphertext.Length);
        return result;
    }

    // פענוח נתונים עם מפתח AES-256 משותף
    public static byte[] DecryptAesGcm(byte[] encryptedPacket, byte[] aesKey)
    {
        if (encryptedPacket.Length < NonceSize + TagSize)
        {
            throw new CryptographicException("חבילה מוצפנת קצרה מדי");
        }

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
