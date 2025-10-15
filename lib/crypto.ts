export type EncryptedPayload = {
  cipherText: ArrayBuffer;
  iv: Uint8Array;
};

function getSubtle(): SubtleCrypto {
  const maybe = (globalThis as any)?.crypto?.subtle as SubtleCrypto | undefined;
  if (maybe) return maybe;
  throw new Error("WebCrypto SubtleCrypto is unavailable in this environment");
}

export async function importKeyFromPassphrase(passphrase: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const salt = enc.encode("medrec-salt-v1");
  const subtle = getSubtle();
  const baseKey = await subtle.importKey(
    "raw",
    enc.encode(passphrase),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 100_000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptBytes(data: ArrayBuffer, key: CryptoKey): Promise<EncryptedPayload> {
  const subtle = getSubtle();
  const iv = (globalThis as any).crypto.getRandomValues(new Uint8Array(12));
  const cipherText = await subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return { cipherText, iv };
}

export async function decryptBytes(payload: EncryptedPayload, key: CryptoKey): Promise<ArrayBuffer> {
  const subtle = getSubtle();
  return subtle.decrypt(
    { name: "AES-GCM", iv: payload.iv },
    key,
    payload.cipherText
  );
}

export async function fileToArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

export function arrayBufferToBlob(buf: ArrayBuffer, type = "application/octet-stream"): Blob {
  return new Blob([new Uint8Array(buf)], { type });
}

export function packEncrypted(payload: EncryptedPayload): Uint8Array {
  const cipher = new Uint8Array(payload.cipherText);
  const out = new Uint8Array(12 + cipher.byteLength);
  out.set(payload.iv, 0);
  out.set(cipher, 12);
  return out;
}

export function unpackEncrypted(buffer: ArrayBuffer): EncryptedPayload {
  const all = new Uint8Array(buffer);
  if (all.byteLength < 13) throw new Error("Encrypted payload too small");
  const iv = all.slice(0, 12);
  const cipher = all.slice(12);
  return { iv, cipherText: cipher.buffer };
}


