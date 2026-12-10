# PRD — Project Requirements Document

## 1. Overview

**Sebar Cuan** adalah aplikasi web untuk kreator affiliate Shopee Indonesia yang ingin mengerjakan seluruh alur kerja affiliate dari satu tempat: mencari produk, membuat link affiliate, merangkai video dan caption, mempublikasikan ke Instagram, Facebook Page, dan Threads, membalas komentar secara terkontrol, serta memantau klik dan komisi.

**Masalah yang diselesaikan**

- Kreator harus berpindah-pindah antara katalog Shopee, pembuat link, editor video, aplikasi caption, penjadwal posting, dan spreadsheet komisi.
- Link affiliate tersebar dan sulit dilacak performanya per produk, konten, dan platform.
- Posting manual ke beberapa platform memakan waktu dan rawan terlewat.
- Komentar dan permintaan link dari audiens sering terlambat dibalas.
- Data klik dan komisi tidak terhubung dengan konten yang dipublikasikan.

**Tujuan utama**

1. Menjadikan pencarian produk hingga mendapatkan link affiliate sebagai alur pertama yang langsung berhasil dan terasa berguna.
2. Menyediakan studio konten sederhana untuk membuat video vertikal, caption, preview, dan publikasi terjadwal.
3. Menghubungkan klik, tayangan, dan komisi melalui subId serta halaman link-in-bio.
4. Menjaga kepatuhan terhadap API resmi dan aturan platform sejak awal.
5. Menyiapkan fondasi multi-user walaupun MVP hanya dipakai satu kreator.

**Prinsip produk yang wajib tercermin**

- Hanya memakai API resmi: Shopee Affiliate Open API, Instagram API with Instagram Login, Facebook Graph API untuk Facebook Page, dan Threads API.
- Tidak melakukan scraping, otomasi browser, login headless, komentar otomatis ke postingan orang lain, posting ke profil pribadi/grup Facebook, atau memakai musik berhak cipta.
- Setiap konten wajib menyertakan disclosure affiliate yang tidak dapat dihapus.
- Semua aksi otomatis memiliki batas harian dan tercatat di log.

## 2. Requirements

### Persyaratan fungsional utama

- Pengguna dapat mendaftar dan login dengan email + password.
- Pengguna dapat menghubungkan akun Instagram Business/Creator, Facebook Page, dan Threads melalui OAuth resmi.
- Pengguna dapat menyimpan kredensial Shopee Affiliate (AppID + Secret) dengan aman.
- Pengguna dapat mencari produk Shopee melalui API resmi, memfilter hasil, menyimpan produk, dan membuat link affiliate.
- Setiap link affiliate dibungkus dalam URL pelacak `/go/[kode]` dan diarahkan ke Shopee.
- Pengguna dapat membuat video otomatis, mengunggah video sendiri, membuat caption, melihat preview, lalu mempublikasikan atau menjadwalkan konten.
- Pengguna dapat mengelola kalender konten dan mencoba ulang target yang gagal.
- Pengguna dapat membuat aturan balasan komentar dan comment-to-DM untuk postingan sendiri.
- Pengguna dapat melihat dashboard klik, tayangan, komisi, produk terbaik, dan konten terbaik.
- Pengguna dapat melihat riwayat, audit log, publish log, dan pengaturan.

### Kepatuhan dan keamanan

- Token dan secret disimpan dalam bentuk terenkripsi menggunakan AES-256-GCM dengan kunci dari environment variable.
- Tidak ada secret di dalam kode, repositori, atau log.
- Endpoint `/go` dan endpoint autentikasi memiliki rate limit.
- Webhook Meta wajib diverifikasi signature sebelum diproses.
- Komentar otomatis hanya berlaku untuk postingan milik sendiri.
- Engagement outbound hanya tersedia untuk Threads, default nonaktif, dan setiap balasan wajib disetujui manual.
- Setiap percobaan publikasi, balasan, dan koneksi akun dicatat di log.
- Konten wajib memuat disclosure affiliate pada caption dan/atau tampilan video.

### Non-fungsional

