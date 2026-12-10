import "server-only";
import { aiConfig } from "@/lib/config";
import type { CaptionSet, TemplateInput } from "@/lib/sebar/captions";
import { IntegrationError, requestJson } from "./http";

// Optional AI captions through an OpenAI-compatible gateway endpoint
// (AI_GATEWAY_API_KEY + AI_CAPTION_MODEL). Callers fall back to templates.
export function aiAvailable() {
  return aiConfig() !== null;
}

export async function generateCaptionsWithAi(
  input: TemplateInput,
): Promise<CaptionSet> {
  const config = aiConfig();
  if (!config)
    throw new IntegrationError("AI caption belum dikonfigurasi.", {
      code: "AI_DISABLED",
    });
  const tone = {
    santai_kak: "santai, sapaan 'kak'",
    santai_kamu: "santai, sapaan 'kamu'",
    formal: "formal, sapaan 'Anda'",
  }[input.tone];
  const body = await requestJson<{
    choices?: { message?: { content?: string } }[];
  }>(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    timeoutMs: 15_000,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.8,
      messages: [
        {
          role: "system",
          content:
            'Kamu menulis caption affiliate Shopee berbahasa Indonesia. Jujur, tanpa klaim berlebihan, tanpa menyebut merek Shopee sebagai sponsor. Jangan menulis disclosure affiliate; sistem menambahkannya. Balas hanya JSON {"instagram":"…","facebook":"…","threads":"…"}.',
        },
        {
          role: "user",
          content: JSON.stringify({
            produk: input.productName,
            harga: input.price,
            poin: input.points,
            gaya: tone,
            hashtag: input.hashtags,
            instagram: `akhiri dengan CTA: ${input.ctaPattern.replace(/\{bio\}/g, String(input.bioNumber ?? ""))}; jangan cantumkan link`,
            facebook: input.goDisplay
              ? `wajib memuat link ${input.goDisplay}`
              : "tanpa link",
            threads: `maksimal 380 karakter${input.goDisplay ? `, wajib memuat link ${input.goDisplay}` : ""}`,
          }),
        },
      ],
    }),
  });
  const text = body.choices?.[0]?.message?.content ?? "";
  const json = JSON.parse(
    text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1),
  ) as Partial<CaptionSet>;
  if (!json.instagram || !json.facebook || !json.threads)
    throw new IntegrationError("Jawaban AI tidak lengkap.", {
      code: "AI_BAD_RESPONSE",
    });
  return {
    instagram: json.instagram,
    facebook: json.facebook,
    threads: json.threads,
  };
}
