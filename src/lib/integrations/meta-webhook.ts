import "server-only";
import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/crypto";
import type { Platform } from "@/lib/sebar/constants";
import type { CommentEvent } from "@/services/engagement.service";

// X-Hub-Signature-256 is an HMAC of the raw body with the app secret.
export function verifyMetaSignature(
  rawBody: string,
  header: string | null,
  secrets: string[],
) {
  if (!header?.startsWith("sha256=")) return false;
  return secrets.some((secret) =>
    safeEqual(
      `sha256=${createHmac("sha256", secret).update(rawBody).digest("hex")}`,
      header,
    ),
  );
}

type Json = Record<string, unknown>;
const obj = (value: unknown): Json =>
  value && typeof value === "object" ? (value as Json) : {};
const str = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value) : null;

// Comment notifications from Instagram (comments), Facebook Pages (feed) and
// Threads (replies). Other fields are ignored.
export function parseMetaWebhook(body: unknown): CommentEvent[] {
  const root = obj(body);
  const events: CommentEvent[] = [];
  const push = (
    platform: Platform,
    accountId: string | null,
    ids: {
      comment: unknown;
      post: unknown;
      text: unknown;
      authorId: unknown;
      authorName: unknown;
    },
  ) => {
    const commentId = str(ids.comment);
    const text = str(ids.text);
    if (!accountId || !commentId || !text) return;
    events.push({
      platform,
      accountId,
      commentId,
      postId: str(ids.post),
      text,
      authorId: str(ids.authorId),
      authorName: str(ids.authorName),
    });
  };

  for (const entry of Array.isArray(root.entry) ? root.entry : []) {
    const item = obj(entry);
    const accountId = str(item.id);
    for (const change of Array.isArray(item.changes) ? item.changes : []) {
      const { field, value } = obj(change) as {
        field?: string;
        value?: unknown;
      };
      const data = obj(value);
      if (root.object === "instagram" && field === "comments")
        push("instagram", accountId, {
          comment: data.id,
          post: obj(data.media).id,
          text: data.text,
          authorId: obj(data.from).id,
          authorName: obj(data.from).username,
        });
      if (
        root.object === "page" &&
        field === "feed" &&
        data.item === "comment" &&
        data.verb === "add"
      )
        push("facebook", accountId, {
          comment: data.comment_id,
          post: data.post_id,
          text: data.message,
          authorId: obj(data.from).id,
          authorName: obj(data.from).name,
        });
      if (root.object === "threads" && field === "replies")
        push("threads", accountId ?? str(obj(data.root_post).owner_id), {
          comment: data.id,
          post: obj(data.root_post).id ?? obj(data.replied_to).id,
          text: data.text,
          authorId: null,
          authorName: data.username,
        });
    }
  }
  // Threads also delivers { target_id, values: [{ field, value }] }.
  for (const entry of Array.isArray(root.values) ? root.values : []) {
    const { field, value } = obj(entry) as { field?: string; value?: unknown };
    const data = obj(value);
    if (field !== "replies") continue;
    push("threads", str(obj(data.root_post).owner_id) ?? str(root.target_id), {
      comment: data.id,
      post: obj(data.root_post).id ?? obj(data.replied_to).id,
      text: data.text,
      authorId: null,
      authorName: data.username,
    });
  }
  return events;
}
