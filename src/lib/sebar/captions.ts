import { CAPTION_LIMITS, DISCLOSURE, type Platform } from "./constants";

// Pure caption rules shared by the API, the worker, and the browser preview.

export type CaptionSet = Record<Platform, string>;
export type CaptionTone = "santai_kak" | "santai_kamu" | "formal";

export function stripDisclosure(text: string) {
  return text
    .split(DISCLOSURE)
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// The disclosure is appended on every publish and cannot be removed by editing.
export function composeCaption(body: string) {
  const clean = stripDisclosure(body);
  return clean ? `${clean}\n\n${DISCLOSURE}` : DISCLOSURE;
}

export type CaptionIssue = { platform: Platform; message: string };

export function captionIssues(
  captions: CaptionSet,
  platforms: Platform[],
  goDisplay: string | null,
): CaptionIssue[] {
  const issues: CaptionIssue[] = [];
  for (const platform of platforms) {
    const composed = composeCaption(captions[platform] ?? "");
    if (!stripDisclosure(captions[platform] ?? ""))
      issues.push({ platform, message: "Caption masih kosong." });
    if (composed.length > CAPTION_LIMITS[platform])
      issues.push({
        platform,
        message: `Maksimal ${CAPTION_LIMITS[platform]} karakter termasuk disclosure (sekarang ${composed.length}).`,
      });
    if (
      (platform === "facebook" || platform === "threads") &&
      goDisplay &&
      !composed.includes(goDisplay)
    )
      issues.push({
        platform,
        message: `Tambahkan link ${goDisplay} ke caption ini.`,
      });
    if ((platform === "facebook" || platform === "threads") && !goDisplay)
      issues.push({
        platform,
        message: "Pilih link affiliate untuk konten ini.",
      });
  }
  return issues;
}

export type TemplateInput = {
  productName: string;
  price: string;
  points: string[];
  bioNumber: number | null;
  goDisplay: string | null;
  tone: CaptionTone;
  hashtags: string;
  ctaPattern: string;
};

const VOICE: Record<CaptionTone, { me: string; you: string; hook: string }> = {
  santai_kak: { me: "aku", you: "kak", hook: "Andalan aku belakangan ini" },
  santai_kamu: {
    me: "aku",
    you: "kamu",
    hook: "Barang yang beneran aku pakai",
  },
  formal: { me: "saya", you: "Anda", hook: "Produk yang saya rekomendasikan" },
};

function fit(text: string, max: number) {
  return text.length <= max
    ? text
    : `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

// Fallback captions used when AI is off or unavailable (PRD fitur 8).
export function templateCaptions(input: TemplateInput): CaptionSet {
  const voice = VOICE[input.tone] ?? VOICE.santai_kak;
  const points = input.points.map((point) => point.trim()).filter(Boolean);
  const cta = input.ctaPattern
    .replace(/\{bio\}/g, input.bioNumber ? String(input.bioNumber) : "")
    .trim();
  const tags = input.hashtags.trim();
  const instagram = [
    `${voice.hook}: ${input.productName} 🛒`,
    points.map((point) => `✔ ${point}`).join("\n"),
    `Harga sekarang ${input.price}.`,
    cta,
    tags,
  ]
    .filter(Boolean)
    .join("\n\n");
  const facebook = [
    `${input.productName} jadi andalan ${voice.me} belakangan ini.${points.length ? ` ${points.join(", ")}.` : ""}`,
    `Harga sekarang ${input.price}.`,
    input.goDisplay ? `Link produk: ${input.goDisplay}` : "",
    tags,
  ]
    .filter(Boolean)
    .join("\n\n");
  const room =
    CAPTION_LIMITS.threads -
    DISCLOSURE.length -
    2 -
    (input.goDisplay ? input.goDisplay.length + 1 : 0);
  const threadsBody = fit(
    `${input.productName}${points.length ? ` — ${points.join(", ")}` : ""}. Harga ${input.price}.`,
    room,
  );
  const threads = input.goDisplay
    ? `${threadsBody}\n${input.goDisplay}`
    : threadsBody;
  return { instagram, facebook, threads };
}
