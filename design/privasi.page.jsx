import { useState } from "react";

export const css = `
.pv-root { --pv-bg:#e9e9e6; --pv-card:#fff; --pv-panel:#f4f4f1; --pv-line:#e4e4df; --pv-ink:#151515; --pv-ink-hover:#2c2c2c; --pv-on-dark:#fff; --pv-muted:#5f5f5a; --pv-orange:#cc4519; --pv-green:#11703a; --pv-green-bg:#e3f4e8; --pv-red:#b8321a;
  min-height:100vh; padding:12px; background:var(--pv-bg); color:var(--pv-ink); font-family:Geist, ui-sans-serif, system-ui, sans-serif; }
.pv-root *, .pv-root *::before, .pv-root *::after { box-sizing:border-box; }
.pv-root h1, .pv-root h2, .pv-root h3, .pv-root p, .pv-root ul, .pv-root ol { margin:0; padding:0; }
:where(.pv-root) button, :where(.pv-root) input, :where(.pv-root) select, :where(.pv-root) textarea { font:inherit; color:inherit; }
.pv-frame { max-width:1180px; margin:0 auto; padding:16px; border-radius:28px; background:var(--pv-panel); }
.pv-top { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:6px 6px 6px 14px; border-radius:999px; background:var(--pv-card); }
.pv-brand { display:flex; align-items:center; gap:10px; color:var(--pv-ink); font-weight:600; text-decoration:none; }
.pv-mark { display:grid; place-items:center; width:32px; height:32px; border-radius:50%; background:var(--pv-orange); color:var(--pv-on-dark); font-size:14px; font-weight:700; }
.pv-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:40px; padding:0 16px; border:0; border-radius:999px; background:var(--pv-ink); color:var(--pv-on-dark); font-size:13px; font-weight:500; text-decoration:none; cursor:pointer; transition:background-color 150ms ease; }
.pv-btn:hover { background:var(--pv-ink-hover); }
.pv-btn--light { background:var(--pv-panel); color:var(--pv-ink); }
.pv-btn--light:hover { background:var(--pv-line); }
.pv-btn:disabled { opacity:0.6; cursor:progress; }
.pv-btn:focus-visible, .pv-input:focus-visible, .pv-toc a:focus-visible, .pv-brand:focus-visible { outline:2px solid var(--pv-ink); outline-offset:2px; }
.pv-head { padding:32px 8px 20px; }
.pv-head h1 { font-size:34px; font-weight:600; letter-spacing:-0.03em; }
.pv-head p { max-width:640px; margin-top:8px; color:var(--pv-muted); font-size:14px; line-height:1.55; }
.pv-layout { display:grid; grid-template-columns:220px minmax(0,1fr) 360px; gap:16px; align-items:start; }
.pv-toc { position:sticky; top:16px; display:flex; flex-direction:column; gap:2px; padding:8px; border-radius:20px; background:var(--pv-card); }
.pv-toc a { padding:9px 12px; border-radius:12px; color:var(--pv-ink); font-size:13px; text-decoration:none; }
.pv-toc a:hover { background:var(--pv-panel); }
.pv-doc { display:flex; flex-direction:column; gap:12px; }
.pv-sec { padding:20px; border-radius:20px; background:var(--pv-card); }
.pv-sec h2 { font-size:17px; font-weight:600; }
.pv-sec p, .pv-sec li { margin-top:8px; color:var(--pv-ink); font-size:14px; line-height:1.6; }
.pv-sec ul { padding-left:18px; }
.pv-table { width:100%; margin-top:12px; border-collapse:collapse; font-size:13px; }
.pv-table th, .pv-table td { padding:10px 8px; border-top:1px solid var(--pv-line); text-align:left; vertical-align:top; }
.pv-table th { color:var(--pv-muted); font-size:12px; font-weight:500; }
.pv-card { position:sticky; top:16px; display:flex; flex-direction:column; gap:14px; padding:20px; border-radius:20px; background:var(--pv-card); }
.pv-card h2 { font-size:17px; font-weight:600; }
.pv-field { display:flex; flex-direction:column; gap:6px; font-size:13px; font-weight:500; }
.pv-input { width:100%; min-height:42px; padding:0 12px; border:1px solid var(--pv-line); border-radius:12px; background:var(--pv-card); font-size:14px; }
textarea.pv-input { min-height:80px; padding:10px 12px; resize:vertical; }
.pv-input[aria-invalid="true"] { border-color:var(--pv-red); }
.pv-hint { color:var(--pv-muted); font-size:12px; font-weight:400; line-height:1.5; }
.pv-error { color:var(--pv-red); font-size:12px; font-weight:400; }
.pv-check { display:flex; gap:10px; align-items:flex-start; color:var(--pv-muted); font-size:12px; line-height:1.5; }
.pv-check input { width:16px; height:16px; margin:1px 0 0; accent-color:var(--pv-ink); }
.pv-done { padding:14px; border-radius:14px; background:var(--pv-green-bg); color:var(--pv-green); font-size:13px; line-height:1.5; }
.pv-done code { color:var(--pv-ink); font-weight:600; }
@media (max-width: 1180px) { .pv-layout { grid-template-columns:minmax(0,1fr) 340px; } .pv-toc { display:none; } }
@media (max-width: 860px) { .pv-layout { grid-template-columns:minmax(0,1fr); } .pv-card { position:static; } .pv-table { display:block; overflow-x:auto; } }
`;

