// Shared display helpers for the Sebar Cuan pages.
import {
  PLATFORM_LABEL,
  TARGET_STATUS_LABEL,
  TARGET_TYPE_LABEL,
} from "@/lib/sebar/labels";

export const PLAT = {
  instagram: { p: "ig", icon: "mdi:instagram" },
  facebook: { p: "fb", icon: "mdi:facebook" },
  threads: { p: "th", icon: "simple-icons:threads" },
};
export const TONE = {
  published: "ok",
  pending: "wait",
  draft: "wait",
  processing: "run",
  failed: "bad",
  cancelled: "wait",
};
export const platformLine = (target) =>
  `${PLATFORM_LABEL[target.platform]} · ${TARGET_TYPE_LABEL[target.targetType] ?? target.targetType}`;
export const statusLabel = (status) => TARGET_STATUS_LABEL[status] ?? status;
export const dateTime = (value, timeZone) =>
  value
    ? new Date(value).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone,
      })
    : "—";
export const shortId = (id) => id.slice(0, 8).toUpperCase();
