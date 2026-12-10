import { after } from "next/server";
import { clientIp } from "@/lib/api";
import { hashIp } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { getLinkByCode, recordClick } from "@/services/links.service";

export const runtime = "nodejs";
type Context = { params: Promise<{ code: string }> };

const page = (
  status: number,
  title: string,
  message: string,
  extra: Record<string, string> = {},
) =>
  new Response(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#1f1d1a"><h1 style="font-size:1.4rem">${title}</h1><p>${message}</p></body></html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        ...extra,
      },
    },
  );

// /go/<kode>: counts the click, then sends the visitor to the Shopee short link.
// Logging runs after the response and never blocks or breaks the redirect.
export async function GET(request: Request, context: Context) {
  const { code } = await context.params;
  const ip = clientIp(request);
  const limit = rateLimit(`go:${hashIp(ip) ?? "unknown"}`, 120, 60_000);
  if (!limit.ok)
    return page(429, "Terlalu banyak klik", "Coba lagi sebentar lagi ya.", {
      "Retry-After": String(limit.retryAfter),
    });
  if (!/^[a-z0-9]{4,16}$/.test(code))
    return page(
      404,
      "Link tidak ditemukan",
      "Link ini tidak ada atau sudah tidak aktif.",
    );
  let link;
  try {
    link = await getLinkByCode(code);
  } catch (error) {
    console.error(
      "Redirect lookup failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return page(
      503,
      "Sedang gangguan",
      "Coba buka link ini lagi beberapa saat lagi.",
    );
  }
  if (!link || !link.isActive)
    return page(
      404,
      "Link tidak ditemukan",
      "Link ini tidak ada atau sudah tidak aktif.",
    );
  const url = new URL(request.url);
  const meta = {
    source: url.searchParams.get("src"),
    contentId: url.searchParams.get("c"),
    referer: request.headers.get("referer"),
    userAgent: request.headers.get("user-agent"),
    ip,
  };
  after(async () => {
    try {
      await recordClick(link, meta);
    } catch (error) {
      console.error(
        "Click logging failed:",
        error instanceof Error ? error.name : "UnknownError",
      );
    }
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: link.shortUrl,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
