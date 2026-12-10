import { webhookSecrets } from "@/lib/config";
import { handleMetaDeletion } from "@/services/privacy.service";

export const runtime = "nodejs";

// Meta "Data Deletion Request URL": receives a signed_request form field.
export async function POST(request: Request) {
  let signed: string | null = null;
  try {
    const form = await request.formData();
    signed =
      typeof form.get("signed_request") === "string"
        ? (form.get("signed_request") as string)
        : null;
  } catch {
    signed = null;
  }
  const result = signed
    ? await handleMetaDeletion(signed, webhookSecrets())
    : null;
  if (!result)
    return Response.json(
      {
        error: {
          code: "INVALID_SIGNED_REQUEST",
          message: "signed_request tidak valid.",
        },
      },
      { status: 400 },
    );
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