- Pencarian katalog dari cache ditargetkan selesai di bawah 2 detik.
- Render video ditargetkan selesai di bawah 60 detik.
- Redirect `/go/[kode]` harus cepat dan tetap mengarahkan pengguna ke Shopee walaupun pencatatan klik gagal.
- Semua integrasi eksternal memiliki mode `mock` dan `live` melalui `INTEGRATIONS_MODE`.
- UI berbahasa Indonesia dan dirancang untuk pengguna non-teknis.
- Meta App boleh berada dalam development mode untuk MVP dengan akun sendiri sebagai tester.
- Aplikasi disiapkan untuk multi-user: seluruh tabel data memiliki `user_id`, kecuali tabel `users`.
- Desain antarmuka modern dan terang dengan aksen oranye, tanpa memakai logo Shopee.

### Asumsi

- Pengguna memiliki akses Shopee Affiliate Open API.
- Pengguna memiliki akun Instagram Business/Creator yang terhubung ke Facebook Page.
- Pengguna memiliki akun Threads dan Meta Developer App.
- Pengguna memiliki domain sendiri untuk redirect dan halaman link-in-bio.
- App Review dan Business Verification Meta baru dipersiapkan pada fase multi-user.

### Fase rilis

- **Fase 1:** fitur 1–11, yaitu akun, koneksi sosial, katalog, link affiliate, redirect pelacak, link-in-bio, studio video, caption, preview, publikasi/penjadwalan, dan kalender.
- **Fase 2:** fitur 12, 14, dan 15, yaitu engagement inbound, analitik, dashboard, riwayat, audit log, publish log, dan pengaturan.
- **Fase 3:** fitur 13, multi-user, serta persiapan App Review dan Business Verification Meta.

Seluruh 15 fitur masuk dalam lingkup produk. Urutan pengerjaan tetap mengikuti fase agar setiap tahap dapat diuji dan digunakan secara bertahap.

## 3. Core Features

### Fase 1 — Fondasi kerja kreator

**1. Login dan akun**

- Registrasi dan login menggunakan email + password melalui Better Auth.
- Setiap pengguna memiliki username unik untuk halaman publik `/@username`.
- Profil dasar berisi nama, username, zona waktu, dan pengaturan akun.

**2. Koneksi akun sosial dan kredensial Shopee**

- Koneksi OAuth untuk Instagram Business/Creator, Facebook Page, dan Threads.
- Menampilkan status koneksi, masa berlaku token, dan akun yang terhubung.
- Refresh token long-lived otomatis sebelum kedaluwarsa.
- Notifikasi in-app jika refresh token gagal.
- Penyimpanan AppID dan Secret Shopee Affiliate dalam bentuk terenkripsi.

**3. Katalog produk**

- Pencarian produk melalui Shopee Affiliate Open API dengan query `productOfferV2`.
- Filter kata kunci, kategori, harga, rating, komisi, dan urutan berdasarkan komisi, penjualan, atau harga.
- Hasil pencarian di-cache untuk mempercepat pencarian berikutnya.
- Produk dapat disimpan ke daftar pilihan dengan catatan pribadi.
- Foto produk untuk studio video diambil dari data resmi API, bukan scraping halaman Shopee.

**4. Link affiliate**

- Membuat link dari URL Shopee yang ditempel atau dari produk katalog.
- Generate short link menggunakan `generateShortLink`.
- Mendukung maksimal 5 subId untuk menandai platform, ID konten, dan kampanye.
- Setiap link memiliki kode redirect unik.

**5. Redirect pelacak klik**

- Setiap link dibungkus dalam `/go/[kode]` di domain sendiri.
- Mencatat platform, konten, referer, perangkat, dan hash IP tanpa menyimpan IP mentah.
- Setelah pencatatan, pengguna diarahkan dengan status 302 ke link Shopee.
- Jika pencatatan gagal, redirect tetap dijalankan.
- Endpoint redirect dilindungi rate limit.

**6. Halaman link-in-bio publik**

- Halaman `/@username` menampilkan daftar produk bernomor.
- Mobile-first, bersih, dengan nomor produk yang mudah dibaca.
- Caption Instagram dapat menulis “cek no. 12 di bio” tanpa link yang tidak bisa diklik.
- Tombol beli mengarah ke `/go/[kode]`.

**7. Studio video**

- Generate video vertikal 9:16 berukuran 1080x1920, H.264/AAC, durasi 15–30 detik.
- Input 3–6 gambar produk, judul, harga, 2–3 poin jualan, dan CTA “Cek no. X di bio”.
- Tidak menggunakan musik berhak cipta.
- Upload video sendiri berformat mp4/mov melalui presigned URL ke object storage.
- Validasi format, rasio, durasi, dan ukuran file.
- Render dijalankan sebagai background job oleh worker ffmpeg, bukan di request web.

