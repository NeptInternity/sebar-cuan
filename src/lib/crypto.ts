import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

// AES-256-GCM for tokens and secrets (PRD: kepatuhan dan keamanan). The key
// comes from ENCRYPTION_KEY; npm run predev creates one in .env.local.
function masterKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY ?? "";
  if (!/^[0-9a-f]{64}$/i.test(raw))
    throw new Error(
      "ENCRYPTION_KEY must be 64 hex characters. Run npm run predev to create it.",
    );
  return Buffer.from(raw, "hex");
}

// Separate keys per purpose so the encryption key is never reused for signing.
function subkey(purpose: string) {
  return createHmac("sha256", masterKey()).update(`sebar:${purpose}`).digest();
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", subkey("encrypt"), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    data.toString("base64url"),
  ].join(".");
}

export function decryptSecret(payload: string): string {
  const [version, iv, tag, data] = payload.split(".");
  if (version !== "v1" || !iv || !tag || data === undefined)
    throw new Error("Unsupported encrypted value.");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    subkey("encrypt"),
    Buffer.from(iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

// Raw IP addresses are never stored (PRD: hash IP).
export function hashIp(ip: string | null | undefined) {
  if (!ip) return null;
  return createHmac("sha256", subkey("ip"))
    .update(ip)
    .digest("hex")
    .slice(0, 32);
}

export function hashText(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function signValue(value: string, purpose: string) {
  return createHmac("sha256", subkey(purpose))
    .update(value)
    .digest("base64url");
}

export function verifySignedValue(
  value: string,
  signature: string,
  purpose: string,
) {
  const expected = Buffer.from(signValue(value, purpose));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function randomCode(length: number) {
  const alphabet = "abcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(length);
  let code = "";
  for (const byte of bytes) code += alphabet[byte % alphabet.length];
  return code;
}
