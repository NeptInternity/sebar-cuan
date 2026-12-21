// Puts the Docker stack (npm run docker:up) online through Cloudflare Tunnel,
// so phones and other devices can open it over HTTPS.
//
//   npm run tunnel        Quick tunnel: free, no account, random
//                         https://<words>.trycloudflare.com address that
//                         changes every run. Stays up while this window is open.
//   npm run tunnel        With TUNNEL_TOKEN and TUNNEL_HOSTNAME in .env.docker:
//                         your own (free) domain through a named tunnel, run as a
//                         container that restarts by itself.
//   npm run tunnel:stop   Stops the named tunnel and points the app back to
//                         http://localhost.
//
// Login and every cookie-authenticated change only work from the address in
// BETTER_AUTH_URL, so this script rewrites it and restarts the app and worker.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { root } from "./lib.mjs";

const ENV_FILE = resolve(root, ".env.docker");
const compose = [
  "compose",
  "--project-name",
  "sebar-cuan",
  "-f",
  "compose.prod.yaml",
  "--env-file",
  ".env.docker",
  "--profile",
  "tunnel",
];

function readEnv() {
  if (!existsSync(ENV_FILE))
    throw new Error("Run npm run docker:up first, then npm run tunnel.");
  const text = readFileSync(ENV_FILE, "utf8");
  const get = (key) =>
    new RegExp(`^${key}=(.*)$`, "m").exec(text)?.[1]?.trim() || "";
  return { text, get };
}

function setAuthUrl(origin) {
  const { text } = readEnv();
  const next = /^BETTER_AUTH_URL=.*$/m.test(text)
    ? text.replace(/^BETTER_AUTH_URL=.*$/m, `BETTER_AUTH_URL=${origin}`)
    : `${text.trimEnd()}\nBETTER_AUTH_URL=${origin}\n`;
  writeFileSync(ENV_FILE, next, { mode: 0o600 });
}

function docker(args, quiet = false) {
  const result = spawnSync("docker", [...compose, ...args], {
    cwd: root,
    stdio: quiet ? "ignore" : "inherit",
  });
  if (result.error || result.status !== 0)
    throw new Error(
      `docker ${args.join(" ")} failed. Check npm run docker:status and npm run docker:logs.`,
    );
}

// Picks up the new BETTER_AUTH_URL without rebuilding images or touching data.
function restartApp() {
  console.log("Restarting the app and worker with the new address...");
  docker([
    "up",
    "-d",
    "--no-deps",
    "--force-recreate",
    "--wait",
    "--wait-timeout",
    "120",
    "app",
    "worker",
  ]);
}

async function waitUntilOnline(url) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: "manual" });
      if (response.status < 500) return true;
    } catch {
      // DNS for a new address can take a few seconds.
    }
    await new Promise((done) => setTimeout(done, 2000));
  }
  return false;
}

function banner(url) {
  const line = "=".repeat(url.length + 8);
  console.log(`\n${line}\n    ${url}\n${line}`);
  console.log(
    "Open this address on your phone (any network). Sign up or sign in there.\n",
  );
}

async function namedTunnel(hostname) {
  const origin = `https://${hostname.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  setAuthUrl(origin);
  restartApp();
  console.log("Starting the named Cloudflare tunnel container...");
  docker(["up", "-d", "--no-deps", "tunnel"]);
  if (await waitUntilOnline(origin)) banner(origin);
  else
    console.log(
      `The tunnel container started, but ${origin} did not answer yet. In the Cloudflare dashboard, check that the tunnel's public hostname is ${new URL(origin).host} with service http://app:3000, then run npm run docker:logs.`,
    );
  console.log(
    "It keeps running in the background and restarts with Docker. Stop it with npm run tunnel:stop.",
  );
}

async function quickTunnel(port) {
  const check = spawnSync("cloudflared", ["--version"], { stdio: "ignore" });
  if (check.error)
    throw new Error(
      "cloudflared is not installed. Install it with: winget install --id Cloudflare.cloudflared (then open a new terminal).",
    );

  const localOrigin = `http://localhost:${port}`;
  console.log(`Opening a free quick tunnel to ${localOrigin}...`);
  const child = spawn(
    "cloudflared",
    ["tunnel", "--no-autoupdate", "--url", localOrigin],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    child.kill();
    console.log(`\nClosing the tunnel. The app goes back to ${localOrigin}.`);
    try {
      setAuthUrl(localOrigin);
      restartApp();
    } catch (error) {
      console.error(error.message);
    }
  };
  process.on("SIGINT", () => {
    restore();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    restore();
    process.exit(0);
  });

  const url = await new Promise((accept, reject) => {
    let output = "";
    const timer = setTimeout(
      () => reject(new Error("cloudflared did not report an address in 60s.")),
      60000,
    );
    const read = (chunk) => {
      output += chunk;
      const match = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(output);
      if (match) {
        clearTimeout(timer);
        accept(match[0]);
      }
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.once("exit", (code) => {
      clearTimeout(timer);
      reject(
        new Error(
          `cloudflared stopped (code ${code}). Last output:\n${output.slice(-800)}`,
        ),
      );
    });
  });

  setAuthUrl(url);
  restartApp();
  console.log("Waiting for the address to come online...");
  const online = await waitUntilOnline(url);
  banner(url);
  if (!online)
    console.log(
      "(It did not answer from this PC yet; new addresses can take up to a minute.)",
    );
  console.log(
    "Keep this window open. Press Ctrl+C to close the tunnel. The address changes every time you run npm run tunnel.",
  );

  child.once("exit", (code) => {
    if (restored) return;
    console.error(`cloudflared stopped unexpectedly (code ${code}).`);
    restore();
    process.exit(1);
  });
}

try {
  const info = spawnSync("docker", ["info"], {
    stdio: "ignore",
    timeout: 10000,
  });
  if (info.error || info.status !== 0)
    throw new Error(
      "Docker is not reachable. Start Docker Desktop, run npm run docker:up, then retry.",
    );

  const { get } = readEnv();
  const port = get("APP_PORT") || "3000";

  if (process.argv[2] === "stop") {
    try {
      docker(["stop", "tunnel"], true);
    } catch {
      // No named tunnel was running.
    }
    setAuthUrl(`http://localhost:${port}`);
    restartApp();
    console.log(`Tunnel stopped. The app is at http://localhost:${port}.`);
  } else if (get("TUNNEL_TOKEN") && get("TUNNEL_HOSTNAME")) {
    await namedTunnel(get("TUNNEL_HOSTNAME"));
  } else {
    await quickTunnel(port);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