const DATA = [
  [
    "Akun",
    "Email, nama tampilan, username link-in-bio, zona waktu",
    "Selama akun aktif",
  ],
  [
    "Token platform",
    "Access token Instagram, Facebook Page, Threads (terenkripsi)",
    "Sampai akun diputus atau dihapus",
  ],
  [
    "Kredensial Shopee",
    "AppID dan Secret (Secret terenkripsi, tidak pernah ditampilkan ulang)",
    "Sampai diganti atau dihapus",
  ],
  ["Konten", "Video, caption, jadwal, status publikasi", "Selama akun aktif"],
  [
    "Klik link",
    "Waktu, kode link, subId, negara perkiraan, hash IP",
    "13 bulan",
  ],
  ["Log", "Publish log, audit log, engagement log", "12 bulan"],
];

export default function Page() {
  const [email, setEmail] = useState("");
  const [scope, setScope] = useState("Semua data dan akun");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState("");

  const submit = (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Masukkan email yang terdaftar.");
      return;
    }
    if (!confirm) {
      setError("Centang konfirmasi untuk melanjutkan.");
      return;
    }
    setError("");
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setTicket("DEL-2026-1210-0417");
    }, 800);
  };

  return (
    <div className="pv-root" data-node-id="privasi.page">
      <div className="pv-frame">
        <header className="pv-top">
          <a className="pv-brand" href="#/beranda">
            <span className="pv-mark" aria-hidden="true">
              S
            </span>
            Sebar Cuan
          </a>
          <a className="pv-btn pv-btn--light" href="#/masuk">
            Masuk
          </a>
        </header>

        <div className="pv-head">
          <h1>Kebijakan privasi & penghapusan data</h1>
          <p>
            Berlaku sejak 1 Desember 2026. Halaman ini menjelaskan data apa yang
            kami simpan, untuk apa, berapa lama, dan cara menghapusnya. Sebar
            Cuan tidak berafiliasi dengan Shopee maupun Meta.
          </p>
        </div>

        <div className="pv-layout">
          <nav className="pv-toc" aria-label="Isi kebijakan">
            {[
              ["pv-data", "Data yang disimpan"],
              ["pv-guna", "Penggunaan data"],
              ["pv-bagi", "Pihak ketiga"],
              ["pv-aman", "Keamanan"],
              ["pv-hak", "Hak kamu"],
              ["pv-hapus", "Penghapusan data"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(event) => {
                  event.preventDefault();
                  document
                    .getElementById(id)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {label}
              </a>
            ))}
          </nav>

          <article className="pv-doc">
            <section
              id="pv-data"
              className="pv-sec"
              aria-labelledby="pv-data-t"
            >
              <h2 id="pv-data-t">Data yang disimpan</h2>
              <table className="pv-table">
                <thead>
                  <tr>
                    <th scope="col">Jenis</th>
                    <th scope="col">Isi</th>
                    <th scope="col">Retensi</th>
                  </tr>
                </thead>
                <tbody>
                  {DATA.map(([a, b, c]) => (
                    <tr key={a}>
                      <td style={{ fontWeight: 500 }}>{a}</td>
                      <td>{b}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{c}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section
              id="pv-guna"
              className="pv-sec"
              aria-labelledby="pv-guna-t"
            >
              <h2 id="pv-guna-t">Penggunaan data</h2>
              <ul>
                <li>
                  Mempublikasikan dan menjadwalkan konten ke akun yang kamu
                  hubungkan sendiri.
                </li>
                <li>
                  Membalas komentar di postingan milikmu sesuai aturan yang kamu
                  buat.
                </li>
                <li>
                  Menghitung klik, dan mencocokkan order serta komisi dari
                  laporan Shopee melalui subId.
                </li>
              </ul>
              <p>
                Kami tidak menjual data dan tidak memakai data komentar
                pengikutmu untuk iklan.
              </p>
            </section>
            <section
              id="pv-bagi"
              className="pv-sec"
              aria-labelledby="pv-bagi-t"
            >
              <h2 id="pv-bagi-t">Pihak ketiga</h2>
              <p>
                Data dikirim hanya ke API resmi yang diperlukan: Meta Graph API
                (Instagram & Facebook), Threads API, dan Shopee Affiliate Open
                API, serta penyedia penyimpanan dan pemrosesan video kami.
              </p>
            </section>
            <section
              id="pv-aman"
              className="pv-sec"
              aria-labelledby="pv-aman-t"
            >
              <h2 id="pv-aman-t">Keamanan</h2>
              <p>
                Token dan secret dienkripsi saat disimpan, IP pengunjung
                disimpan sebagai hash, dan setiap webhook diverifikasi dengan
                signature.
              </p>
            </section>
            <section id="pv-hak" className="pv-sec" aria-labelledby="pv-hak-t">
              <h2 id="pv-hak-t">Hak kamu</h2>
              <p>
                Kamu bisa mengekspor data dari menu Pengaturan, memutus akun
                platform kapan saja, dan meminta penghapusan seluruh data lewat
                formulir di halaman ini.
              </p>
            </section>
            <section
              id="pv-hapus"
              className="pv-sec"
              aria-labelledby="pv-hapus-t"
            >
              <h2 id="pv-hapus-t">Penghapusan data</h2>
              <p>
                Setelah permintaan diverifikasi lewat email, token platform
                langsung dicabut, jadwal dibatalkan, dan seluruh data dihapus
                paling lambat 30 hari. Permintaan penghapusan dari Meta (data
                deletion callback) diproses dengan alur yang sama dan mendapat
                kode status yang bisa dicek.
              </p>
            </section>
          </article>

          <aside className="pv-card" aria-labelledby="pv-form-t">
            <h2 id="pv-form-t">Ajukan penghapusan data</h2>
            {ticket ? (
              <div className="pv-done" role="status">
                Permintaan diterima. Konfirmasi dikirim ke{" "}
                <strong>{email}</strong>.<br />
                Kode status: <code>{ticket}</code>
                <button
                  type="button"
                  className="pv-btn pv-btn--light"
                  style={{ width: "100%", marginTop: "12px" }}
                  onClick={() => {
                    setTicket("");
                    setConfirm(false);
                  }}
                >
                  Ajukan permintaan lain
                </button>
              </div>
            ) : (
              <form
                onSubmit={submit}
                noValidate
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <label className="pv-field">
                  Email akun
                  <input
                    className="pv-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    aria-invalid={error.includes("email") ? "true" : "false"}
                    aria-describedby="pv-err"
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <label className="pv-field">
                  Yang dihapus
                  <select
                    className="pv-input"
                    value={scope}
                    onChange={(event) => setScope(event.target.value)}
                  >
                    {[
                      "Semua data dan akun",
                      "Hanya data klik dan log",
                      "Hanya token platform",
                    ].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className="pv-field">
                  Alasan <span className="pv-hint">(opsional)</span>
                  <textarea className="pv-input"></textarea>
                </label>
                <label className="pv-check">
                  <input
                    type="checkbox"
                    checked={confirm}
                    onChange={(event) => setConfirm(event.target.checked)}
                  />
                  <span>
                    Saya paham penghapusan{" "}
                    {scope === "Semua data dan akun"
                      ? "akun dan seluruh data"
                      : scope.toLowerCase()}{" "}
                    tidak bisa dibatalkan setelah dikonfirmasi lewat email.
                  </span>
                </label>
                {error ? (
                  <p id="pv-err" className="pv-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="pv-btn" disabled={busy}>
                  {busy ? "Mengirim…" : "Kirim permintaan"}
                </button>
                <p className="pv-hint">
                  Kami tidak menghapus apa pun sebelum kamu mengonfirmasi lewat
                  link di email.
                </p>
              </form>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
