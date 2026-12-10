import { useState } from "react";

export const css = `
.ms-root { --ms-bg:#e9e9e6; --ms-card:#fff; --ms-panel:#f4f4f1; --ms-line:#e4e4df; --ms-ink:#151515; --ms-ink-hover:#2c2c2c; --ms-on-dark:#fff; --ms-muted:#5f5f5a; --ms-orange:#cc4519; --ms-orange-tint:#fde8df; --ms-red:#b8321a; --ms-glass:rgb(255 255 255 / 14%); --ms-hatch-a:#d9471a; --ms-hatch-b:#c23f14;
  display:grid; min-height:100vh; grid-template-columns:minmax(0,1.05fr) minmax(0,1fr); gap:12px; padding:12px; background:var(--ms-bg); color:var(--ms-ink); font-family:Geist, ui-sans-serif, system-ui, sans-serif; }
.ms-root *, .ms-root *::before, .ms-root *::after { box-sizing:border-box; }
.ms-root h1, .ms-root h2, .ms-root p, .ms-root ul { margin:0; padding:0; list-style:none; }
:where(.ms-root) button, :where(.ms-root) input { font:inherit; color:inherit; }
.ms-hero { position:relative; display:flex; flex-direction:column; justify-content:space-between; gap:24px; overflow:hidden; padding:32px; border-radius:28px; background:repeating-linear-gradient(135deg, var(--ms-hatch-a) 0 14px, var(--ms-hatch-b) 14px 28px); color:var(--ms-on-dark); }
.ms-brand { display:flex; align-items:center; gap:10px; font-weight:600; }
.ms-mark { display:grid; place-items:center; width:36px; height:36px; border-radius:50%; background:var(--ms-ink); color:var(--ms-on-dark); font-size:15px; font-weight:700; }
.ms-hero h1 { max-width:520px; font-size:44px; font-weight:600; letter-spacing:-0.03em; line-height:1.05; text-wrap:balance; }
.ms-hero p { max-width:440px; margin-top:14px; font-size:15px; line-height:1.55; }
.ms-points { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; }
.ms-points li { display:flex; flex-direction:column; gap:8px; padding:14px; border-radius:18px; background:var(--ms-glass); font-size:13px; line-height:1.4; backdrop-filter:blur(6px); }
.ms-points iconify-icon { font-size:18px; }
.ms-side { display:grid; place-items:center; padding:24px; border-radius:28px; background:var(--ms-card); }
.ms-form { display:flex; width:100%; max-width:380px; flex-direction:column; gap:16px; }
.ms-form h2 { font-size:26px; font-weight:600; letter-spacing:-0.02em; }
.ms-sub { color:var(--ms-muted); font-size:14px; }
.ms-tabs { display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:4px; border-radius:999px; background:var(--ms-panel); }
.ms-tabs button { min-height:38px; border:0; border-radius:999px; background:transparent; font-size:13px; font-weight:500; cursor:pointer; }
.ms-tabs button[aria-selected="true"] { background:var(--ms-ink); color:var(--ms-on-dark); }
.ms-field { display:flex; flex-direction:column; gap:6px; font-size:13px; font-weight:500; }
.ms-input { width:100%; min-height:44px; padding:0 14px; border:1px solid var(--ms-line); border-radius:12px; background:var(--ms-card); font-size:14px; }
.ms-input:focus-visible, .ms-btn:focus-visible, .ms-tabs button:focus-visible, .ms-link:focus-visible { outline:2px solid var(--ms-ink); outline-offset:2px; }
.ms-input[aria-invalid="true"] { border-color:var(--ms-red); }
.ms-error { color:var(--ms-red); font-size:12px; font-weight:400; }
.ms-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:46px; padding:0 18px; border:0; border-radius:999px; background:var(--ms-ink); color:var(--ms-on-dark); font-size:14px; font-weight:500; text-decoration:none; cursor:pointer; transition:background-color 150ms ease; }
.ms-btn:hover { background:var(--ms-ink-hover); }
.ms-btn:disabled { opacity:0.6; cursor:progress; }
.ms-btn--light { background:var(--ms-panel); color:var(--ms-ink); }
.ms-btn--light:hover { background:var(--ms-line); }
.ms-or { display:flex; align-items:center; gap:10px; color:var(--ms-muted); font-size:12px; }
.ms-or::before, .ms-or::after { content:""; flex:1; height:1px; background:var(--ms-line); }
.ms-check { display:flex; gap:10px; align-items:flex-start; color:var(--ms-muted); font-size:12px; line-height:1.5; }
.ms-check input { width:16px; height:16px; margin:1px 0 0; accent-color:var(--ms-ink); }
.ms-link { color:var(--ms-ink); font-weight:500; }
.ms-note { padding:10px 12px; border-radius:12px; background:var(--ms-orange-tint); color:var(--ms-ink); font-size:12px; line-height:1.5; }
@media (max-width: 900px) { .ms-root { grid-template-columns:minmax(0,1fr); } .ms-hero h1 { font-size:32px; } .ms-points { grid-template-columns:minmax(0,1fr); } }
`;

