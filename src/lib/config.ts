import "server-only";
import { env } from "@/lib/env";

// Integration settings are read lazily so the web app, worker, and build only
// need the values for the features they actually use.

export type IntegrationsMode = "mock" | "live";

export function integrationsMode(): IntegrationsMode {
  return process.env.INTEGRATIONS_MODE === "live" ? "live" : "mock";
}

// The domain visitors see in /go links and /@username pages.
export function publicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || env.BETTER_AUTH_URL).replace(
    /\/+$/,
    "",
  );
}

export function goUrl(code: string) {
  return `${publicBaseUrl()}/go/${code}`;
}

// Short form for captions, e.g. sebarcuan.id/go/abc123.
export function goDisplayUrl(code: string) {
  return goUrl(code).replace(/^https?:\/\//, "");
}

export function bioUrl(username: string) {
  return `${publicBaseUrl()}/@${username}`;
}

export function requireConfig(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} belum diatur di environment.`);
  return value;
}

export function metaConfig() {
  return {
    graphVersion: process.env.META_GRAPH_VERSION || "v23.0",
    threadsVersion: process.env.THREADS_API_VERSION || "v1.0",
    webhookVerifyToken: process.env.META_WEBHOOK_VERIFY_TOKEN || "",
  };
}

export function appCredentials(platform: "instagram" | "facebook" | "threads") {
  const prefix = {
    instagram: "INSTAGRAM",
    facebook: "META",
    threads: "THREADS",
  }[platform];
  return {
    clientId: requireConfig(`${prefix}_APP_ID`),
    clientSecret: requireConfig(`${prefix}_APP_SECRET`),
  };
}

// Webhook signatures are made with the app secret of the app that sent them.
export function webhookSecrets() {
  return ["META_APP_SECRET", "INSTAGRAM_APP_SECRET", "THREADS_APP_SECRET"]
    .map((name) => process.env[name])
    .filter((value): value is string => Boolean(value));
}

export function oauthRedirectUri(platform: string) {
  return `${env.BETTER_AUTH_URL.replace(/\/+$/, "")}/api/oauth/${platform}/callback`;
}

export function aiConfig() {
  const apiKey = process.env.AI_GATEWAY_API_KEY;
  const model = process.env.AI_CAPTION_MODEL;
  if (!apiKey || !model) return null;
  return {
    apiKey,
    model,
    baseUrl: (
      process.env.AI_GATEWAY_BASE_URL || "https://ai-gateway.vercel.sh/v1"
    ).replace(/\/+$/, ""),
  };
}
