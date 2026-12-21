# Sebar Cuan

Aplikasi web untuk **kreator affiliate Shopee Indonesia** yang ingin mengerjakan seluruh alur kerja affiliate dari satu tempat: cari produk → buat link affiliate → rangkai video & caption → publikasi ke Instagram, Facebook Page, dan Threads → balas komentar → pantau klik dan komisi.

> Spesifikasi lengkap ada di **[PRD Sebar Cuan](sebar-cuan-PRD.md)**. README ini merangkumnya dan menjelaskan cara menjalankan project.

---

## Daftar isi

1. [Overview](#1-overview)
2. [Prinsip & kepatuhan](#2-prinsip--kepatuhan)
3. [Fitur per fase](#3-fitur-per-fase)
4. [Alur pengguna](#4-alur-pengguna)
5. [Arsitektur](#5-arsitektur)
6. [Database](#6-database)
7. [Tech stack](#7-tech-stack)
8. [Menjalankan secara lokal](#8-menjalankan-secara-lokal)
9. [Perintah](#9-perintah)
10. [Deploy dengan Docker](#10-deploy-dengan-docker)
11. [Troubleshooting](#11-troubleshooting)
12. [Dokumentasi lanjutan](#12-dokumentasi-lanjutan)

---

## 1. Overview

**Masalah yang diselesaikan**

- Kreator berpindah-pindah antara katalog Shopee, pembuat link, editor video, aplikasi caption, penjadwal, dan spreadsheet komisi.
- Link affiliate tersebar dan sulit dilacak per produk, konten, dan platform.
- Posting manual ke beberapa platform lambat dan rawan terlewat.
- Komentar dan permintaan link sering terlambat dibalas.
- Data klik dan komisi tidak terhubung dengan konten.

**Tujuan utama**

1. Pencarian produk sampai dapat link affiliate langsung berhasil dan berguna.
2. Studio konten sederhana: video vertikal, caption, preview, publikasi terjadwal.
3. Klik, tayangan, dan komisi terhubung lewat subId dan halaman link-in-bio.
4. Patuh pada API resmi dan aturan platform sejak awal.
5. Fondasi multi-user, walau MVP dipakai satu kreator.

Detail: [PRD §1 Overview](sebar-cuan-PRD.md#1-overview).

---

## 2. Prinsip & kepatuhan

- **Hanya API resmi:** Shopee Affiliate Open API, Instagram API with Instagram Login, Facebook Graph API (Page), dan Threads API.
- **Dilarang:** scraping, otomasi browser, login headless, komentar otomatis ke postingan orang lain, posting ke profil pribadi/grup Facebook, dan musik berhak cipta.
- **Disclosure affiliate** wajib ada di setiap konten dan tidak bisa dihapus.
- **Batas harian dan log** untuk semua aksi otomatis.
- **Keamanan:** token & secret dienkripsi AES-256-GCM, rate limit pada `/go` dan endpoint auth, signature webhook Meta diverifikasi, IP pengunjung disimpan dalam bentuk hash.

Detail: [PRD §2 Requirements](sebar-cuan-PRD.md#2-requirements).

---

## 3. Fitur per fase

### Fase 1 — Fondasi kerja kreator

| #   | Fitur                   | Ringkasan                                                                 | Halaman                |
| --- | ----------------------- | ------------------------------------------------------------------------- | ---------------------- |
| 1   | Login & akun            | Email + password (Better Auth), username unik untuk `/@username`          | `/masuk`, `/akun`      |
| 2   | Koneksi sosial & Shopee | OAuth Instagram/Facebook Page/Threads, kredensial Shopee terenkripsi      | `/pengaturan`          |
| 3   | Katalog produk          | Cari via `productOfferV2`, filter, cache, simpan dengan catatan           | `/katalog`             |
| 4   | Link affiliate          | `generateShortLink`, hingga 5 subId, kode redirect unik                   | `/link`                |
| 5   | Redirect pelacak        | `/go/[kode]` mencatat klik lalu 302 ke Shopee (fail-open)                 | `/go/[kode]`           |
| 6   | Link-in-bio publik      | Daftar produk bernomor, mobile-first                                      | `/@username`           |
| 7   | Studio video            | 9:16 1080×1920, 15–30 detik, render ffmpeg di worker, atau upload sendiri | `/studio`              |
| 8   | Caption                 | AI dengan template cadangan, per platform, disclosure terkunci            | `/studio`              |
| 9   | Preview                 | Instagram Reels/Feed/Story, Facebook Page, Threads                        | `/studio`              |
| 10  | Publikasi & penjadwalan | Multi-target, idempotency key, retry 3×, cek kuota, status parsial        | `/studio`, `/kalender` |
| 11  | Kalender konten         | Ubah jadwal, batalkan, publikasi ulang target gagal                       | `/kalender`            |

### Fase 2 — Engagement & pengukuran

| #   | Fitur                    | Ringkasan                                                               | Halaman                   |
| --- | ------------------------ | ----------------------------------------------------------------------- | ------------------------- |
| 12  | Engagement inbound       | Auto-reply kata kunci, private reply Instagram, hanya postingan sendiri | `/engagement`             |
| 14  | Analitik & dashboard     | Klik, tayangan, komisi (`conversionReport`), atribusi subId             | `/beranda`, `/analitik`   |
| 15  | Riwayat, log, pengaturan | Riwayat, audit log, publish log, batas harian, preferensi               | `/riwayat`, `/pengaturan` |

### Fase 3 — Outbound & multi-user

| #   | Fitur                   | Ringkasan                                                                  | Halaman       |
| --- | ----------------------- | -------------------------------------------------------------------------- | ------------- |
| 13  | Engagement outbound     | Khusus Threads, default nonaktif, setiap balasan disetujui manual, 10/hari | `/engagement` |
| —   | Multi-user & App Review | Isolasi data per `user_id`, privacy policy, penghapusan data               | `/privasi`    |

Detail: [PRD §3 Core Features](sebar-cuan-PRD.md#3-core-features).

> **Mode integrasi.** `INTEGRATIONS_MODE=mock` (bawaan) mensimulasikan Shopee dan Meta tanpa panggilan API sungguhan, tetapi data tetap tersimpan di database. Ganti ke `live` untuk API asli.

---

## 4. Alur pengguna

| Alur | Nama                         | Inti                                                                  |
| ---- | ---------------------------- | --------------------------------------------------------------------- |
| 1    | Onboarding & koneksi akun    | Daftar → isi username → OAuth sosial → isi kredensial Shopee          |
| 2    | Cari produk → link affiliate | Katalog → simpan produk → pilih subId → dapat `/go/[kode]`            |
| 3    | Membuat konten               | Produk → video → caption → platform & jadwal → review                 |
| 4    | Publikasi & kalender         | Scheduler → cek kuota → API platform → publish log → retry            |
| 5    | Pengunjung link-in-bio       | `/@username` → tombol beli → `/go/[kode]` → Shopee, klik tercatat     |
| 6    | Engagement inbound           | Webhook Meta → verifikasi signature → cocokkan aturan → balas & catat |
| 7    | Analitik                     | Tarik insights & komisi → atribusi subId → dashboard                  |
| 8    | Engagement outbound Threads  | Aktifkan → cari postingan → setujui balasan satu per satu             |

Detail langkah per langkah: [PRD §4 User Flow](sebar-cuan-PRD.md#4-user-flow).

---

## 5. Arsitektur

```mermaid
flowchart TD
    A[Kreator] --> B[Web App Next.js]
    P[Pengunjung] --> C[/go/:kode/]
    P --> D[/@username Link-in-Bio/]
    B --> E[(PostgreSQL)]
    C --> E
    D --> E
    E --> G[Job Queue di PostgreSQL]
    G --> H[Worker ffmpeg]
    H --> F[(Object Storage)]
    B --> F
    G --> J[Instagram / Facebook / Threads API]
    B --> M[Shopee Affiliate Open API]
    J --> O[Webhook Meta] --> B
```

| Komponen            | Peran                                                           | Di kode                      |
| ------------------- | --------------------------------------------------------------- | ---------------------------- |
| Web app Next.js     | UI, auth, API internal, link-in-bio, redirect `/go`             | `src/app/`                   |
| Service layer       | Logika bisnis dan semua query Drizzle                           | `src/services/`              |
| PostgreSQL          | Data aplikasi + antrean job                                     | `src/db/schema/`, `drizzle/` |
| Worker              | Render video, publikasi terjadwal, sinkron analitik, engagement | `src/worker/`                |
| Integration adapter | Mode `mock` / `live` untuk Shopee, Meta, AI caption             | `src/services/`              |

**Prinsip:** redirect fail-open, render tidak di request web, semua job & retry tercatat di antrean, secret dienkripsi, web/worker/database berjalan sebagai layanan Docker terpisah.

Detail: [PRD §5 Architecture](sebar-cuan-PRD.md#5-architecture) · [docs/architecture.md](docs/architecture.md) · [docs/backend.md](docs/backend.md).

---

## 6. Database

Semua tabel data selain `users` punya `user_id`. ID memakai UUID, waktu memakai `timestamptz`, data fleksibel memakai `jsonb`.

| Kelompok       | Tabel                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| Akun           | `user`, `session`, `account`, `verification`, `profiles`, `creator-settings`, `notifications`                  |
| Koneksi        | `shopee-credentials`, `social-accounts`                                                                        |
| Katalog & link | `products`, `saved-products`, `product-preferences`, `catalog-search-cache`, `affiliate-links`, `click-events` |
| Konten         | `content-posts`, `media-assets`, `post-targets`, `publish-logs`, `jobs`                                        |
| Engagement     | `engagement-rules`, `engagement-tasks`                                                                         |
| Analitik       | `analytics-metrics`, `commission-records`                                                                      |
| Kepatuhan      | `audit-logs`, `data-deletion-requests`                                                                         |

Setiap tabel ada di file sendiri di `src/db/schema/<tabel>.ts`. Untuk mengubah schema: edit file → `npm run db:generate` → periksa SQL → `npm run db:migrate`.

Field, constraint, dan ERD: [PRD §6 Database Schema](sebar-cuan-PRD.md#6-database-schema).

---

## 7. Tech stack

| Lapisan        | Pilihan                                           |
| -------------- | ------------------------------------------------- |
| Frontend       | Next.js 16 App Router, React 19, TypeScript       |
| UI             | Tailwind CSS v4, shadcn/ui, Lucide, Motion        |
| Backend        | Route handler Next.js + worker Node.js terpisah   |
| Database & ORM | PostgreSQL 17 + Drizzle ORM                       |
| Auth           | Better Auth (email + password, role-based access) |
| Background job | Antrean berbasis PostgreSQL, worker dengan ffmpeg |
| Storage        | Object storage S3-compatible (mis. Cloudflare R2) |
| Deploy         | Docker (app, worker, migrator, PostgreSQL)        |
| Validasi       | Zod                                               |

Dibangun di atas template **Starter Next JS v0.1.0 (NgodingPakeAI)**, edisi PostgreSQL. Detail: [PRD §7 Tech Stack](sebar-cuan-PRD.md#7-tech-stack).

---

## 8. Menjalankan secara lokal

**Prasyarat:** Node.js **22.12+** dan **Docker Desktop** yang sedang berjalan.

```sh
npm run setup   # install, buat secret, jalankan PostgreSQL, migrasi, cek koneksi
npm run dev     # aplikasi di http://localhost:3000
npm run worker  # terminal lain: render video, publikasi, balasan komentar
```

Buka [localhost:3000](http://localhost:3000) dan daftar akun.

<details>
<summary>Apa yang dilakukan <code>npm run setup</code>?</summary>

- Menginstal dependency dengan versi terkunci.
- Membuat secret auth dan password database di `.env.local` (tidak di-commit).
- Menjalankan PostgreSQL 17 lewat `compose.dev.yaml`, menunggu sehat, lalu menerapkan migrasi.
- Memilih port database yang kosong, hanya terbuka di loopback; data disimpan di volume Docker.
- Aman dijalankan ulang: nilai dan data yang sudah ada tidak ditimpa.

</details>

<details>
<summary>Memakai PostgreSQL sendiri</summary>

Isi `.env.local` **sebelum** setup:

```dotenv
DATABASE_URL=postgresql://user:password@host:5432/database
# Opsional, koneksi langsung khusus migrasi:
MIGRATION_DATABASE_URL=postgresql://user:password@host:5432/database
```

Docker dilewati dan migrasi diterapkan ke database tersebut. Ikuti aturan TLS provider; jangan matikan verifikasi sertifikat.

</details>

---

## 9. Perintah

| Kategori | Perintah                                     | Fungsi                                          |
| -------- | -------------------------------------------- | ----------------------------------------------- |
| Harian   | `npm run dev`                                | Siapkan database lalu jalankan aplikasi         |
|          | `npm run worker`                             | Jalankan worker background                      |
|          | `npm run doctor`                             | Cek konfigurasi, koneksi DB, tabel auth         |
| Database | `npm run db:up` / `db:down`                  | Nyalakan / matikan PostgreSQL (data tetap aman) |
|          | `npm run db:status` / `db:logs`              | Status container / 80 baris log terakhir        |
|          | `npm run db:generate` / `db:migrate`         | Buat / terapkan migrasi                         |
|          | `npm run db:studio`                          | Buka Drizzle Studio                             |
|          | `npm run role:set -- email@contoh.com admin` | Beri role ke akun                               |
| Kualitas | `npm run check`                              | Lint + typecheck + test                         |
|          | `npm run format`                             | Rapikan kode dan dokumen                        |
| Test     | `npm test`                                   | Test unit & migrasi di PostgreSQL sementara     |
|          | `npm run test:e2e`                           | Test browser (port 3101)                        |
|          | `npm run test:setup`                         | Verifikasi setup dari salinan baru              |
| Produksi | `npm run build` / `npm start`                | Build dan jalankan versi produksi               |

Test butuh Docker dan selalu memakai PostgreSQL sementara, bukan database aplikasi. Sebelum test e2e pertama: `npx playwright install chromium` lalu `npm run build`.

---

## 10. Deploy dengan Docker

Variabel wajib: `DATABASE_URL`, `BETTER_AUTH_SECRET` (privat), dan `BETTER_AUTH_URL` (URL publik). Terapkan migrasi sekali per rilis, lalu build dan start.

`Dockerfile` punya tiga target: aplikasi, `worker` (dengan ffmpeg), dan `migrator`.

| Perintah                                | Fungsi                                                         |
| --------------------------------------- | -------------------------------------------------------------- |
| `npm run docker:up` / `docker:down`     | Jalankan / hentikan stack produksi lokal (`compose.prod.yaml`) |
| `npm run docker:status` / `docker:logs` | Status dan log                                                 |

Pengembangan harian tetap memakai `npm run dev`. Panduan lengkap: [docs/deployment.md](docs/deployment.md).

> Belum dikonfigurasi: verifikasi email, reset password via email, login sosial, dan billing.

---

## 11. Troubleshooting

| Masalah                   | Solusi                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| Docker tidak ditemukan    | Instal dan jalankan Docker Desktop, lalu `npm run setup` lagi.                                |
| Port database terpakai    | Ubah `POSTGRES_PORT` **dan** port di `DATABASE_URL` pada `.env.local`, lalu restart database. |
| Password database ditolak | Kembalikan `POSTGRES_PASSWORD` ke nilai awal. Jangan hapus volume untuk memperbaikinya.       |
| Port aplikasi berubah     | Set `BETTER_AUTH_URL=http://localhost:3001`, lalu `npm run dev -- --port 3001`.               |
| Tabel auth tidak ada      | `npm run db:migrate`                                                                          |
| Koneksi gagal             | `npm run doctor`, lalu cek URL, jaringan, TLS, dan kredensial.                                |

---

## 12. Dokumentasi lanjutan

- [PRD Sebar Cuan](sebar-cuan-PRD.md): spesifikasi produk lengkap
- [Prototype & peta halaman](docs/prototype-sebar-cuan.md)
- [Backend & API](docs/backend.md) · [Arsitektur](docs/architecture.md)
- [Pengembangan lokal](docs/local-development.md) · [Deployment](docs/deployment.md)
- [Workflow AI editor](docs/ai-workflow.md) · [Contoh prompt](docs/prompts.md)

---

Lisensi MIT. Lihat [LICENSE](LICENSE) dan [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