**8. Caption**

- Generate caption dengan AI sebagai opsi, dengan template cadangan jika AI gagal.
- Caption dapat diedit, tetapi disclosure affiliate tidak dapat dihapus.
- Caption dibuat per platform:
  - Instagram: CTA ke link-in-bio.
  - Facebook Page: menyertakan link `/go/[kode]`.
  - Threads: menyertakan link `/go/[kode]` dan maksimal 500 karakter.

**9. Preview per platform**

- Preview tampilan untuk Instagram Reels, Feed, dan Story.
- Preview Facebook Page.
- Preview Threads.
- Preview membantu pengguna memeriksa caption, media, dan CTA sebelum publikasi.

**10. Publikasi langsung atau terjadwal**

- Instagram: Reels, Feed berupa gambar/carousel, dan Story melalui alur container → cek status → publish.
- Facebook Page: video/reel, foto, dan teks.
- Threads: teks, gambar, video, dan carousel dengan batas maksimal 250 post per 24 jam.
- Satu konten dapat memiliki banyak target platform.
- Setiap target memiliki idempotency key untuk mencegah double-post.
- Retry otomatis maksimal 3 kali dengan log setiap percobaan.
- Status konten dapat menjadi parsial jika sebagian target berhasil dan sebagian gagal.
- Kuota harian platform diperiksa sebelum publikasi.

**11. Kalender konten**

- Melihat konten terjadwal berdasarkan tanggal dan platform.
- Mengubah jadwal, membatalkan publikasi, dan mempublikasikan ulang target yang gagal.
- Menampilkan status target: menunggu, diproses, berhasil, gagal, atau parsial.

### Fase 2 — Engagement dan pengukuran

**12. Engagement inbound**

- Auto-reply komentar berdasarkan kata kunci untuk Instagram, Facebook Page, dan Threads.
- Komentar dengan kata kunci seperti “mau” atau “link” dapat memicu private reply Instagram berisi link produk.
- Webhook Meta diverifikasi signature sebelum diproses.
- Aturan berisi kata kunci pemicu, template balasan bervariasi, batas harian, dan opsi khusus satu postingan.
- Semua balasan dan DM tercatat di log.
- Komentar otomatis hanya untuk postingan milik sendiri.

**14. Analitik dan dashboard**

- Dashboard ringkas menampilkan klik, komisi, dan post terjadwal hari ini.
- Klik diambil dari redirect sendiri.
- Tayangan/reach diambil dari insights Instagram, Facebook Page, dan Threads.
- Order dan komisi diambil dari Shopee `conversionReport`/`validatedReport`.
- Atribusi dilakukan melalui subId per produk, konten, dan platform.
- Produk dan konten terbaik ditandai di katalog.
- Filter analitik berdasarkan periode, platform, produk, dan konten.

**15. Riwayat, audit log, publish log, dan pengaturan**

- Riwayat publikasi dan engagement.
- Audit log untuk koneksi akun, publikasi, dan engagement.
- Publish log mencatat setiap percobaan, respons ringkas, dan status.
- Pengaturan akun, batas harian, preferensi caption, dan preferensi katalog.
- Pengaturan koneksi sosial dan kredensial Shopee.

### Fase 3 — Outbound dan multi-user

**13. Engagement outbound khusus Threads**

- Mencari postingan melalui keyword search resmi Threads.
- Sistem menyarankan balasan.
- Setiap balasan wajib disetujui manual satu per satu.
- Pengiriman dilakukan dengan batas kecil, default 10 per hari.
- Fitur default nonaktif dan dapat diaktifkan pengguna.
- Seluruh aktivitas tercatat di log.

**Multi-user dan persiapan App Review**

- Semua data dipisahkan berdasarkan `user_id`.
- Isolasi data antar pengguna diterapkan pada query, API, dan halaman publik.
- Persiapan App Review dan Business Verification Meta.
- Halaman privacy policy.
- Halaman penghapusan data pengguna.
- Pengelolaan hak akses dan status koneksi per pengguna.

## 4. User Flow

### Alur 1 — Onboarding dan koneksi akun

