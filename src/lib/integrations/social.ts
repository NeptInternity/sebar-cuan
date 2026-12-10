import "server-only";
import { randomUUID } from "node:crypto";
import { integrationsMode } from "@/lib/config";
import { PLATFORM_SCOPES, type Platform } from "@/lib/sebar/constants";
import { IntegrationError } from "./http";
import { stableNumber } from "./mock-catalog";
import { liveSocialAdapter } from "./social-live";

export type ConnectedAccount = {
  platform: Platform;
  externalAccountId: string;
  username: string;
  displayName: string | null;
  accountType: string | null;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  scopes: string[];
};

export type AccountAuth = {
  platform: Platform;
  externalAccountId: string;
  username: string;
  accessToken: string;
};

export type PublishRequest = {
  targetType: string;
  caption: string;
  mediaUrl: string | null;
  mediaKind: "video" | "image" | null;
  imageUrls: string[];
  linkUrl: string | null;
  containerId: string | null;
  idempotencyKey: string;
  title: string;
};

type Summary = Record<string, unknown>;
export type PublishStep =
  | {
      state: "published";
      externalPostId: string;
      permalink: string | null;
      request: Summary;
      response: Summary;
    }
  | {
      state: "processing";
      containerId: string;
      request: Summary;
      response: Summary;
    };

export type ThreadsPost = {
  id: string;
  text: string;
  username: string;
  permalink: string | null;
};

export interface SocialAdapter {
  mode: "mock" | "live";
  authorizeUrl(platform: Platform, state: string): string | null;
  exchangeCode(platform: Platform, code: string): Promise<ConnectedAccount>;
  refresh(
    account: AccountAuth,
  ): Promise<{ accessToken: string; expiresAt: Date | null }>;
  publish(account: AccountAuth, request: PublishRequest): Promise<PublishStep>;
  quota(account: AccountAuth): Promise<{ used: number; limit: number } | null>;
  replyToComment(
    account: AccountAuth,
    commentId: string,
    message: string,
  ): Promise<{ id: string }>;
  privateReply(
    account: AccountAuth,
    commentId: string,
    message: string,
  ): Promise<{ id: string }>;
  searchThreads(account: AccountAuth, keyword: string): Promise<ThreadsPost[]>;
  insights(
    account: AccountAuth,
    externalPostId: string,
    targetType: string,
  ): Promise<{ views: number; reach: number }>;
}

const DAY = 86_400_000;
export const MOCK_FAIL_MARKER = "[uji-gagal]";

// Mock adapter: every call succeeds instantly except content whose title has
// "[uji-gagal]", which always fails so retries and partial status can be tested.
// Video containers report "processing" once before publishing, like the real APIs.
const mockAdapter: SocialAdapter = {
  mode: "mock",
  authorizeUrl: () => null,
  async exchangeCode(platform, code) {
    const handle = code.replace(/[^a-z0-9._]/gi, "").slice(0, 24) || "kreator";
    return {
      platform,
      externalAccountId: `mock-${platform}-${stableNumber(handle, 1_000_000)}`,
      username: platform === "facebook" ? `Halaman ${handle}` : `@${handle}`,
      displayName: handle,
      accountType: {
        instagram: "Akun Professional (Creator)",
        facebook: "Facebook Page",
        threads: "Profil Threads",
      }[platform],
      accessToken: `mock-token-${randomUUID()}`,
      refreshToken: null,
      expiresAt:
        platform === "facebook" ? null : new Date(Date.now() + 60 * DAY),
      scopes: PLATFORM_SCOPES[platform],
    };
  },
  async refresh() {
    return {
      accessToken: `mock-token-${randomUUID()}`,
      expiresAt: new Date(Date.now() + 60 * DAY),
    };
  },
  async publish(account, request) {
    const summary = {
      endpoint: `mock ${account.platform} ${request.targetType}`,
      idempotency_key: request.idempotencyKey,
      media: request.mediaKind ?? "text",
    };
    if (request.title.toLowerCase().includes(MOCK_FAIL_MARKER))
      throw new IntegrationError(
        "Simulasi gagal: konten ditandai [uji-gagal].",
        {
          status: 400,
          code: "MOCK_FAILURE",
          retryable: true,
          summary: { error: { code: "MOCK_FAILURE" } },
        },
      );
    if (request.mediaKind === "video" && !request.containerId) {
      const containerId = `mock-container-${stableNumber(request.idempotencyKey, 1e9)}`;
      return {
        state: "processing",
        containerId,
        request: summary,
        response: { id: containerId, status_code: "IN_PROGRESS" },
      };
    }
    const externalPostId = `mock-post-${stableNumber(request.idempotencyKey, 1e9)}`;
    return {
      state: "published",
      externalPostId,
      permalink: null,
      request: summary,
      response: { id: externalPostId, status_code: "FINISHED" },
    };
  },
  async quota() {
    return null;
  },
  async replyToComment(_account, commentId) {
    return { id: `mock-reply-${commentId}` };
  },
  async privateReply(_account, commentId) {
    return { id: `mock-dm-${commentId}` };
  },
  async searchThreads(_account, keyword) {
    const topic = keyword.trim() || "rekomendasi";
    return [
      {
        id: `mock-th-${stableNumber(topic, 1e6)}-1`,
        username: "@ibu.hemat",
        text: `Ada ${topic} yang awet dan gampang dirawat? Butuh buat berdua.`,
        permalink: null,
      },
      {
        id: `mock-th-${stableNumber(topic, 1e6)}-2`,
        username: "@kosankeren",
        text: `lagi cari ${topic} yang gak makan tempat, ada ide?`,
        permalink: null,
      },
      {
        id: `mock-th-${stableNumber(topic, 1e6)}-3`,
        username: "@dapur.mungil",
        text: `Kalian beli ${topic} di mana sih yang harganya masuk akal?`,
        permalink: null,
      },
    ];
  },
  async insights(_account, externalPostId) {
    const views = 800 + stableNumber(externalPostId, 20_000);
    return { views, reach: Math.round(views * 0.72) };
  },
};

export function socialAdapter(): SocialAdapter {
  return integrationsMode() === "live" ? liveSocialAdapter : mockAdapter;
}
