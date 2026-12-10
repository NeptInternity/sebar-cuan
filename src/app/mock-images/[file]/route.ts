import { mockCatalog } from "@/lib/integrations/mock-catalog";

export const runtime = "nodejs";
type Context = { params: Promise<{ file: string }> };

const PALETTE = [
  ["#F6E7D8", "#E0773A"],
  ["#E5EEE4", "#3F7D5A"],
  ["#E8E6F4", "#5A55A6"],
  ["#F7E3E6", "#B5485F"],
  ["#E3EEF4", "#2F6F8F"],
  ["#F4EFD9", "#9A7B16"],
];
const escape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );

function wrap(text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > width) {
      lines.push(line.trim());
      line = word;
    } else line += ` ${word}`;
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, 4);
}

// Placeholder product photos for INTEGRATIONS_MODE=mock.
export async function GET(_request: Request, context: Context) {
  const match = /^(\d{1,2})-([1-6])\.svg$/.exec((await context.params).file);
  const product = match ? mockCatalog()[Number(match[1]) - 1] : undefined;
  if (!match || !product) return new Response("Not found", { status: 404 });
  const variant = Number(match[2]);
  const [background, accent] =
    PALETTE[(Number(match[1]) + variant) % PALETTE.length];
  const lines = wrap(product.name, 22)
    .map(
      (line, index) =>
        `<text x="80" y="${640 + index * 72}" font-size="58" font-weight="700" fill="#1F1D1A">${escape(line)}</text>`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
<rect width="1080" height="1080" fill="${background}"/>
<circle cx="${760 - variant * 40}" cy="${300 + variant * 20}" r="${220 + variant * 12}" fill="${accent}" opacity="0.85"/>
<rect x="80" y="120" width="${260 + variant * 30}" height="64" rx="32" fill="#FFFFFF" opacity="0.9"/>
<text x="112" y="164" font-size="34" font-weight="600" fill="${accent}">${escape(product.category)}</text>
${lines}
<text x="80" y="980" font-size="34" fill="#4A4640">Foto contoh ${variant}/6 · mode uji</text>
</svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