1. Pengguna membuka aplikasi dan membuat akun dengan email + password.
2. Pengguna mengisi username untuk halaman link-in-bio.
3. Pengguna menghubungkan Instagram Business/Creator, Facebook Page, dan Threads melalui OAuth.
4. Pengguna memasukkan AppID dan Secret Shopee Affiliate.
5. Sistem menampilkan status koneksi dan masa berlaku token.
6. Jika token gagal diperbarui, pengguna menerima notifikasi.

### Alur 2 — Cari produk sampai dapat link affiliate

1. Pengguna membuka Katalog.
2. Pengguna mencari produk berdasarkan kata kunci, kategori, harga, rating, atau komisi.
3. Sistem menampilkan hasil dari cache atau API resmi.
4. Pengguna menyimpan produk ke daftar pilihan dan memberi catatan.
5. Pengguna membuat link affiliate dari produk tersebut.
6. Pengguna memilih platform, ID konten, dan kampanye sebagai subId.
7. Sistem menghasilkan short link dan kode redirect `/go/[kode]`.
8. Pengguna dapat menyalin link atau langsung memakainya di studio konten.

### Alur 3 — Membuat konten

1. Pengguna memilih produk dari daftar pilihan.
2. Studio Konten menampilkan langkah: produk → video → caption → platform dan jadwal → review.
3. Pengguna memilih generate video otomatis atau mengunggah video sendiri.
4. Sistem merender video melalui worker dan menyimpan hasilnya di object storage.
5. Pengguna membuat caption dengan AI atau template, lalu mengeditnya.
6. Disclosure affiliate terkunci dan tidak dapat dihapus.
7. Pengguna memilih platform target dan melihat preview per platform.
8. Pengguna memilih publikasi langsung atau menjadwalkan.
9. Sistem membuat target publikasi dengan idempotency key.

### Alur 4 — Publikasi dan kalender

1. Scheduler mengambil target yang sudah jatuh tempo.
2. Sistem memeriksa kuota harian platform.
3. Target diproses melalui API resmi platform.
4. Setiap percobaan dicatat di publish log.
5. Jika gagal, sistem mencoba ulang maksimal 3 kali.
6. Jika sebagian target gagal, status konten menjadi parsial.
7. Pengguna melihat hasilnya di Kalender dan dapat mempublikasikan ulang target yang gagal.

### Alur 5 — Pengunjung membuka link-in-bio dan klik

1. Pengunjung membuka `/@username` dari tautan di bio Instagram.
2. Pengunjung melihat daftar produk bernomor.
3. Pengunjung menekan tombol beli pada produk nomor tertentu.
4. Pengunjung diarahkan ke `/go/[kode]`.
5. Sistem mencatat klik dan mengarahkan pengunjung ke Shopee.
6. Data klik muncul di analitik pengguna.

### Alur 6 — Engagement inbound

1. Komentar masuk ke webhook Meta.
2. Sistem memverifikasi signature.
3. Sistem mencocokkan komentar dengan aturan kata kunci.
4. Jika cocok, sistem mengirim balasan atau private reply sesuai aturan.
5. Batas harian diperiksa sebelum aksi dilakukan.
6. Setiap aksi dicatat di log.
7. Pengguna dapat melihat antrean dan riwayat di halaman Engagement.

### Alur 7 — Analitik dan evaluasi

1. Sistem menarik insights dari Instagram, Facebook Page, dan Threads.
2. Sistem menarik order dan komisi dari Shopee.
3. Data diatribusikan melalui subId.
4. Dashboard menampilkan klik, komisi, dan konten terjadwal hari ini.
5. Pengguna membuka Analitik untuk melihat performa per produk, konten, dan platform.
6. Produk dan konten terbaik ditandai di katalog.

### Alur 8 — Engagement outbound Threads

1. Pengguna mengaktifkan fitur outbound Threads.
2. Pengguna mencari postingan berdasarkan kata kunci.
3. Sistem menampilkan saran balasan.
4. Pengguna menyetujui balasan satu per satu.
5. Sistem mengirim balasan dengan batas harian default 10.
6. Semua aktivitas tercatat di log.

## 5. Architecture

Sebar Cuan menggunakan arsitektur web app terpusat dengan worker terpisah untuk render video dan penjadwalan. Aplikasi utama berjalan di dalam container Docker, terhubung ke PostgreSQL, object storage, dan API eksternal resmi.

**Komponen utama**

