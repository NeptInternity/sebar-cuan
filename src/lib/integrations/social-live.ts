import "server-only";
import { appCredentials, metaConfig, oauthRedirectUri } from "@/lib/config";
import { PLATFORM_SCOPES, type Platform } from "@/lib/sebar/constants";
import { IntegrationError, form, requestJson, withQuery } from "./http";
import type {
  AccountAuth,
  PublishRequest,
  PublishStep,
  SocialAdapter,
} from "./social";

// Official endpoints only: Instagram API with Instagram Login, Facebook Graph
// API for Pages, and the Threads API. Tokens travel as form/query parameters
// and are never written to publish logs.

type Json = Record<string, unknown>;
const igBase = () => `https://graph.instagram.com/${metaConfig().graphVersion}`;
const fbBase = () => `https://graph.facebook.com/${metaConfig().graphVersion}`;
const thBase = () => `https://graph.threads.net/${metaConfig().threadsVersion}`;

const post = (
  url: string,
  values: Record<string, string | number | boolean | undefined | null>,
) => requestJson<Json>(url, { method: "POST", body: form(values) });
const get = (
  url: string,
  values: Record<string, string | number | undefined>,
) => requestJson<Json>(withQuery(url, values), { method: "GET" });
const expiry = (seconds: unknown) =>
  typeof seconds === "number" && seconds > 0
    ? new Date(Date.now() + seconds * 1000)
    : null;

function permalinkOf(base: string, id: string, token: string) {
  return get(`${base}/${id}`, { fields: "permalink", access_token: token })
    .then((body) =>
      typeof body.permalink === "string" ? body.permalink : null,
    )
    .catch(() => null);
}

// Instagram and Threads share the container → status → publish flow.
async function containerFlow(options: {
  base: string;
  account: AccountAuth;
  request: PublishRequest;
  create: () => Promise<string>;
  statusField: "status_code" | "status";
  publishPath: string;
  summary: Json;
}): Promise<PublishStep> {
  const { base, account, request, summary } = options;
  const containerId = request.containerId ?? (await options.create());
  const status = await get(`${base}/${containerId}`, {
    fields:
      options.statusField === "status"
        ? "status,error_message"
        : "status_code,status",
    access_token: account.accessToken,
  });
  const state = String(status[options.statusField] ?? "");
  if (state === "IN_PROGRESS" || state === "")
    return {
      state: "processing",
      containerId,
      request: { ...summary, creation_id: containerId },
      response: {
        id: containerId,
        [options.statusField]: state || "IN_PROGRESS",
      },
    };
  if (state === "ERROR" || state === "EXPIRED")
    throw new IntegrationError(
      String(
        status.error_message ??
          status.status ??
          "Container media gagal diproses.",
      ),
      {
        code: state,
        retryable: state === "EXPIRED",
        summary: { id: containerId, [options.statusField]: state },
      },
    );
  const published = await post(
    `${base}/${account.externalAccountId}/${options.publishPath}`,
    {
      creation_id: containerId,
      access_token: account.accessToken,
    },
  );
  const externalPostId = String(published.id);
  return {
    state: "published",
    externalPostId,
    permalink: await permalinkOf(base, externalPostId, account.accessToken),
    request: {
      endpoint: `POST /{user-id}/${options.publishPath}`,
      creation_id: containerId,
      idempotency_key: request.idempotencyKey,
    },
    response: { id: externalPostId },
  };
}

