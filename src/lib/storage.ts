import "server-only";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { dirname, isAbsolute, normalize, resolve, sep } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { publicBaseUrl } from "@/lib/config";
import { signValue, verifySignedValue } from "@/lib/crypto";
import { objectUrl, presignUrl, type S3Target } from "@/lib/sigv4";

// Object storage for rendered and uploaded media. STORAGE_DRIVER=s3 uses any
// S3-compatible bucket (Cloudflare R2 recommended) through presigned URLs;
// the default "local" driver keeps files in STORAGE_DIR for development.

export function storageDriver(): "local" | "s3" {
  return process.env.STORAGE_DRIVER === "s3" ? "s3" : "local";
}

function s3Target(): S3Target {
  const need = (name: string) => {
    const value = process.env[name];
    if (!value) throw new Error(`${name} wajib diisi saat STORAGE_DRIVER=s3.`);
    return value;
  };
  return {
    endpoint: need("S3_ENDPOINT"),
    region: process.env.S3_REGION || "auto",
    bucket: need("S3_BUCKET"),
    accessKeyId: need("S3_ACCESS_KEY_ID"),
    secretAccessKey: need("S3_SECRET_ACCESS_KEY"),
    pathStyle: process.env.S3_PATH_STYLE !== "false",
  };
}

export function storageRoot() {
  const dir = process.env.STORAGE_DIR || ".data/storage";
  // Runtime data folder, not source: keep it out of build output tracing.
  return isAbsolute(dir)
    ? dir
    : resolve(/*turbopackIgnore: true*/ process.cwd(), dir);
}

export function localPath(key: string) {
  const root = storageRoot();
  const full = normalize(resolve(root, key));
  if (!full.startsWith(root + sep))
    throw new Error("Kunci penyimpanan tidak valid.");
  return full;
}

export function publicUrlFor(key: string) {
  if (storageDriver() === "s3") {
    const base = process.env.S3_PUBLIC_URL;
    return base
      ? `${base.replace(/\/+$/, "")}/${key}`
      : objectUrl(s3Target(), key);
  }
  return `${publicBaseUrl()}/media/${key}`;
}

type UploadToken = { key: string; exp: number; max: number; type: string };

export function createUploadUrl(
  key: string,
  contentType: string,
  maxBytes: number,
) {
  if (storageDriver() === "s3")
    return {
      url: presignUrl(s3Target(), "PUT", key, 900),
      method: "PUT" as const,
      headers: { "Content-Type": contentType },
    };
  const payload = Buffer.from(
    JSON.stringify({
      key,
      exp: Date.now() + 15 * 60_000,
      max: maxBytes,
      type: contentType,
    } satisfies UploadToken),
  ).toString("base64url");
  const token = `${payload}.${signValue(payload, "upload")}`;
  return {
    url: `${publicBaseUrl()}/api/storage/upload?token=${token}`,
    method: "PUT" as const,
    headers: { "Content-Type": contentType },
  };
}

export function readUploadToken(token: string): UploadToken | null {
  const [payload, signature] = token.split(".");
  if (
    !payload ||
    !signature ||
    !verifySignedValue(payload, signature, "upload")
  )
    return null;
  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as UploadToken;
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

// Streams a request body to local storage, refusing anything over `max` bytes.
export async function writeLocalStream(
  key: string,
  body: ReadableStream<Uint8Array>,
  max: number,
) {
  const target = localPath(key);
  await mkdir(dirname(target), { recursive: true });
  let size = 0;
  const source = Readable.fromWeb(body as never);
  source.on("data", (chunk: Buffer) => {
    size += chunk.length;
    if (size > max) source.destroy(new Error("FILE_TOO_LARGE"));
  });
  await pipeline(source, createWriteStream(target));
  return size;
}

export async function putFile(
  key: string,
  filePath: string,
  contentType: string,
) {
  if (storageDriver() === "s3") {
    const info = await stat(filePath);
    const response = await fetch(presignUrl(s3Target(), "PUT", key, 900), {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(info.size),
      },
      body: Readable.toWeb(createReadStream(filePath)) as ReadableStream,
      duplex: "half",
    } as RequestInit);
    if (!response.ok)
      throw new Error(`Unggah ke object storage gagal (${response.status}).`);
    return;
  }
  const target = localPath(key);
  await mkdir(dirname(target), { recursive: true });
  await pipeline(createReadStream(filePath), createWriteStream(target));
}

// Where the worker can read a stored object: a file path or a signed URL.
export function readableSource(key: string) {
  return storageDriver() === "s3"
    ? presignUrl(s3Target(), "GET", key, 900)
    : localPath(key);
}
