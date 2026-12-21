# Hosting the PostgreSQL starter

Run the app on a Node.js-compatible host connected to a persistent PostgreSQL service. The application's filesystem does not hold your database.

## Production environment

Set private values through your host:

```dotenv
DATABASE_URL=postgresql://user:password@database-host:5432/app
BETTER_AUTH_SECRET=your-random-secret-at-least-32-characters
BETTER_AUTH_URL=https://your-app.example
# Optional direct connection when the runtime URL uses a pooler:
MIGRATION_DATABASE_URL=postgresql://user:password@direct-host:5432/app
```

Keep provider-required TLS settings. Do not disable certificate verification. The example credentials are placeholders, not defaults.

```sh
npm ci
npm run db:migrate
npm run build
npm start
```

Apply migrations once per release. `MIGRATION_DATABASE_URL` takes precedence only for migration/Drizzle tooling; the app uses `DATABASE_URL`. Use a role with schema permissions for migrations and the permissions needed by your application at runtime. Auth migrations contain `public` tables and a Drizzle migration-history schema.

## Docker images

`Dockerfile` builds three targets from one `next build`:

| Target             | Command                                                  | Runs                                                                   |
| ------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------- |
| `runner` (default) | `docker build -t sebar-cuan .`                           | The web app from `.next/standalone`: a minimal server and traced files |
| `worker`           | `docker build --target worker -t sebar-cuan-worker .`    | `src/worker` bundled into one file, on Alpine with ffmpeg and fonts    |
| `migrator`         | `docker build --target migrator -t sebar-cuan-migrate .` | The committed SQL in `drizzle/`, once per release                      |

`next build` reads `DATABASE_URL` and `BETTER_AUTH_SECRET` while collecting page data, so the builder stage sets throwaway placeholders on that single command. They are not stored in image metadata and are never used at runtime. Pass real values to the running containers instead; do not put secrets in `--build-arg`, `ENV`, or the image.

Each release: run the migrator, then start (or replace) the app and the worker. The app and the worker need the same settings: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ENCRYPTION_KEY`, and the optional integration and storage values in `.env.example`.

```sh
docker run --rm -e DATABASE_URL="$DATABASE_URL" sebar-cuan-migrate

