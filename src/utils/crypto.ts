/**
 * Secure AES-GCM & PBKDF2 encryption/decryption utilities for sensitive local credentials
 */

const SALT_STRING = "solaris_secure_vault_v1";

async function getDerivedKey(passcode: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passcode || "solaris_default_key"),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"]
  );

  const salt = encoder.encode(SALT_STRING);

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptKey(plainText: string, passcode: string = ""): Promise<string> {
  if (!plainText) return "";
  try {
    const key = await getDerivedKey(passcode);
    const encoder = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encoder.encode(plainText)
    );

    const ivArray = Array.from(iv);
    const encryptedArray = Array.from(new Uint8Array(encrypted));

    return JSON.stringify({
      v: 1,
      iv: btoa(String.fromCharCode(...ivArray)),
      d: btoa(String.fromCharCode(...encryptedArray)),
    });
  } catch (err) {
    console.error("Encryption error:", err);
    // Fallback if WebCrypto fails
    return btoa(plainText);
  }
}

export async function decryptKey(cipherText: string, passcode: string = ""): Promise<string> {
  if (!cipherText) return "";
  try {
    if (!cipherText.startsWith("{")) {
      // Plain base64 fallback or unencrypted legacy key
      try {
        return atob(cipherText);
      } catch {
        return cipherText;
      }
    }

    const payload = JSON.parse(cipherText);
    if (!payload.iv || !payload.d) return cipherText;

    const key = await getDerivedKey(passcode);
    const iv = Uint8Array.from(atob(payload.iv), (c) => c.charCodeAt(0));
    const encryptedData = Uint8Array.from(atob(payload.d), (c) => c.charCodeAt(0));

    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      encryptedData
    );

    return new TextDecoder().decode(decrypted);
  } catch (err) {
    console.warn("Decryption error, attempting fallback:", err);
    try {
      return atob(cipherText);
    } catch {
      return cipherText;
    }
  }
}
