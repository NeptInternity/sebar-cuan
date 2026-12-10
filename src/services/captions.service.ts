import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { affiliateLinks, savedProducts } from "@/db/schema";
import { goDisplayUrl } from "@/lib/config";
import { notFound } from "@/lib/errors";
import { aiAvailable, generateCaptionsWithAi } from "@/lib/integrations/ai";
import {
  captionIssues,
  templateCaptions,
  type CaptionSet,
  type TemplateInput,
} from "@/lib/sebar/captions";
import { CAPTION_LIMITS, DISCLOSURE, PLATFORMS } from "@/lib/sebar/constants";
import { formatCount, formatRupiah } from "@/lib/sebar/format";
import type { GenerateCaptionsInput } from "@/validators/captions";
import { getProduct } from "./catalog.service";
import { getSettings } from "./profile.service";

// Captions per platform: AI when enabled and configured, templates otherwise.
// The disclosure is never part of the editable text; it is appended on publish.
export async function generateCaptions(
  userId: string,
  input: GenerateCaptionsInput,
) {
  const product = await getProduct(userId, input.productId);
  if (!product) throw notFound("Produk tidak ditemukan di katalog kamu.");
  const settings = await getSettings(userId);
  let goDisplay: string | null = null;
  if (input.affiliateLinkId) {
    const [link] = await db
      .select({ code: affiliateLinks.redirectCode })
      .from(affiliateLinks)
      .where(
        and(
          eq(affiliateLinks.id, input.affiliateLinkId),
          eq(affiliateLinks.userId, userId),
        ),
      )
      .limit(1);
    if (!link) throw notFound("Link affiliate tidak ditemukan.");
    goDisplay = goDisplayUrl(link.code);
  }
  const [saved] = await db
    .select({ bioNumber: savedProducts.bioNumber })
    .from(savedProducts)
    .where(
      and(
        eq(savedProducts.userId, userId),
        eq(savedProducts.productId, product.id),
      ),
    )
    .limit(1);

  const template: TemplateInput = {
    productName: product.name,
    price: formatRupiah(product.price),
    points: input.points ?? [
      `Rating ${product.rating.toString().replace(".", ",")}`,
      `Terjual ${formatCount(product.salesCount)}`,
    ],
    bioNumber: saved?.bioNumber ?? null,
    goDisplay,
    tone: input.tone ?? settings.caption.captionTone,
    hashtags: settings.caption.defaultHashtags,
    ctaPattern: settings.caption.instagramCtaPattern,
  };

  let captions: CaptionSet;
  let source: "ai" | "template" = "template";
  let warning: string | null = null;
  if (settings.caption.aiCaptionEnabled && aiAvailable()) {
    try {
      captions = await generateCaptionsWithAi(template);
      source = "ai";
    } catch {
      captions = templateCaptions(template);
      warning = "AI caption sedang tidak tersedia. Memakai template.";
    }
  } else {
    captions = templateCaptions(template);
  }
  return {
    captions,
    source,
    warning,
    disclosure: DISCLOSURE,
    limits: CAPTION_LIMITS,
    issues: captionIssues(captions, [...PLATFORMS], goDisplay),
  };
}
