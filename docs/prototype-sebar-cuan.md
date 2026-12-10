# Prototype Sebar Cuan

Tampilan dari DesainPakeAI (`design/*.jsx`) sudah dipasang ke aplikasi. File asli di `design/` tidak diubah; versi aplikasinya ada di `src/features/sebar/`.

## Peta halaman

| URL           | File desain           | Akses                                                         |
| ------------- | --------------------- | ------------------------------------------------------------- |
| `/masuk`      | `masuk.page.jsx`      | Publik. Masuk/daftar **asli** (Better Auth, email + password) |
| `/beranda`    | `beranda.page.jsx`    | Perlu login                                                   |
| `/katalog`    | `katalog.page.jsx`    | Perlu login                                                   |
| `/studio`     | `studio.page.jsx`     | Perlu login                                                   |
| `/kalender`   | `kalender.page.jsx`   | Perlu login                                                   |
| `/engagement` | `engagement.page.jsx` | Perlu login                                                   |
| `/analitik`   | `analitik.page.jsx`   | Perlu login                                                   |
| `/link`       | `link.page.jsx`       | Perlu login                                                   |
| `/riwayat`    | `riwayat.page.jsx`    | Perlu login                                                   |
| `/akun`       | `akun.page.jsx`       | Perlu login                                                   |
| `/pengaturan` | `pengaturan.page.jsx` | Perlu login                                                   |
| `/privasi`    | `privasi.page.jsx`    | Publik                                                        |
| `/@username`  | `bio.page.jsx`        | Publik (username dari Pengaturan; username tak dikenal = 404) |

Kerangka (menu atas, rail kiri) berasal dari `sebar-shell.layout.jsx` → `src/features/sebar/shell.tsx`, dan menampilkan nama serta email pengguna yang sedang login. Tombol Keluar berfungsi.

## Data

Semua halaman sudah memakai data asli dari API (lihat bagian "Sebar Cuan" di `docs/backend.md`). Dengan `INTEGRATIONS_MODE=mock` (bawaan), katalog Shopee, sambungan akun, publikasi, dan insights disimulasikan tanpa memanggil Shopee/Meta, tetapi tetap tersimpan di database. Render video, publikasi, dan balasan komentar baru jalan saat `npm run worker` hidup.

## Cara kerja konversi

- CSS tiap halaman diekstrak ke `src/features/sebar/styles/<halaman>.css`.
- `<iconify-icon icon="lucide:...">` diganti komponen `Icon` (`src/features/sebar/icon.tsx`) yang memakai `lucide-react` + SVG logo Instagram/Facebook/Threads, jadi tidak perlu CDN.
- Link `#/halaman` diganti URL asli; kerangka mengarahkan klik link internal lewat router Next.js.
- Rute `/@username` dilayani lewat rewrite di `next.config.ts` ke `src/app/u/[username]`.