- **Web App Next.js:** menangani UI, autentikasi, API internal, halaman publik link-in-bio, dan endpoint redirect `/go/[kode]`.
- **PostgreSQL:** menyimpan data pengguna, katalog, link, konten, target publikasi, log, analitik, dan antrean job.
- **Job queue di PostgreSQL:** mengelola pekerjaan render video, publikasi terjadwal, sinkronisasi analitik, dan pengiriman engagement.
- **Worker render ffmpeg:** container terpisah untuk membuat video vertikal dan memproses media.
- **Scheduler:** container/cron yang memicu publikasi terjadwal dan sinkronisasi data.
- **Object storage S3-compatible:** menyimpan video dan gambar yang akan dipublikasikan melalui presigned URL.
- **Integration adapter:** lapisan integrasi dengan mode `mock` dan `live` untuk Shopee, Instagram, Facebook Page, Threads, dan AI caption.
- **Webhook Meta:** menerima komentar dan event, memverifikasi signature, lalu meneruskannya ke aturan engagement.

**Alur teknis utama**

1. Pengguna membuat konten di web app.
2. Web app menyimpan konten, target publikasi, dan idempotency key ke PostgreSQL.
3. Jika ada video yang perlu dirender, job dikirim ke antrean dan diproses worker ffmpeg.
4. Hasil media disimpan di object storage dan URL publiknya dicatat.
5. Scheduler mengambil target yang jatuh tempo dan memanggil API platform resmi.
6. Setiap percobaan publikasi dicatat di publish log.
7. Redirect `/go/[kode]` mencatat klik ke PostgreSQL, lalu mengembalikan redirect 302 ke Shopee.
8. Webhook Meta memproses komentar, mencocokkan aturan, dan mencatat aksi engagement.

```mermaid
flowchart TD
    A[Kreator] --> B[Web App Next.js]
    P[Pengunjung] --> C[/go/:kode/]
    P --> D[/@username Link-in-Bio/]

    B --> E[(PostgreSQL)]
    C --> E
    D --> E

    B --> F[(Object Storage R2)]
    E --> G[Job Queue di PostgreSQL]
    G --> H[Worker Render ffmpeg]
    H --> F

    E --> I[Scheduler]
    I --> J[Instagram API]
    I --> K[Facebook Page API]
    I --> L[Threads API]
    I --> M[Shopee Affiliate Open API]

    B --> M
    B --> N[AI Caption Gateway]

    J --> O[Webhook Meta]
    K --> O
    L --> O
    O --> B

    B --> Q[Integration Adapter mock/live]
    Q --> J
    Q --> K
    Q --> L
    Q --> M
```

**Prinsip arsitektur**

- Redirect pelacak bersifat fail-open: kegagalan pencatatan tidak boleh menghalangi redirect.
- Render video tidak dilakukan di request web.
- Semua pekerjaan terjadwal dan retry menggunakan antrean yang tercatat.
- Semua integrasi eksternal dapat diganti ke mode mock untuk pengujian end-to-end.
- Token dan secret dienkripsi sebelum disimpan.
- Aplikasi web, worker, scheduler, dan database dijalankan sebagai layanan Docker terpisah.

## 6. Database Schema

Seluruh tabel data selain `users` memiliki `user_id` untuk menyiapkan multi-user. ID menggunakan UUID. Waktu menggunakan `timestamptz`. Data fleksibel seperti subId, template, dan metadata menggunakan `jsonb`.

