import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { localPath, storageDriver } from "@/lib/storage";

export const runtime = "nodejs";
type Context = { params: Promise<{ key: string[] }> };

const KEY = /^media\/[0-9a-f-]{36}\.(mp4|mov)$/;

// Serves locally stored videos (STORAGE_DRIVER=local) with Range support so
// browsers can seek and Meta can fetch the file while publishing.
async function serve(request: Request, context: Context, head: boolean) {
  const key = (await context.params).key.join("/");
  if (storageDriver() !== "local" || !KEY.test(key))
    return new Response("Not found", { status: 404 });
  const path = localPath(key);
  const info = await stat(path).catch(() => null);
  if (!info?.isFile()) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = {
    "Content-Type": key.endsWith(".mov") ? "video/quicktime" : "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  let start = 0;
  let end = info.size - 1;
  let status = 200;
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      end = range[2]
        ? Math.min(Number(range[2]), info.size - 1)
        : info.size - 1;
    } else {
      start = Math.max(0, info.size - Number(range[2]));
    }
    if (start > end || start >= info.size)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${info.size}` },
      });
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  if (head) return new Response(null, { status, headers });
  const body = Readable.toWeb(
    createReadStream(path, { start, end }),
  ) as ReadableStream;
  return new Response(body, { status, headers });
}

export function GET(request: Request, context: Context) {
  return serve(request, context, false);
}

export function HEAD(request: Request, context: Context) {
  return serve(request, context, true);
}
