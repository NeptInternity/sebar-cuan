import { metaConfig, webhookSecrets } from "@/lib/config";
import { safeEqual } from "@/lib/crypto";
import {
  parseMetaWebhook,
  verifyMetaSignature,
} from "@/lib/integrations/meta-webhook";
import { ingestComment } from "@/services/engagement.service";

export const runtime = "nodejs";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Subscription check from the Meta App Dashboard.
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const { webhookVerifyToken } = metaConfig();
  if (
    params.get("hub.mode") === "subscribe" &&
    webhookVerifyToken &&
    safeEqual(params.get("hub.verify_token") ?? "", webhookVerifyToken)
  )
    return new Response(params.get("hub.challenge") ?? "", {
      headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
    });
  return new Response("Forbidden", { status: 403 });
}

// Comment notifications. Only requests signed with one of our app secrets
// are processed; duplicates are ignored by the engagement service.
export async function POST(request: Request) {
  const secrets = webhookSecrets();
  if (!secrets.length)
    return json(
      {
        error: {
          code: "WEBHOOK_NOT_CONFIGURED",
          message: "Webhook belum dikonfigurasi.",
        },
      },
      503,
    );
  if (Number(request.headers.get("content-length") ?? 0) > 1_000_000)
    return json({ error: { code: "TOO_LARGE" } }, 413);
  const raw = await request.text();
  if (
    !verifyMetaSignature(
      raw,
      request.headers.get("x-hub-signature-256"),
      secrets,
    )
  )
    return json(
      {
        error: { code: "INVALID_SIGNATURE", message: "Signature tidak valid." },
      },
      401,
    );
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: { code: "INVALID_JSON" } }, 400);
  }
  const events = parseMetaWebhook(body).slice(0, 100);
  const results = [];
  for (const event of events) {
    try {
      results.push(await ingestComment(event));
    } catch (error) {
      console.error(
        "Webhook event failed:",
        error instanceof Error ? error.name : "UnknownError",
      );
      results.push({ status: "error" });
    }
  }
  return json({ received: events.length, results });
}