| Tabel                 | Field utama dan tipe                                                                                                                                                                                                                                   | Kegunaan                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `users`               | `id` uuid PK, `email` text unik, `password_hash` text, `username` text unik, `name` text, `timezone` text, `created_at` timestamptz                                                                                                                    | Menyimpan akun dan username link-in-bio.                       |
| `notifications`       | `id` uuid, `user_id` uuid, `type` text, `title` text, `message` text, `is_read` boolean, `created_at` timestamptz                                                                                                                                      | Notifikasi token gagal, publikasi gagal, dan informasi sistem. |
| `shopee_credentials`  | `id` uuid, `user_id` uuid unik, `app_id` text, `app_secret_enc` text, `status` text, `last_verified_at` timestamptz                                                                                                                                    | Menyimpan kredensial Shopee Affiliate terenkripsi.             |
| `social_accounts`     | `id` uuid, `user_id` uuid, `platform` text, `external_account_id` text, `username` text, `access_token_enc` text, `refresh_token_enc` text, `token_expires_at` timestamptz, `scopes` text[], `status` text, `last_refreshed_at` timestamptz            | Menyimpan akun sosial dan token terenkripsi.                   |
| `product_preferences` | `id` uuid, `user_id` uuid, `preferred_categories` jsonb, `min_commission` numeric, `default_sort` text, `updated_at` timestamptz                                                                                                                       | Preferensi filter dan tampilan katalog.                        |
| `products`            | `id` uuid, `user_id` uuid, `external_product_id` text, `name` text, `price` numeric, `rating` numeric, `commission_rate` numeric, `image_urls` jsonb, `shop_name` text, `category` text, `sales_count` integer, `cached_at` timestamptz                | Cache produk dari Shopee Affiliate Open API.                   |
| `saved_products`      | `id` uuid, `user_id` uuid, `product_id` uuid, `note` text, `bio_number` integer, `show_in_bio` boolean, `is_top_performer` boolean, `created_at` timestamptz                                                                                           | Daftar produk pilihan, nomor bio, dan penanda produk terbaik.  |
| `affiliate_links`     | `id` uuid, `user_id` uuid, `product_id` uuid, `original_url` text, `short_url` text, `redirect_code` text unik, `sub_ids` jsonb, `campaign` text, `created_at` timestamptz                                                                             | Link affiliate dan kode redirect pelacak.                      |
| `content_posts`       | `id` uuid, `user_id` uuid, `title` text, `status` text, `caption_instagram` text, `caption_facebook` text, `caption_threads` text, `media_asset_id` uuid, `scheduled_at` timestamptz, `published_at` timestamptz                                       | Konten utama yang akan dipublikasikan.                         |
| `media_assets`        | `id` uuid, `user_id` uuid, `type` text, `source` text, `storage_key` text, `public_url` text, `duration_sec` integer, `width` integer, `height` integer, `size_bytes` bigint, `status` text, `error` text                                              | Video dan gambar hasil generate atau upload.                   |
| `post_targets`        | `id` uuid, `user_id` uuid, `content_post_id` uuid, `platform` text, `target_type` text, `idempotency_key` text unik, `container_id` text, `status` text, `attempts` integer, `scheduled_at` timestamptz, `published_at` timestamptz, `last_error` text | Target publikasi per platform dan statusnya.                   |
| `publish_logs`        | `id` uuid, `user_id` uuid, `post_target_id` uuid, `attempt` integer, `request_summary` jsonb, `response_summary` jsonb, `status` text, `created_at` timestamptz                                                                                        | Riwayat setiap percobaan publikasi.                            |
| `click_events`        | `id` uuid, `user_id` uuid, `affiliate_link_id` uuid, `platform` text, `content_post_id` uuid, `referer` text, `device` text, `ip_hash` text, `user_agent` text, `created_at` timestamptz                                                               | Klik pada redirect tanpa menyimpan IP mentah.                  |
| `engagement_rules`    | `id` uuid, `user_id` uuid, `mode` text, `platform` text, `keywords` text[], `reply_templates` jsonb, `daily_limit` integer, `post_scope` text, `is_active` boolean, `created_at` timestamptz                                                           | Aturan auto-reply inbound dan outbound.                        |
| `engagement_tasks`    | `id` uuid, `user_id` uuid, `rule_id` uuid, `platform` text, `source_type` text, `source_id` text, `source_text` text, `suggested_reply` text, `status` text, `approved_at` timestamptz, `sent_at` timestamptz, `error` text                            | Antrean komentar, DM, dan persetujuan balasan outbound.        |
| `analytics_metrics`   | `id` uuid, `user_id` uuid, `entity_type` text, `entity_id` uuid, `platform` text, `metric_name` text, `metric_value` numeric, `period_date` date, `fetched_at` timestamptz                                                                             | Metrik klik, tayangan, reach, dan interaksi.                   |
| `commission_records`  | `id` uuid, `user_id` uuid, `order_id` text unik, `product_id` uuid, `affiliate_link_id` uuid, `sub_ids` jsonb, `amount` numeric, `status` text, `occurred_at` timestamptz, `synced_at` timestamptz                                                     | Order dan komisi dari Shopee yang diatribusikan melalui subId. |
| `audit_logs`          | `id` uuid, `user_id` uuid, `action` text, `entity_type` text, `entity_id` uuid, `metadata` jsonb, `ip_hash` text, `created_at` timestamptz                                                                                                             | Jejak audit koneksi akun, publikasi, dan engagement.           |