async function publishInstagram(
  account: AccountAuth,
  request: PublishRequest,
): Promise<PublishStep> {
  const base = igBase();
  const endpoint = `${base}/${account.externalAccountId}/media`;
  const token = account.accessToken;
  const video = request.mediaKind === "video";
  const create = async () => {
    if (request.targetType === "carousel") {
      const children: string[] = [];
      for (const url of request.imageUrls.slice(0, 10))
        children.push(
          String(
            (
              await post(endpoint, {
                image_url: url,
                is_carousel_item: true,
                access_token: token,
              })
            ).id,
          ),
        );
      return String(
        (
          await post(endpoint, {
            media_type: "CAROUSEL",
            children: children.join(","),
            caption: request.caption,
            access_token: token,
          })
        ).id,
      );
    }
    if (!request.mediaUrl)
      throw new IntegrationError("Instagram butuh video atau gambar.", {
        retryable: false,
      });
    const params =
      request.targetType === "story"
        ? {
            media_type: "STORIES",
            [video ? "video_url" : "image_url"]: request.mediaUrl,
          }
        : video
          ? {
              media_type: "REELS",
              video_url: request.mediaUrl,
              caption: request.caption,
              share_to_feed: true,
            }
          : { image_url: request.mediaUrl, caption: request.caption };
    return String(
      (await post(endpoint, { ...params, access_token: token })).id,
    );
  };
  return containerFlow({
    base,
    account,
    request,
    create,
    statusField: "status_code",
    publishPath: "media_publish",
    summary: {
      endpoint: "POST /{ig-user-id}/media",
      media_type: request.targetType,
      idempotency_key: request.idempotencyKey,
    },
  });
}

async function publishThreads(
  account: AccountAuth,
  request: PublishRequest,
): Promise<PublishStep> {
  const base = thBase();
  const endpoint = `${base}/${account.externalAccountId}/threads`;
  const token = account.accessToken;
  const create = async () => {
    if (request.targetType === "carousel") {
      const children: string[] = [];
      for (const url of request.imageUrls.slice(0, 20))
        children.push(
          String(
            (
              await post(endpoint, {
                media_type: "IMAGE",
                image_url: url,
                is_carousel_item: true,
                access_token: token,
              })
            ).id,
          ),
        );
      return String(
        (
          await post(endpoint, {
            media_type: "CAROUSEL",
            children: children.join(","),
            text: request.caption,
            access_token: token,
          })
        ).id,
      );
    }
    const params =
      request.targetType === "video" && request.mediaUrl
        ? { media_type: "VIDEO", video_url: request.mediaUrl }
        : request.targetType === "image" && request.mediaUrl
          ? { media_type: "IMAGE", image_url: request.mediaUrl }
          : { media_type: "TEXT" };
    return String(
      (
        await post(endpoint, {
          ...params,
          text: request.caption,
          access_token: token,
        })
      ).id,
    );
  };
  return containerFlow({
    base,
    account,
    request,
    create,
    statusField: "status",
    publishPath: "threads_publish",
    summary: {
      endpoint: "POST /{threads-user-id}/threads",
      media_type: request.targetType,
      idempotency_key: request.idempotencyKey,
    },
  });
}

async function publishFacebook(
  account: AccountAuth,
  request: PublishRequest,
): Promise<PublishStep> {
  const base = `${fbBase()}/${account.externalAccountId}`;
  const token = account.accessToken;
  let path: string;
  let params: Record<string, string>;
  if (
    (request.targetType === "reel" || request.targetType === "video") &&
    request.mediaUrl
  ) {
    path = "videos";
    params = { file_url: request.mediaUrl, description: request.caption };
  } else if (request.targetType === "photo" && request.mediaUrl) {
    path = "photos";
    params = { url: request.mediaUrl, caption: request.caption };
  } else {
    path = "feed";
    params = {
      message: request.caption,
      ...(request.linkUrl ? { link: request.linkUrl } : {}),
    };
  }
  const result = await post(`${base}/${path}`, {
    ...params,
    access_token: token,
  });
  const externalPostId = String(result.post_id ?? result.id);
  return {
    state: "published",
    externalPostId,
    permalink: await permalinkOf(fbBase(), externalPostId, token).catch(
      () => null,
    ),
    request: {
      endpoint: `POST /{page-id}/${path}`,
      idempotency_key: request.idempotencyKey,
    },
    response: { id: externalPostId },
  };
}

function authorizeUrl(platform: Platform, state: string) {
  const { clientId } = appCredentials(platform);
  const redirect = oauthRedirectUri(platform);
  const scope = PLATFORM_SCOPES[platform].join(",");
  const target = {
    instagram: "https://www.instagram.com/oauth/authorize",
    facebook: `https://www.facebook.com/${metaConfig().graphVersion}/dialog/oauth`,
    threads: "https://threads.net/oauth/authorize",
  }[platform];
  return withQuery(target, {
    client_id: clientId,
    redirect_uri: redirect,
    response_type: "code",
    scope,
    state,
  });
}

