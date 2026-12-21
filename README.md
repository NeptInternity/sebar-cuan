# Sebar Cuan

Alat kerja untuk kreator affiliate Shopee: **katalog produk, link pelacak, studio konten, jadwal posting, engagement, dan analitik** dalam satu aplikasi.

Dibangun di atas starter _ngodingpakeai_ (edisi PostgreSQL) dengan **Next.js 16, Drizzle ORM, PostgreSQL 17, Better Auth, Tailwind CSS v4, shadcn/ui, dan Motion**.

---

## Daftar isi

- [Fitur](#fitur)
- [Mulai cepat](#mulai-cepat)
- [Memakai PostgreSQL sendiri](#memakai-postgresql-sendiri)
- [Struktur project](#struktur-project)
- [Perintah penting](#perintah-penting)
- [Testing](#testing)
- [Deploy & Docker](#deploy--docker)
- [Troubleshooting](#troubleshooting)
- [Dokumentasi lanjutan](#dokumentasi-lanjutan)

---

## Fitur

| Halaman                | Fungsi                                              | Akses       |
| ---------------------- | --------------------------------------------------- | ----------- |
| `/masuk`               | Masuk / daftar (email + password lewat Better Auth) | Publik      |
| `/beranda`             | Ringkasan aktivitas                                 | Perlu login |
| `/katalog`             | Cari dan simpan produk Shopee                       | Perlu login |
| `/link`                | Link affiliate dengan pelacakan klik                | Perlu login |
| `/studio`              | Buat konten (caption, media, render video)          | Perlu login |
| `/kalender`            | Jadwal posting ke Instagram / Facebook / Threads    | Perlu login |
| `/engagement`          | Aturan dan tugas balas komentar                     | Perlu login |
| `/analitik`            | Klik, komisi, dan insights postingan                | Perlu login |
| `/riwayat`             | Log publikasi                                       | Perlu login |
| `/akun`, `/pengaturan` | Profil, akun sosial, preferensi                     | Perlu login |
| `/@username`           | Halaman bio publik kreator                          | Publik      |
| `/privasi`             | Kebijakan privasi & permintaan hapus data           | Publik      |

> **Mode simulasi.** Dengan `INTEGRATIONS_MODE=mock` (bawaan), Shopee dan Meta disimulasikan tanpa panggilan API sungguhan, tetapi datanya tetap tersimpan di database. Render video, publikasi, dan balasan komentar hanya berjalan saat **worker** (`npm run worker`) hidup.

---

## Mulai cepat

**Prasyarat:** Node.js **22.12+** dan **Docker Desktop** (pastikan sudah berjalan).

```sh
npm run setup   # install, buat secret, jalankan PostgreSQL, migrasi, cek koneksi
npm run dev     # jalankan aplikasi
npm run worker  # (terminal lain) proses background: render, publikasi, balasan
```

Buka [localhost:3000](http://localhost:3000) lalu daftar akun baru.

<details>
<summary>Apa yang dilakukan <code>npm run setup</code>?</summary>

- Menginstal dependency dengan versi terkunci.
- Membuat secret auth dan password database, disimpan di `.env.local` (tidak di-commit).
- Menjalankan PostgreSQL 17 lewat `compose.dev.yaml`, menunggu sehat, lalu menerapkan migrasi.
- Memilih port database yang kosong, hanya terbuka di loopback; data disimpan di volume Docker.
- Aman dijalankan ulang: nilai dan data yang sudah ada tidak ditimpa.

Hentikan database tanpa menghapus data dengan `npm run db:down`; nyalakan lagi dengan `npm run db:up`.

</details>

---

## Memakai PostgreSQL sendiri

Isi `.env.local` **sebelum** menjalankan setup:

```dotenv
DATABASE_URL=postgresql://user:password@host:5432/database
# Opsional, jika provider memberi koneksi langsung terpisah untuk migrasi:
MIGRATION_DATABASE_URL=postgresql://user:password@host:5432/database
```

Docker akan dilewati dan migrasi diterapkan ke database tersebut. Gunakan database khusus untuk aplikasi ini, ikuti aturan TLS provider, dan jangan pernah mematikan verifikasi sertifikat.

---

## Struktur project

```text
src/
├── app/
│   ├── (auth)/          # halaman masuk/daftar
│   ├── (protected)/     # halaman yang butuh login
│   └── api/             # route handler HTTP (tipis)
├── services/            # logika bisnis + semua query Drizzle
├── validators/          # skema input Zod
├── db/schema/           # satu file per tabel, diekspor dari index.ts
├── features/sebar/      # komponen & CSS tampilan Sebar Cuan
├── worker/              # proses background (render, publish, engagement)
├── lib/                 # auth, session, permissions, helper API
└── components/ui/       # primitive shadcn/ui
drizzle/                 # migrasi SQL yang di-commit
```

Alur backend: **API route → cek sesi & validasi → service → Drizzle/PostgreSQL.** Setiap data milik pengguna difilter berdasarkan ID pengguna dari sesi. Detail di [docs/backend.md](docs/backend.md).

---

## Perintah penting

### Harian

| Perintah         | Fungsi                                      |
| ---------------- | ------------------------------------------- |
| `npm run dev`    | Siapkan database lalu jalankan aplikasi     |
| `npm run worker` | Jalankan worker background                  |
| `npm run doctor` | Cek konfigurasi, koneksi DB, dan tabel auth |
| `npm run format` | Rapikan kode dan dokumen                    |

### Database

| Perintah                                     | Fungsi                                   |
| -------------------------------------------- | ---------------------------------------- |
| `npm run db:up`                              | Nyalakan PostgreSQL lokal                |
| `npm run db:down`                            | Matikan (volume data tetap aman)         |
| `npm run db:status`                          | Status container                         |
| `npm run db:logs`                            | 80 baris log terakhir                    |
| `npm run db:generate`                        | Buat SQL migrasi setelah mengubah schema |
| `npm run db:migrate`                         | Terapkan migrasi                         |
| `npm run db:studio`                          | Buka Drizzle Studio                      |
| `npm run role:set -- email@contoh.com admin` | Beri role ke akun                        |

### Build & kualitas

| Perintah                      | Fungsi                            |
| ----------------------------- | --------------------------------- |
| `npm run check`               | Lint + typecheck + test           |
| `npm run build` / `npm start` | Build dan jalankan versi produksi |

---

## Testing

| Perintah             | Fungsi                                                  |
| -------------------- | ------------------------------------------------------- |
| `npm test`           | Test unit & migrasi di PostgreSQL sementara             |
| `npm run test:e2e`   | Test browser (port **3101**)                            |
| `npm run test:setup` | Verifikasi setup dari salinan baru dan persistensi data |

Test butuh Docker dan selalu memakai PostgreSQL sementara, bukan database aplikasi. Sebelum test e2e pertama: `npx playwright install chromium` lalu `npm run build`.

---

## Deploy & Docker

Butuh host yang mendukung Node.js dan PostgreSQL persisten. Variabel wajib:

- `DATABASE_URL` (privat)
- `BETTER_AUTH_SECRET` (privat)
- `BETTER_AUTH_URL` (URL publik aplikasi)

Terapkan migrasi sekali per rilis, lalu build dan start.

**Docker:** `Dockerfile` punya tiga target: aplikasi, `worker` (dengan ffmpeg), dan `migrator`.

| Perintah                                | Fungsi                                                      |
| --------------------------------------- | ----------------------------------------------------------- |
| `npm run docker:up`                     | Jalankan seluruh stack produksi lokal (`compose.prod.yaml`) |
| `npm run docker:down`                   | Hentikan stack                                              |
| `npm run docker:status` / `docker:logs` | Status dan log                                              |
| `npm run tunnel`                        | Buka stack ke internet lewat Cloudflare Tunnel (HTTPS)      |
| `npm run tunnel:stop`                   | Hentikan tunnel, kembalikan ke `http://localhost`           |

Tanpa konfigurasi, `tunnel` memberi alamat acak `*.trycloudflare.com`. Isi `TUNNEL_TOKEN` dan `TUNNEL_HOSTNAME` di `.env.docker` untuk domain sendiri. Pengembangan harian tetap memakai `npm run dev`. Panduan lengkap: [docs/deployment.md](docs/deployment.md).

> Belum dikonfigurasi: verifikasi email, reset password via email, login sosial, dan billing.

---

## Troubleshooting

| Masalah                   | Solusi                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| Docker tidak ditemukan    | Instal dan jalankan Docker Desktop, lalu `npm run setup` lagi.                                |
| Port database terpakai    | Ubah `POSTGRES_PORT` **dan** port di `DATABASE_URL` pada `.env.local`, lalu restart database. |
| Password database ditolak | Kembalikan `POSTGRES_PASSWORD` ke nilai awal. Jangan hapus volume untuk memperbaikinya.       |
| Port aplikasi berubah     | Set `BETTER_AUTH_URL=http://localhost:3001`, lalu `npm run dev -- --port 3001`.               |
| Tabel auth tidak ada      | `npm run db:migrate`                                                                          |
| Koneksi gagal             | `npm run doctor`, lalu cek URL, jaringan, TLS, dan kredensial.                                |

---

## Dokumentasi lanjutan

- [Prototype & peta halaman](docs/prototype-sebar-cuan.md)
- [Backend & API](docs/backend.md)
- [Arsitektur](docs/architecture.md)
- [Pengembangan lokal](docs/local-development.md)
- [Deployment](docs/deployment.md)
- [Workflow AI editor](docs/ai-workflow.md) · [Contoh prompt](docs/prompts.md)
- [Derivatif](docs/derivatives.md) · [Perubahan dari SQLite](docs/variant.md)

---

Lisensi MIT. Lihat [LICENSE](LICENSE) dan [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