docker run -d -p 3000:3000 --env-file production.env sebar-cuan
docker run -d --env-file production.env sebar-cuan-worker
```

`BETTER_AUTH_URL` must be the origin browsers actually use, including the port. Cookie-authenticated mutations reject any other origin. Behind a proxy or load balancer, set it to the public URL, not the container address. Keep `ENCRYPTION_KEY` stable across releases: changing it makes saved platform tokens unreadable.

Media storage: with `STORAGE_DRIVER=local` the app and worker read and write `/app/.data/storage`, so mount one volume there in both containers and run them on the same machine. For several machines or instances, use `STORAGE_DRIVER=s3` with an S3-compatible bucket.

The app listens on `PORT` (default `3000`) and `HOSTNAME` (default `0.0.0.0`). All images run as the unprivileged `node` user. The app's `HEALTHCHECK` requests a static asset, so it reports liveness only: a database outage will not restart a healthy process. Add your own readiness probe if your platform needs one that checks PostgreSQL. Stop containers with `SIGTERM` and allow a drain period: the app finishes in-flight requests and the worker finishes its current job. Run one worker per deployment unless you have checked that your job types tolerate more.

Rebuild the images for each release. Set `ARG NODE_VERSION` to pin a specific Node.js tag.

## Run the whole stack locally

`compose.prod.yaml` runs the production images together: PostgreSQL 17, the migrator, the app, and the worker. Use it to test a release on your machine or to self-host on one server.

```sh
npm run docker:up      # build, migrate, and start; prints the app URL
npm run docker:status  # container state
npm run docker:logs    # recent logs from every container
npm run docker:down    # stop; database and media volumes are kept
```

The first `docker:up` writes `.env.docker` (ignored by git and the image) with a generated auth secret, encryption key, and database password, and picks the first free port from 3000. Later runs keep those values. Add other settings from `.env.example` to `.env.docker`, then run `docker:up` again. PostgreSQL is not published on the host; inspect it with `docker compose -p sebar-cuan -f compose.prod.yaml --env-file .env.docker exec postgres psql -U sebar sebar`. Do not delete the `sebar-cuan_postgres-data` or `sebar-cuan_media-storage` volumes unless you intend to lose that data.

## Connection pooling

The app uses a shared node-postgres pool with at most five connections per process and a connection timeout. Development hot reloads reuse that pool. Multiple instances multiply the connection count: use your database provider's recommended pooler and tune the pool size to the deployment. Verify your host supports Node.js and TCP PostgreSQL connections. No Edge-specific driver is included.

## Local Docker versus hosted data

`compose.dev.yaml` is a local convenience. It publishes PostgreSQL on loopback only and stores data in a named volume. `npm run db:down` keeps that volume. Do not delete volumes containing data you need.

Use PostgreSQL backups or your provider's backup service and test restoration. Docker volumes are persistence, not backups. On hosted services, setup does not provision a database or purchase resources; supply an existing connection.

Account emails are not verified by the base. Add an email provider for verification and password recovery when needed. Reassess shared auth rate limiting when scaling to multiple app instances.

References: [Drizzle PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql), [node-postgres pooling](https://node-postgres.com/features/pooling), [Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle), [PostgreSQL Docker image](https://hub.docker.com/_/postgres).

## Buka dari HP lewat Cloudflare Tunnel (gratis)

Cloudflare Tunnel membuat alamat HTTPS publik yang meneruskan ke stack Docker di komputer ini, tanpa membuka port router. Komputer dan Docker harus tetap menyala selama aplikasi dipakai.

### Cara cepat: alamat `trycloudflare.com` (tanpa akun)

```sh
npm run docker:up   # sekali, jika stack belum jalan
npm run tunnel      # mencetak https://<kata-acak>.trycloudflare.com
```

Buka alamat itu di HP dari jaringan mana pun. Biarkan jendela terminal terbuka; tekan Ctrl+C untuk menutup tunnel. Skrip mengganti `BETTER_AUTH_URL` di `.env.docker` ke alamat tunnel lalu me-restart app dan worker (data tidak tersentuh), dan mengembalikannya ke `http://localhost:<port>` saat ditutup. Selama tunnel aktif, login di `localhost` ditolak karena origin berbeda: pakai alamat tunnel juga di komputer. Alamat berubah setiap kali dijalankan dan Cloudflare tidak menjamin uptime-nya, jadi pakai untuk uji coba dan demo.

Jika terminal tertutup paksa, jalankan `npm run tunnel` lagi atau `npm run tunnel:stop` untuk kembali ke localhost.

### Alamat tetap: domain gratis + named tunnel

1. Daftar domain gratis yang bisa diarahkan ke nameserver sendiri, misalnya DigitalPlat FreeDomain (`domain.digitalplat.org`, contoh `namakamu.dpdns.org`).
2. Buat akun Cloudflare gratis, **Add a domain**, masukkan domain itu, pilih paket Free, lalu salin dua nameserver yang diberikan ke pengaturan nameserver di DigitalPlat. Tunggu status domain di Cloudflare menjadi **Active**.
3. Di Cloudflare: **Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared**. Beri nama, pilih lingkungan **Docker**, lalu salin token (teks panjang setelah `--token`).
4. Di tab **Public Hostname** tunnel itu, tambahkan hostname (misalnya `app.namakamu.dpdns.org`) dengan Service `HTTP` dan URL `app:3000`.
5. Tambahkan ke `.env.docker` (file rahasia, tidak masuk git):

   ```dotenv
   TUNNEL_TOKEN=token-dari-langkah-3
   TUNNEL_HOSTNAME=app.namakamu.dpdns.org
   ```

6. Jalankan `npm run tunnel`. Tunnel berjalan sebagai container `tunnel` yang ikut restart bersama Docker, jadi terminal boleh ditutup. Hentikan dengan `npm run tunnel:stop`; `npm run docker:down` juga menghentikannya.

Pendaftaran akun terbuka untuk siapa pun yang tahu alamatnya. Jangan bagikan alamat ke publik sebelum Anda siap, dan jangan membagikan token tunnel.