async function exchangeCode(platform: Platform, code: string) {
  const { clientId, clientSecret } = appCredentials(platform);
  const redirect = oauthRedirectUri(platform);
  if (platform === "instagram") {
    const short = await post("https://api.instagram.com/oauth/access_token", {
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      redirect_uri: redirect,
      code,
    });
    const long = await get("https://graph.instagram.com/access_token", {
      grant_type: "ig_exchange_token",
      client_secret: clientSecret,
      access_token: String(short.access_token),
    });
    const token = String(long.access_token);
    const me = await get(`${igBase()}/me`, {
      fields: "user_id,username,name,account_type",
      access_token: token,
    });
    return {
      platform,
      externalAccountId: String(me.user_id ?? short.user_id),
      username: `@${me.username}`,
      displayName: (me.name as string) ?? null,
      accountType: (me.account_type as string) ?? null,
      accessToken: token,
      refreshToken: null,
      expiresAt: expiry(long.expires_in),
      scopes: Array.isArray(short.permissions)
        ? (short.permissions as string[])
        : PLATFORM_SCOPES.instagram,
    };
  }
  if (platform === "threads") {
    const short = await post("https://graph.threads.net/oauth/access_token", {
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      redirect_uri: redirect,
      code,
    });
    const long = await get("https://graph.threads.net/access_token", {
      grant_type: "th_exchange_token",
      client_secret: clientSecret,
      access_token: String(short.access_token),
    });
    const token = String(long.access_token);
    const me = await get(`${thBase()}/me`, {
      fields: "id,username,name",
      access_token: token,
    });
    return {
      platform,
      externalAccountId: String(me.id ?? short.user_id),
      username: `@${me.username}`,
      displayName: (me.name as string) ?? null,
      accountType: "Profil Threads",
      accessToken: token,
      refreshToken: null,
      expiresAt: expiry(long.expires_in),
      scopes: PLATFORM_SCOPES.threads,
    };
  }
  // Facebook Page: user token → long-lived user token → non-expiring Page token.
  const short = await get(`${fbBase()}/oauth/access_token`, {
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirect,
    code,
  });
  const long = await get(`${fbBase()}/oauth/access_token`, {
    grant_type: "fb_exchange_token",
    client_id: clientId,
    client_secret: clientSecret,
    fb_exchange_token: String(short.access_token),
  });
  const pages = await get(`${fbBase()}/me/accounts`, {
    fields: "id,name,access_token,tasks",
    access_token: String(long.access_token),
  });
  const page = ((pages.data as Json[]) ?? []).find(
    (item) =>
      Array.isArray(item.tasks) &&
      (item.tasks as string[]).includes("CREATE_CONTENT"),
  );
  if (!page)
    throw new IntegrationError(
      "Tidak ada Facebook Page yang bisa kamu kelola. Profil pribadi dan grup tidak didukung.",
      { retryable: false },
    );
  return {
    platform,
    externalAccountId: String(page.id),
    username: String(page.name),
    displayName: String(page.name),
    accountType: "Facebook Page",
    accessToken: String(page.access_token),
    refreshToken: null,
    expiresAt: null,
    scopes: PLATFORM_SCOPES.facebook,
  };
}

