import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

// Server-only AES-256-GCM encryption for secret/password notes at rest.
const PREFIX = "enc:v1:";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;
const HKDF_SALT = "life-notes-v1";
const HKDF_INFO = "aes-256-gcm-secret-note";

function deriveKey(): Buffer {
  const master = process.env.NOTES_ENCRYPTION_KEY || process.env.NEON_AUTH_COOKIE_SECRET;
  if (!master || master.length < 16) {
    throw new Error(
      "NOTES_ENCRYPTION_KEY (or NEON_AUTH_COOKIE_SECRET, min 16 chars) is required to encrypt secret notes.",
    );
  }
  return Buffer.from(hkdfSync("sha256", master, HKDF_SALT, HKDF_INFO, KEY_BYTES));
}

export function isEncryptedValue(value: string): boolean {
  return value.startsWith(PREFIX);
}

/** Encrypts plaintext using AES-256-GCM and encodes as `enc:v1:<iv>:<tag>:<ciphertext>`. */
export function encryptNoteContent(plaintext: string): string {
  const key = deriveKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

/** Decrypts a value produced by `encryptNoteContent`. Leaves non-encrypted values untouched. */
export function decryptNoteContent(stored: string): string {
  if (!isEncryptedValue(stored)) return stored;
  const parts = stored.slice(PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted note payload");
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = deriveKey();
  const iv = Buffer.from(ivB64, "base64");
  const tag = Buffer.from(tagB64, "base64");
  const data = Buffer.from(dataB64, "base64");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error("Malformed encrypted note payload");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