export default function Page() {
  const [mode, setMode] = useState("masuk");
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (mode === "daftar" && !agree) {
      setError("Setujui syarat dan kebijakan privasi untuk mendaftar.");
      return;
    }
    setError("");
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setSent(true);
    }, 800);
  };

  return (
    <div className="ms-root" data-node-id="masuk.page">
      <section className="ms-hero" aria-label="Tentang Sebar Cuan">
        <div className="ms-brand">
          <span className="ms-mark" aria-hidden="true">
            S
          </span>
          Sebar Cuan
        </div>
        <div>
          <h1>Satu tempat untuk konten affiliate yang rapi dan terukur.</h1>
          <p>
            Cari produk, buat video vertikal, jadwalkan ke Instagram, Facebook,
            dan Threads, lalu lihat klik sampai komisi.
          </p>
        </div>
        <ul className="ms-points">
          <li>
            <iconify-icon icon="lucide:link" aria-hidden="true"></iconify-icon>
            Link pelacak per platform dengan subId
          </li>
          <li>
            <iconify-icon
              icon="lucide:calendar-clock"
              aria-hidden="true"
            ></iconify-icon>
            Publikasi terjadwal lewat API resmi
          </li>
          <li>
            <iconify-icon
              icon="lucide:badge-check"
              aria-hidden="true"
            ></iconify-icon>
            Disclosure affiliate otomatis di setiap konten
          </li>
        </ul>
      </section>

      <section className="ms-side">
        {sent ? (
          <div className="ms-form" role="status">
            <span
              className="ms-mark"
              style={{ background: "var(--ms-orange)" }}
              aria-hidden="true"
            >
              <iconify-icon icon="lucide:mail-check"></iconify-icon>
            </span>
            <h2>Cek email kamu</h2>
            <p className="ms-sub">
              Link masuk sudah dikirim ke{" "}
              <strong style={{ color: "var(--ms-ink)" }}>{email}</strong>. Link
              berlaku 15 menit.
            </p>
            <a className="ms-btn" href="#/beranda">
              Lanjut ke beranda (demo)
            </a>
            <button
              type="button"
              className="ms-btn ms-btn--light"
              onClick={() => setSent(false)}
            >
              Pakai email lain
            </button>
          </div>
        ) : (
          <form
            className="ms-form"
            onSubmit={submit}
            noValidate
            aria-labelledby="ms-title"
          >
            <div>
              <h2 id="ms-title">
                {mode === "masuk" ? "Masuk ke akunmu" : "Buat akun kreator"}
              </h2>
              <p className="ms-sub" style={{ marginTop: "4px" }}>
                Tanpa password, kami kirim link masuk ke email.
              </p>
            </div>
            <div
              className="ms-tabs"
              role="tablist"
              aria-label="Masuk atau daftar"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "masuk"}
                onClick={() => {
                  setMode("masuk");
                  setError("");
                }}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "daftar"}
                onClick={() => {
                  setMode("daftar");
                  setError("");
                }}
              >
                Daftar
              </button>
            </div>
            <a className="ms-btn ms-btn--light" href="#/beranda">
              <iconify-icon
                icon="logos:google-icon"
                aria-hidden="true"
              ></iconify-icon>
              Lanjut dengan Google
            </a>
            <div className="ms-or">atau dengan email</div>
            <label className="ms-field">
              Email
              <input
                className="ms-input"
                type="email"
                autoComplete="email"
                value={email}
                placeholder="nama@email.com"
                aria-invalid={error.includes("email") ? "true" : "false"}
                aria-describedby="ms-error"
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            {mode === "daftar" ? (
              <label className="ms-check">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(event) => setAgree(event.target.checked)}
                />
                <span>
                  Saya setuju dengan syarat layanan dan{" "}
                  <a className="ms-link" href="#/privasi">
                    kebijakan privasi
                  </a>
                  , termasuk kewajiban mencantumkan disclosure affiliate.
                </span>
              </label>
            ) : null}
            {error ? (
              <p id="ms-error" className="ms-error" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="ms-btn" disabled={busy}>
              {busy
                ? "Mengirim link…"
                : mode === "masuk"
                  ? "Kirim link masuk"
                  : "Daftar & kirim link"}
            </button>
            <p className="ms-note">
              Sebar Cuan adalah alat independen dan tidak berafiliasi dengan
              Shopee maupun Meta.
            </p>
          </form>
        )}
      </section>
    </div>
  );
}
