import type { Platform } from "./constants";

// What each publishing format needs before it can go out.
// video: a ready video; image: one product image; images: two or more;
// any: a video or an image; none: text only.
export type MediaNeed = "video" | "image" | "images" | "any" | "none";

export function mediaNeed(platform: Platform, targetType: string): MediaNeed {
  switch (`${platform}:${targetType}`) {
    case "instagram:reels":
    case "facebook:reel":
    case "facebook:video":
    case "threads:video":
      return "video";
    case "instagram:story":
      return "any";
    case "instagram:feed":
    case "facebook:photo":
    case "threads:image":
      return "image";
    case "instagram:carousel":
    case "threads:carousel":
      return "images";
    default:
      return "none";
  }
}

export type ContentStatus =
  | "draft"
  | "scheduled"
  | "publishing"
  | "published"
  | "partial"
  | "failed"
  | "cancelled";

// Content status follows its targets: one failed target next to a published
// one makes the whole post "partial" (PRD: status parsial).
export function contentStatusFor(
  targets: { status: string; scheduledAt: Date }[],
  now = new Date(),
): ContentStatus {
  const active = targets.filter((target) => target.status !== "cancelled");
  if (!active.length) return "cancelled";
  if (active.every((target) => target.status === "draft")) return "draft";
  if (active.every((target) => target.status === "published"))
    return "published";
  const waiting = active.filter(
    (target) => target.status === "pending" || target.status === "processing",
  );
  if (waiting.length) {
    const started =
      active.some((target) =>
        ["processing", "published", "failed"].includes(target.status),
      ) ||
      waiting.some(
        (target) => target.scheduledAt.getTime() <= now.getTime() + 60_000,
      );
    return started ? "publishing" : "scheduled";
  }
  return active.some((target) => target.status === "published")
    ? "partial"
    : "failed";
}