**Constraint dan indeks penting**

- `users.username` unik.
- `affiliate_links.redirect_code` unik.
- `post_targets.idempotency_key` unik.
- `commission_records.order_id` unik.
- Kombinasi `saved_products.user_id` dan `bio_number` unik.
- Indeks pada `click_events.user_id`, `click_events.created_at`, `post_targets.scheduled_at`, dan `analytics_metrics.period_date`.
- Indeks unik pada `analytics_metrics` berdasarkan `user_id`, `entity_type`, `entity_id`, `platform`, `metric_name`, dan `period_date`.

```mermaid
erDiagram
    users ||--o{ notifications : menerima
    users ||--o{ shopee_credentials : menyimpan
    users ||--o{ social_accounts : menghubungkan
    users ||--o{ product_preferences : mengatur
    users ||--o{ products : cache
    users ||--o{ saved_products : memilih
    products ||--o{ saved_products : dipilih
    users ||--o{ affiliate_links : membuat
    products ||--o{ affiliate_links : ditautkan
    affiliate_links ||--o{ click_events : mencatat
    users ||--o{ content_posts : membuat
    users ||--o{ media_assets : memiliki
    media_assets ||--o{ content_posts : digunakan
    content_posts ||--o{ post_targets : memiliki
    post_targets ||--o{ publish_logs : mencatat
    users ||--o{ engagement_rules : membuat
    engagement_rules ||--o{ engagement_tasks : menghasilkan
    users ||--o{ analytics_metrics : memiliki
    users ||--o{ commission_records : menerima
    products ||--o{ commission_records : terkait
    affiliate_links ||--o{ commission_records : atribusi
    users ||--o{ audit_logs : mencatat

    users {
        uuid id PK
        text email
        text username
    }

    social_accounts {
        uuid id PK
        uuid user_id FK
        text platform
        timestamptz token_expires_at
    }

    affiliate_links {
        uuid id PK
        uuid user_id FK
        text redirect_code
        jsonb sub_ids
    }

    content_posts {
        uuid id PK
        uuid user_id FK
        uuid media_asset_id FK
        text status
    }

    post_targets {
        uuid id PK
        uuid content_post_id FK
        text platform
        text idempotency_key
        text status
    }
```

## 7. Tech Stack

Proyek ini dibangun di atas template **“Starter Next JS” v0.1.0 (NgodingPakeAI)** sebagai fondasi. Setup awal framework, koneksi database, autentikasi, dan fitur bawaan template sudah tersedia, sehingga implementasi langsung menambah fitur Sebar Cuan di atasnya.

Stack yang digunakan dan sudah dikunci:

- **Frontend:** Next.js App Router + TypeScript.
- **UI:** Tailwind CSS + shadcn/ui.
- **Backend:** Node.js melalui route handler/server action Next.js dan worker Node.js terpisah.
- **Database:** PostgreSQL.
- **ORM:** Drizzle ORM.
- **Autentikasi:** Better Auth dengan email + password.
- **Deployment:** Docker untuk web app, worker, scheduler, PostgreSQL, dan reverse proxy.
- **Object storage:** Cloudflare R2 atau penyimpanan S3-compatible untuk bucket publik media yang diposting, dengan presigned URL untuk upload.
- **Background job:** antrean berbasis PostgreSQL dan scheduler cron di container terpisah.
- **Render video:** worker ffmpeg terpisah di dalam Docker.
- **AI caption:** AI SDK melalui gateway, dengan template cadangan jika AI tidak tersedia.
- **Integrasi eksternal:** Shopee Affiliate Open API, Instagram API with Instagram Login, Facebook Graph API, Threads API, dan webhook Meta.
- **Keamanan:** enkripsi AES-256-GCM untuk token/secret, rate limit pada `/go` dan endpoint autentikasi, serta mode `INTEGRATIONS_MODE=mock|live`.

Catatan penyesuaian: ide awal menyebut Turso/SQLite dan Vercel, tetapi template terkunci pada **PostgreSQL** dan **Docker**. Seluruh rancangan fitur, skema, worker, dan penjadwalan disesuaikan dengan PostgreSQL serta deployment Docker tanpa mengganti stack inti template.
