import { createHash, createHmac } from "node:crypto";

// Minimal AWS Signature V4 query presigning for S3-compatible storage
// (Cloudflare R2, AWS S3, MinIO). Pure so it can be unit tested.

export type S3Target = {
  endpoint: string; // e.g. https://<account>.r2.cloudflarestorage.com
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  pathStyle: boolean;
};

const encode = (value: string) =>
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
const hmac = (key: Buffer | string, value: string) =>
  createHmac("sha256", key).update(value).digest();
const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export function objectUrl(target: S3Target, key: string) {
  const endpoint = new URL(target.endpoint);
  const path = key.split("/").map(encode).join("/");
  return target.pathStyle
    ? `${endpoint.protocol}//${endpoint.host}/${target.bucket}/${path}`
    : `${endpoint.protocol}//${target.bucket}.${endpoint.host}/${path}`;
}

export function presignUrl(
  target: S3Target,
  method: "GET" | "PUT",
  key: string,
  expiresSeconds: number,
  now = new Date(),
) {
  const url = new URL(objectUrl(target, key));
  const amzDate = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const day = amzDate.slice(0, 8);
  const scope = `${day}/${target.region}/s3/aws4_request`;
  const params: [string, string][] = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${target.accessKeyId}/${scope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expiresSeconds)],
    ["X-Amz-SignedHeaders", "host"],
  ];
  const query = params
    .map(([k, v]) => [encode(k), encode(v)])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const canonical = [
    method,
    url.pathname,
    query,
    `host:${url.host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256(canonical),
  ].join("\n");
  const signingKey = hmac(
    hmac(hmac(hmac(`AWS4${target.secretAccessKey}`, day), target.region), "s3"),
    "aws4_request",
  );
  const signature = createHmac("sha256", signingKey)
    .update(stringToSign)
    .digest("hex");
  return `${url.origin}${url.pathname}?${query}&X-Amz-Signature=${signature}`;
}