export const liveSocialAdapter: SocialAdapter = {
  mode: "live",
  authorizeUrl,
  exchangeCode,
  async refresh(account) {
    if (account.platform === "facebook")
      return { accessToken: account.accessToken, expiresAt: null };
    const url =
      account.platform === "instagram"
        ? withQuery("https://graph.instagram.com/refresh_access_token", {
            grant_type: "ig_refresh_token",
            access_token: account.accessToken,
          })
        : withQuery("https://graph.threads.net/refresh_access_token", {
            grant_type: "th_refresh_token",
            access_token: account.accessToken,
          });
    const body = await requestJson<Json>(url);
    return {
      accessToken: String(body.access_token),
      expiresAt: expiry(body.expires_in),
    };
  },
  publish(account, request) {
    if (account.platform === "instagram")
      return publishInstagram(account, request);
    if (account.platform === "threads") return publishThreads(account, request);
    return publishFacebook(account, request);
  },
  async quota(account) {
    if (account.platform === "facebook") return null;
    const base = account.platform === "instagram" ? igBase() : thBase();
    const path =
      account.platform === "instagram"
        ? "content_publishing_limit"
        : "threads_publishing_limit";
    const body = await get(`${base}/${account.externalAccountId}/${path}`, {
      fields: "quota_usage,config",
      access_token: account.accessToken,
    });
    const row = ((body.data as Json[]) ?? [])[0] ?? {};
    const config = (row.config as Json) ?? {};
    return {
      used: Number(row.quota_usage) || 0,
      limit:
        Number(config.quota_total) ||
        (account.platform === "instagram" ? 25 : 250),
    };
  },
  async replyToComment(account, commentId, message) {
    const token = account.accessToken;
    if (account.platform === "instagram")
      return {
        id: String(
          (
            await post(`${igBase()}/${commentId}/replies`, {
              message,
              access_token: token,
            })
          ).id,
        ),
      };
    if (account.platform === "facebook")
      return {
        id: String(
          (
            await post(`${fbBase()}/${commentId}/comments`, {
              message,
              access_token: token,
            })
          ).id,
        ),
      };
    const container = await post(
      `${thBase()}/${account.externalAccountId}/threads`,
      {
        media_type: "TEXT",
        text: message,
        reply_to_id: commentId,
        access_token: token,
      },
    );
    const published = await post(
      `${thBase()}/${account.externalAccountId}/threads_publish`,
      { creation_id: String(container.id), access_token: token },
    );
    return { id: String(published.id) };
  },
  async privateReply(account, commentId, message) {
    const base = account.platform === "instagram" ? igBase() : fbBase();
    if (account.platform === "threads")
      throw new IntegrationError("Threads tidak mendukung private reply.", {
        retryable: false,
      });
    const body = await requestJson<Json>(
      `${base}/${account.externalAccountId}/messages`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: { comment_id: commentId },
          message: { text: message },
          access_token: account.accessToken,
        }),
      },
    );
    return { id: String(body.message_id ?? body.id ?? "") };
  },
  async searchThreads(account, keyword) {
    const body = await get(`${thBase()}/keyword_search`, {
      q: keyword,
      search_type: "TOP",
      fields: "id,text,username,permalink,timestamp",
      access_token: account.accessToken,
    });
    return ((body.data as Json[]) ?? []).map((item) => ({
      id: String(item.id),
      text: String(item.text ?? ""),
      username: `@${item.username ?? "pengguna"}`,
      permalink: (item.permalink as string) ?? null,
    }));
  },
  async insights(account, externalPostId) {
    const read = (body: Json, name: string) => {
      const metric = ((body.data as Json[]) ?? []).find(
        (item) => item.name === name,
      );
      const total = (metric?.total_value as Json | undefined)?.value;
      const values = (metric?.values as Json[] | undefined)?.[0]?.value;
      return Number(total ?? values) || 0;
    };
    if (account.platform === "instagram") {
      const body = await get(`${igBase()}/${externalPostId}/insights`, {
        metric: "views,reach",
        access_token: account.accessToken,
      });
      return { views: read(body, "views"), reach: read(body, "reach") };
    }
    if (account.platform === "threads") {
      const body = await get(`${thBase()}/${externalPostId}/insights`, {
        metric: "views",
        access_token: account.accessToken,
      });
      const views = read(body, "views");
      return { views, reach: views };
    }
    const body = await get(`${fbBase()}/${externalPostId}/insights`, {
      metric: "post_impressions,post_impressions_unique",
      access_token: account.accessToken,
    });
    return {
      views: read(body, "post_impressions"),
      reach: read(body, "post_impressions_unique"),
    };
  },
};
