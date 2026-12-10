# Production images for Sebar Cuan. PostgreSQL is a separate service: use a
# managed database in production, or compose.prod.yaml to run the whole stack
# on one machine. compose.dev.yaml is the local development database only.
#
#   docker build -t sebar-cuan .                              web app (default)
#   docker build --target worker -t sebar-cuan-worker .       background jobs
#   docker build --target migrator -t sebar-cuan-migrate .    SQL migrations
#
# Run the migrator once per release, then start the app and the worker.
# See docs/deployment.md.

ARG NODE_VERSION=22-slim
ARG WORKER_NODE_VERSION=22-alpine

# --- Build dependencies ------------------------------------------------------
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# --- Build the standalone server and the worker bundle ------------------------
FROM node:${NODE_VERSION} AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

# next build reads DATABASE_URL and BETTER_AUTH_SECRET while collecting page
# data, so both must parse. These placeholders stay on this one command: they
# are not stored in image metadata, and server code reads process.env when a
# request arrives. Supply real values to the running container, not the build.
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
    BETTER_AUTH_SECRET=placeholder-for-build-only-replaced-at-runtime \
    npm run build

# The worker bundles into one file with its few dependencies (pg, drizzle-orm,
# zod), so its image needs no node_modules and no TypeScript at runtime.
RUN npm run build:worker

# --- Shared runtime: only the files the standalone server traced --------------
FROM node:${NODE_VERSION} AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# .next holds the runtime cache; .data/storage holds uploaded and rendered
# media when STORAGE_DRIVER=local. Mount a volume there shared with the worker.
RUN mkdir -p .next .data/storage && chown -R node:node .next .data
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# --- Migrator: apply committed SQL once per release --------------------------
# Uses MIGRATION_DATABASE_URL when set, otherwise DATABASE_URL. drizzle-orm has
# no runtime dependencies, and the standalone bundle already carries pg.
FROM runtime AS migrator
COPY --from=deps --chown=node:node /app/node_modules/drizzle-orm ./node_modules/drizzle-orm
COPY --chown=node:node drizzle ./drizzle
COPY --chown=node:node scripts ./scripts
USER node
CMD ["node", "scripts/migrate.mjs"]

# --- Worker: publishing, retries, ffmpeg video rendering, analytics sync ------
# Same code as npm run worker, bundled by npm run build:worker. The bundle is
# plain JavaScript, so it runs on Alpine, whose ffmpeg is far smaller than
# Debian's. ffmpeg and ffprobe render and check videos; DejaVu Sans is the
# caption font.
FROM node:${WORKER_NODE_VERSION} AS worker
RUN apk add --no-cache ffmpeg font-dejavu
WORKDIR /app
ENV NODE_ENV=production
RUN mkdir -p .data/storage && chown -R node:node .data
COPY --from=builder --chown=node:node /app/dist/worker.cjs ./worker.cjs
USER node
# Stop with SIGTERM: the worker finishes its current job before exiting.
CMD ["node", "worker.cjs"]

# --- Runner: the app. Keep last so it stays the default build target ----------
FROM runtime AS runner
USER node
EXPOSE 3000

# Liveness only: a static asset, so a database outage does not restart the app.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD \
  node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/icon.svg').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"

CMD ["node", "server.js"]
