import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { expect, test, type APIRequestContext } from "@playwright/test";

const origin = "http://localhost:3101";
const headers = { Origin: origin };

async function signUp(client: APIRequestContext) {
  const data = {
    name: "Kreator Uji",
    email: `sebar-${randomUUID()}@example.com`,
    password: "Sebar-test-password-123!",
  };
  let response = await client.post("/api/auth/sign-up/email", {
    headers,
    data,
  });
  if (response.status() === 429) {
    await delay((Number(response.headers()["retry-after"] || 10) + 0.1) * 1000);
    response = await client.post("/api/auth/sign-up/email", { headers, data });
  }
  expect(response.status()).toBe(200);
}

async function api(
  client: APIRequestContext,
  method: string,
  url: string,
  data?: unknown,
) {
  const response = await client.fetch(url, { method, headers, data });
  const text = await response.text();
  return { status: response.status(), body: text ? JSON.parse(text) : null };
}

// Runs every due job once, like the background worker would.
function runWorker() {
  execFileSync(
    process.execPath,
    [
      "--conditions=react-server",
      "--import",
      "tsx",
      "src/worker/main.ts",
      "--once",
    ],
    {
      env: process.env,
      stdio: "pipe",
      timeout: 120_000,
    },
  );
}

// A creator with Shopee, Instagram and Threads connected (mock mode) and one saved product.
async function setUpCreator(client: APIRequestContext) {
  await signUp(client);
  expect(
    (
      await api(client, "PUT", "/api/shopee/credentials", {
        appId: "123456",
        secret: "secret-abc-123",
      })
    ).status,
  ).toBe(200);
  for (const platform of ["instagram", "threads"])
    expect(
      (await api(client, "POST", `/api/social-accounts/${platform}/connect`))
        .status,
    ).toBe(200);
  const search = await api(
    client,
    "GET",
    "/api/catalog/search?q=serum&limit=1",
  );
  expect(search.status).toBe(200);
  const productId = search.body.data[0].id as string;
  const link = await api(client, "POST", "/api/links", {
    productId,
    platform: "instagram",
  });
  expect(link.status).toBe(201);
  return {
    productId,
    link: link.body.data as { id: string; code: string; shortUrl: string },
  };
}

test("Sebar Cuan APIs require a session and the app origin", async ({
  request,
}) => {
  const id = randomUUID();
  for (const [method, url] of [
    ["GET", "/api/dashboard"],
    ["GET", "/api/catalog/search?q=serum"],
    ["POST", "/api/links"],
    ["POST", "/api/content"],
    ["GET", `/api/content/${id}`],
    ["POST", `/api/targets/${id}/retry`],
    ["GET", "/api/account/export"],
  ]) {
    const response = await request.fetch(url, {
      method,
      headers,
      data: method === "POST" ? {} : undefined,
    });
    expect(response.status(), `${method} ${url}`).toBe(401);
  }
  await signUp(request);
  const crossOrigin = await request.post("/api/links", {
    headers: { Origin: "https://untrusted.example" },
    data: { url: "https://shopee.co.id/x-i.1.2", platform: "direct" },
  });
  expect(crossOrigin.status()).toBe(403);
});

test("link redirect counts clicks and publishing retries until success or failure", async ({
  request,
}) => {
  test.setTimeout(180_000);
  const { productId, link } = await setUpCreator(request);

  const redirect = await request.get(`/go/${link.code}?src=instagram`, {
    maxRedirects: 0,
  });
  expect(redirect.status()).toBe(302);
  expect(redirect.headers().location).toBe(link.shortUrl);
  expect(
    (await request.get("/go/tidakada", { maxRedirects: 0 })).status(),
  ).toBe(404);
  // Clicks are logged after the redirect response is sent.
  await expect
    .poll(
      async () => (await api(request, "GET", "/api/links")).body.data[0].clicks,
    )
    .toBe(1);

  const captions = (
    await api(request, "POST", "/api/captions/generate", {
      productId,
      affiliateLinkId: link.id,
    })
  ).body.data;
  expect(captions.issues).toEqual([]);
  const post = (title: string) => ({
    clientRequestId: randomUUID(),
    title,
    productId,
    affiliateLinkId: link.id,
    captions: captions.captions,
    targets: [
      { platform: "instagram", targetType: "feed" },
      { platform: "threads", targetType: "text" },
    ],
    action: "publish",
  });

  const good = post("Serum andalan");
  const created = await api(request, "POST", "/api/content", good);
  expect(created.status).toBe(201);
  const replay = await api(request, "POST", "/api/content", good);
  expect(replay.status).toBe(200);
  expect(replay.body.data.id).toBe(created.body.data.id);
  const bad = await api(
    request,
    "POST",
    "/api/content",
    post("Serum [uji-gagal]"),
  );
  expect(bad.status).toBe(201);

  const statusOf = async (id: string) =>
    (await api(request, "GET", `/api/content/${id}`)).body.data;
  for (let round = 0; round < 10; round++) {
    runWorker();
    const [a, b] = [
      await statusOf(created.body.data.id),
      await statusOf(bad.body.data.id),
    ];
    if (a.status === "published" && b.status === "failed") break;
    await delay(500);
  }
  expect((await statusOf(created.body.data.id)).status).toBe("published");
  const failed = await statusOf(bad.body.data.id);
  expect(failed.status).toBe("failed");
  for (const target of failed.targets) expect(target.attempts).toBe(3);

  const logs = await api(request, "GET", "/api/logs/publish?status=failed");
  expect(logs.body.data.length).toBeGreaterThanOrEqual(6);
  expect(JSON.stringify(logs.body)).not.toContain("mock-token");
  // Error codes are not secrets: creators need them to see why a post failed.
  expect(logs.body.data[0].responseSummary.error.code).not.toBe(
    "[disembunyikan]",
  );
});

