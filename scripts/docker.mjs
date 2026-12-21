// Runs the production images (compose.prod.yaml) on this machine: PostgreSQL,
// migrator, web app, and worker. The first run writes private values to
// .env.docker; later runs keep them, so data and saved tokens stay readable.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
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
];
const commands = {
  up: [
    "up",
    "-d",
    "--build",
    "--wait",
    "--wait-timeout",
    "180",
    "app",
    "worker",
  ],
  // The profile makes down also stop the optional Cloudflare tunnel.
  down: ["--profile", "tunnel", "down"],
  status: ["ps", "--all"],
  logs: ["logs", "--no-color", "--tail", "80"],
};

function portIsFree(port) {
  return new Promise((accept) => {
    const server = createServer();
    server.unref();
    server.once("error", () => accept(false));
    server.listen({ port }, () => server.close(() => accept(true)));
  });
}

async function createEnvFile() {
  let port = 3000;
  while (port < 3100 && !(await portIsFree(port))) port += 1;
  const origin = `http://localhost:${port}`;
  writeFileSync(
    ENV_FILE,
    `# Private settings for compose.prod.yaml, created by npm run docker:up.
# Keep this file secret. Changing ENCRYPTION_KEY makes saved tokens unreadable.
APP_PORT=${port}
BETTER_AUTH_URL=${origin}
BETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}
ENCRYPTION_KEY=${randomBytes(32).toString("hex")}
POSTGRES_USER=sebar
POSTGRES_PASSWORD=${randomBytes(24).toString("hex")}
POSTGRES_DB=sebar
INTEGRATIONS_MODE=mock
STORAGE_DRIVER=local
# Add any other setting from .env.example here (Meta apps, S3, AI captions).
`,
    { mode: 0o600 },
  );
  console.log(`Created .env.docker. The app will run at ${origin}.`);
}

try {
  const action = process.argv[2];
  if (!Object.hasOwn(commands, action))
    throw new Error(
      "Use npm run docker:up, docker:down, docker:status, or docker:logs.",
    );
  const docker = spawnSync("docker", ["info"], {
    stdio: "ignore",
    timeout: 10000,
  });
  if (docker.error || docker.status !== 0)
    throw new Error(
      "Docker is not reachable. Start Docker Desktop or your Docker daemon, then retry.",
    );
  if (!existsSync(ENV_FILE)) {
    if (action !== "up")
      throw new Error("Nothing to manage yet. Run npm run docker:up first.");
    await createEnvFile();
  }
  const result = spawnSync("docker", [...compose, ...commands[action]], {
    cwd: root,
    stdio: "inherit",
  });
  if (result.error || result.status !== 0)
    throw new Error(
      "Docker command failed. Check npm run docker:status and npm run docker:logs. Data volumes are kept.",
    );
  if (action === "up") {
    const port = /^APP_PORT=(\d+)$/m.exec(readFileSync(ENV_FILE, "utf8"))?.[1];
    console.log(
      `Sebar Cuan is running at http://localhost:${port ?? 3000}. Stop it with npm run docker:down.`,
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
