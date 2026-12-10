import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "@playwright/test";

test("anonymous visitors cannot access the protected app", async ({
  page,
  request,
}) => {
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(
    page.getByRole("heading", { name: "Masuk ke akunmu" }),
  ).toBeVisible();
  await page.goto("/app");
  await expect(page).toHaveURL(/\/masuk$/);
  const session = await request.get("/api/auth/get-session");
  expect(await session.json()).toBeNull();
});

test("signup, persisted session, signout, rejected password, and signin work", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const email = `builder-${Date.now()}@example.com`;
  const password = "A-long-test-password-123!";
  await page.goto("/sign-up");
  await expect(page).toHaveURL(/\/masuk\?mode=daftar$/);
  await page.getByLabel("Nama", { exact: true }).fill("Ada Builder");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Daftar", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(page.getByText("Ada Builder", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  const cookies = await context.cookies();
  expect(
    cookies.some(
      (cookie) => cookie.name.includes("session_token") && cookie.httpOnly,
    ),
  ).toBe(true);
  await page.goto("/masuk");
  await expect(page).toHaveURL(/\/beranda$/);
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/masuk$/);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("incorrect-password");
  await page.getByRole("button", { name: "Masuk", exact: true }).last().click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Email atau password salah" }),
  ).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).last().click();
  await expect(page).toHaveURL(/\/beranda$/);
  expect(errors).toEqual([]);
});

test("auth rejects cross-origin requests and invalid signup data", async ({
  request,
}) => {
  const crossOrigin = await request.post("/api/auth/sign-up/email", {
    headers: { Origin: "https://untrusted.example" },
    data: {
      name: "Test",
      email: "cross-origin@example.com",
      password: "Test-password-123",
    },
  });
  expect(crossOrigin.status()).toBe(403);
  const invalid = await request.post("/api/auth/sign-up/email", {
    headers: { Origin: "http://localhost:3101" },
    data: { name: "Test", email: "not-an-email", password: "short" },
  });
  expect(invalid.status()).toBeGreaterThanOrEqual(400);
  expect(invalid.status()).toBeLessThan(500);
});

test("login, privacy and link-in-bio pages fit a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const fits = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
  await page.goto("/");
  await expect(page).toHaveURL(/\/masuk$/);
  await page.getByRole("tab", { name: "Daftar" }).click();
  await expect(page.getByLabel("Nama", { exact: true })).toBeVisible();
  expect(await fits()).toBe(true);
  await page.goto("/privasi");
  await expect(
    page.getByRole("heading", { name: /Kebijakan privasi/ }),
  ).toBeVisible();
  expect(await fits()).toBe(true);
  const email = `bio-${Date.now()}@example.com`;
  const signUp = () =>
    page.request.post("/api/auth/sign-up/email", {
      headers: { Origin: "http://localhost:3101" },
      data: { name: "Bio Sempit", email, password: "Bio-test-password-123!" },
    });
  let signup = await signUp();
  if (signup.status() === 429) {
    // Earlier tests used up the auth server's signup window; wait it out once.
    await delay((Number(signup.headers()["retry-after"] || 10) + 0.1) * 1000);
    signup = await signUp();
  }
  expect(signup.status()).toBe(200);
  const { data: profile } = await (
    await page.request.get("/api/profile")
  ).json();
  await page.goto(`/@${profile.username}`);
  await expect(page.getByRole("heading", { name: "Bio Sempit" })).toBeVisible();
  expect(await fits()).toBe(true);
  await page.goto("/@tidak-ada");
  await expect(
    page.getByRole("heading", { name: "Halaman tidak ditemukan" }),
  ).toBeVisible();
});