test("one creator cannot see or use another creator's data", async ({
  request,
  playwright,
}) => {
  const { productId, link } = await setUpCreator(request);
  const content = await api(request, "POST", "/api/content", {
    clientRequestId: randomUUID(),
    title: "Draf rahasia",
    productId,
    captions: { instagram: "a", facebook: "b", threads: "c" },
    targets: [{ platform: "threads", targetType: "text" }],
    action: "draft",
  });
  expect(content.status).toBe(201);

  const stranger = await playwright.request.newContext({ baseURL: origin });
  await signUp(stranger);
  expect(
    (await api(stranger, "GET", `/api/content/${content.body.data.id}`)).status,
  ).toBe(404);
  expect(
    (await api(stranger, "DELETE", `/api/content/${content.body.data.id}`))
      .status,
  ).toBe(404);
  expect((await api(stranger, "GET", `/api/links/${link.id}`)).status).toBe(
    404,
  );
  expect(
    (await api(stranger, "PATCH", `/api/links/${link.id}`, { isActive: false }))
      .status,
  ).toBe(404);
  expect(
    (
      await api(stranger, "POST", "/api/links", {
        productId,
        platform: "direct",
      })
    ).status,
  ).toBe(404);
  expect((await api(stranger, "GET", "/api/content")).body.data).toEqual([]);
  expect((await api(stranger, "GET", "/api/links")).body.data).toEqual([]);
  await stranger.dispose();
  expect(
    (await api(request, "GET", `/api/content/${content.body.data.id}`)).status,
  ).toBe(200);
});

test("Meta webhook accepts only signed comments and queues a rule reply", async ({
  request,
}) => {
  await setUpCreator(request);
  const rule = await api(request, "POST", "/api/engagement/rules", {
    name: "Minta link",
    mode: "inbound",
    platforms: ["instagram"],
    keywords: ["link"],
    replyTemplates: ["Halo {nama}, cek {bio} ya!"],
  });
  expect(rule.status).toBe(201);
  const accounts = (await api(request, "GET", "/api/social-accounts")).body
    .data;
  const instagram = accounts.find(
    (account: { platform: string }) => account.platform === "instagram",
  );
  const body = JSON.stringify({
    object: "instagram",
    entry: [
      {
        id: instagram.externalAccountId,
        changes: [
          {
            field: "comments",
            value: {
              id: `c-${randomUUID()}`,
              text: "Kak minta LINK dong",
              media: { id: "m1" },
              from: { id: "u1", username: "pembeli" },
            },
          },
        ],
      },
    ],
  });
  const send = (signature: string) =>
    request.post("/api/webhooks/meta", {
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": signature,
      },
      data: body,
    });

  expect((await send("sha256=deadbeef")).status()).toBe(401);
  const signature = `sha256=${createHmac("sha256", process.env.META_APP_SECRET!).update(body).digest("hex")}`;
  const accepted = await send(signature);
  expect(accepted.status()).toBe(200);
  expect((await send(signature)).status()).toBe(200);

  const tasks = await api(
    request,
    "GET",
    "/api/engagement/tasks?direction=inbound",
  );
  expect(tasks.body.data).toHaveLength(1);
  expect(tasks.body.data[0].suggestedReply).toContain("pembeli");
});

test("content status follows its platform targets", async () => {
  const { contentStatusFor } = await import("../src/lib/sebar/targets");
  const now = new Date("2026-12-10T08:00:00Z");
  const later = new Date("2026-12-11T08:00:00Z");
  const at = (status: string, scheduledAt = now) => ({ status, scheduledAt });
  expect(contentStatusFor([at("draft")], now)).toBe("draft");
  expect(contentStatusFor([at("pending", later)], now)).toBe("scheduled");
  expect(contentStatusFor([at("pending")], now)).toBe("publishing");
  expect(contentStatusFor([at("published"), at("failed")], now)).toBe(
    "partial",
  );
  expect(contentStatusFor([at("failed"), at("cancelled")], now)).toBe("failed");
  expect(contentStatusFor([at("published"), at("cancelled")], now)).toBe(
    "published",
  );
  expect(contentStatusFor([at("cancelled")], now)).toBe("cancelled");
});
