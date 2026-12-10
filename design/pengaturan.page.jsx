import { useRef, useState } from "react";

export const css = `
.pg-layout { display:grid; grid-template-columns:220px minmax(0,1fr); gap:16px; align-items:start; }
.pg-toc { position:sticky; top:16px; display:flex; flex-direction:column; gap:2px; padding:8px; }
.pg-toc a { display:flex; align-items:center; gap:8px; min-height:38px; padding:0 12px; border-radius:12px; color:var(--sc-ink); font-size:13px; text-decoration:none; }
.pg-toc a:hover { background:var(--sc-panel); }
.pg-toc a[aria-current="true"] { background:var(--sc-ink); color:var(--sc-on-dark); }
.pg-sections { display:flex; flex-direction:column; gap:16px; }
.pg-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-top:14px; }
.pg-grid .pg-wide { grid-column:1 / -1; }
.pg-prefix { display:flex; align-items:stretch; }
.pg-prefix span { display:flex; align-items:center; padding:0 10px; border-radius:12px 0 0 12px; background:var(--sc-panel); color:var(--sc-muted); font-size:13px; white-space:nowrap; }
.pg-prefix .sc-input { border-radius:0 12px 12px 0; }
.pg-limit { display:grid; grid-template-columns:minmax(0,1fr) 110px; gap:12px; align-items:center; padding:12px; border-radius:14px; background:var(--sc-panel); }
.pg-limit p { font-size:13px; font-weight:500; }
.pg-toggles { display:grid; gap:8px; margin-top:14px; }
.pg-toggle { display:flex; justify-content:space-between; gap:16px; align-items:center; padding:12px; border-radius:14px; background:var(--sc-panel); }
.pg-bar { position:sticky; bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px 12px 12px 18px; border-radius:999px; background:var(--sc-ink); color:var(--sc-on-dark); box-shadow:var(--sc-shadow); }
.pg-bar .sc-btn--light { background:var(--sc-card); }
.pg-danger { box-shadow:inset 0 0 0 1px var(--sc-red-bg); }
@media (max-width: 1180px) { .pg-layout { grid-template-columns:minmax(0,1fr); } .pg-toc { position:static; flex-direction:row; overflow-x:auto; } .pg-toc a { white-space:nowrap; } }
@media (max-width: 760px) { .pg-grid { grid-template-columns:minmax(0,1fr); } .pg-limit { grid-template-columns:minmax(0,1fr); } .pg-bar { border-radius:20px; flex-direction:column; align-items:stretch; } }
`;

const SECTIONS = [
  ["profil", "lucide:user", "Profil"],
  ["batas", "lucide:gauge", "Batas harian"],
  ["caption", "lucide:type", "Caption"],
  ["katalog", "lucide:shopping-bag", "Katalog"],
  ["data", "lucide:shield", "Data & akun"],
];
const DISCLOSURE =
  "#affiliate · Aku dapat komisi kecil kalau kamu beli lewat link ini, tanpa biaya tambahan.";

export default function Page() {
  const [active, setActive] = useState("profil");
  const [username, setUsername] = useState("rinaracik");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };
  const touch = () => setDirty(true);
  const usernameOk = /^[a-z0-9._]{3,24}$/.test(username);
  const save = () => {
    if (!usernameOk) {
      setActive("profil");
      notify("Periksa kembali username");
      return;
    }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setDirty(false);
      notify("Pengaturan disimpan");
    }, 700);
  };

  return (
    <div data-node-id="pengaturan.page" onChange={touch}>
      <div className="sc-head">
        <div>
          <h1>Pengaturan</h1>
          <p>
            Profil link-in-bio, batas otomasi, preferensi caption, dan katalog.
          </p>
        </div>
      </div>

      <div className="pg-layout">
        <nav className="sc-card pg-toc" aria-label="Bagian pengaturan">
          {SECTIONS.map(([id, icon, label]) => (
            <a
              key={id}
              href={`#pg-${id}`}
              aria-current={active === id ? "true" : undefined}
              onClick={(event) => {
                event.preventDefault();
                setActive(id);
                document
                  .getElementById(`pg-${id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <iconify-icon icon={icon} aria-hidden="true"></iconify-icon>
              {label}
            </a>
          ))}
        </nav>

        <div className="pg-sections">
          <section
            id="pg-profil"
            className="sc-card"
            aria-labelledby="pg-profil-t"
            data-node-id="pengaturan.profil"
          >
            <h2 id="pg-profil-t" className="sc-card__title">
              Profil
            </h2>
            <div className="pg-grid">
              <label className="sc-field">
                <span className="sc-field__label">Nama tampilan</span>
                <input className="sc-input" defaultValue="Rina Rahma" />
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Username link-in-bio</span>
                <span className="pg-prefix">
                  <span>sebarcuan.id/@</span>
                  <input
                    className="sc-input"
                    value={username}
                    aria-invalid={!usernameOk}
                    aria-describedby="pg-user-msg"
                    onChange={(event) =>
                      setUsername(event.target.value.toLowerCase())
                    }
                  />
                </span>
                {usernameOk ? (
                  <span id="pg-user-msg" className="sc-field__hint">
                    Tersedia. Mengganti username membuat link lama tidak
                    berlaku.
                  </span>
                ) : (
                  <span id="pg-user-msg" className="sc-field__error">
                    3–24 karakter: huruf kecil, angka, titik, atau garis bawah.
                  </span>
                )}
              </label>
              <label className="sc-field pg-wide">
                <span className="sc-field__label">Bio singkat</span>
                <textarea
                  className="sc-input"
                  style={{ minHeight: "72px" }}
                  defaultValue="Racikan rumah tangga hemat & barang dapur yang beneran aku pakai 🍳"
                ></textarea>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Zona waktu</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue="Asia/Jakarta (WIB)"
                >
                  {[
                    "Asia/Jakarta (WIB)",
                    "Asia/Makassar (WITA)",
                    "Asia/Jayapura (WIT)",
                  ].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Email notifikasi</span>
                <input
                  className="sc-input"
                  type="email"
                  defaultValue="rina@contoh.id"
                />
              </label>
            </div>
          </section>

          <section
            id="pg-batas"
            className="sc-card"
            aria-labelledby="pg-batas-t"
            data-node-id="pengaturan.batas"
          >
            <h2 id="pg-batas-t" className="sc-card__title">
              Batas harian
            </h2>
            <p className="sc-caption">
              Batas aplikasi selalu di bawah batas resmi platform agar akun
              tetap aman.
            </p>
            <div className="sc-stack" style={{ gap: "8px", marginTop: "14px" }}>
              {[
                ["Balasan komentar otomatis", "Semua platform", 200, 500],
                [
                  "Private reply Instagram",
                  "Satu kali per komentar, dalam 7 hari",
                  50,
                  100,
                ],
                [
                  "Balasan outbound Threads",
                  "Wajib persetujuan manual",
                  10,
                  10,
                ],
                [
                  "Post terjadwal Instagram",
                  "Batas resmi 25 per 24 jam",
                  20,
                  25,
                ],
              ].map(([label, hint, value, max]) => (
                <label key={label} className="pg-limit">
                  <span>
                    <p>{label}</p>
                    <span className="sc-caption">
                      {hint} · maks. {max}
                    </span>
                  </span>
                  <input
                    className="sc-input sc-num"
                    type="number"
                    min="0"
                    max={max}
                    defaultValue={value}
                    aria-label={`${label}, maksimal ${max}`}
                  />
                </label>
              ))}
            </div>
          </section>

          <section
            id="pg-caption"
            className="sc-card"
            aria-labelledby="pg-caption-t"
            data-node-id="pengaturan.caption"
          >
            <h2 id="pg-caption-t" className="sc-card__title">
              Preferensi caption
            </h2>
            <div className="pg-grid">
              <label className="sc-field">
                <span className="sc-field__label">Gaya bahasa</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue="Santai, sapaan “kak”"
                >
                  {[
                    "Santai, sapaan “kak”",
                    "Santai, sapaan “kamu”",
                    "Formal",
                  ].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Hashtag default</span>
                <input
                  className="sc-input"
                  defaultValue="#racikrumah #dapurhemat"
                />
              </label>
              <label className="sc-field pg-wide">
                <span className="sc-field__label">Pola CTA Instagram</span>
                <input
                  className="sc-input"
                  defaultValue="Cek no. {bio} di bio ya!"
                />
                <span className="sc-field__hint">
                  {"{bio}"} diganti nomor produk di link-in-bio.
                </span>
              </label>
              <div className="sc-lock pg-wide">
                <iconify-icon
                  icon="lucide:lock"
                  aria-hidden="true"
                ></iconify-icon>
                <span>
                  Disclosure wajib, ditambahkan ke setiap caption dan tidak bisa
                  dimatikan: “{DISCLOSURE}”
                </span>
              </div>
            </div>
            <div className="pg-toggles">
              <label className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>
                    Buat caption dengan AI
                  </strong>
                  <span className="sc-sub">
                    Jika AI tidak tersedia, template cadangan dipakai.
                  </span>
                </span>
                <span className="sc-switch">
                  <input type="checkbox" defaultChecked />
                  <span className="sc-switch__track" aria-hidden="true"></span>
                  <span className="sc-sr">Buat caption dengan AI</span>
                </span>
              </label>
              <label className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>
                    Label “Konten affiliate” di video
                  </strong>
                  <span className="sc-sub">
                    Teks kecil di pojok video hasil render.
                  </span>
                </span>
                <span className="sc-switch">
                  <input type="checkbox" defaultChecked />
                  <span className="sc-switch__track" aria-hidden="true"></span>
                  <span className="sc-sr">Label konten affiliate di video</span>
                </span>
              </label>
            </div>
          </section>

          <section
            id="pg-katalog"
            className="sc-card"
            aria-labelledby="pg-katalog-t"
            data-node-id="pengaturan.katalog"
          >
            <h2 id="pg-katalog-t" className="sc-card__title">
              Preferensi katalog
            </h2>
            <div className="pg-grid">
              <label className="sc-field">
                <span className="sc-field__label">Kategori favorit</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue="Rumah tangga"
                >
                  {["Rumah tangga", "Dapur", "Kecantikan", "Elektronik"].map(
                    (o) => (
                      <option key={o}>{o}</option>
                    ),
                  )}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Komisi minimal</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue="5%"
                >
                  {["Semua", "3%", "5%", "8%"].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Urutan default</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue="Komisi tertinggi"
                >
                  {["Komisi tertinggi", "Terlaris", "Harga termurah"].map(
                    (o) => (
                      <option key={o}>{o}</option>
                    ),
                  )}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">
                  Simpan cache hasil pencarian
                </span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue="6 jam"
                >
                  {["1 jam", "6 jam", "24 jam"].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section
            id="pg-data"
            className="sc-card pg-danger"
            aria-labelledby="pg-data-t"
            data-node-id="pengaturan.data"
          >
            <h2 id="pg-data-t" className="sc-card__title">
              Data & akun
            </h2>
            <div className="pg-toggles">
              <div className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>Ekspor data</strong>
                  <span className="sc-sub">
                    Link, konten, jadwal, dan log dalam format CSV.
                  </span>
                </span>
                <button
                  type="button"
                  className="sc-btn sc-btn--light sc-btn--sm"
                  onClick={() =>
                    notify("Ekspor disiapkan, link unduhan dikirim ke email")
                  }
                >
                  <iconify-icon
                    icon="lucide:download"
                    aria-hidden="true"
                  ></iconify-icon>
                  Ekspor
                </button>
              </div>
              <div className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>
                    Hapus akun & semua data
                  </strong>
                  <span className="sc-sub">
                    Token dicabut, data dihapus dalam 30 hari. Lihat kebijakan
                    privasi.
                  </span>
                </span>
                <a
                  className="sc-btn sc-btn--sm"
                  href="#/privasi"
                  style={{
                    background: "var(--sc-red-bg)",
                    color: "var(--sc-red)",
                  }}
                >
                  <iconify-icon
                    icon="lucide:trash-2"
                    aria-hidden="true"
                  ></iconify-icon>
                  Ajukan penghapusan
                </a>
              </div>
            </div>
          </section>

          {dirty ? (
            <div
              className="pg-bar"
              role="region"
              aria-label="Perubahan belum disimpan"
            >
              <span style={{ fontSize: "13px" }}>
                Ada perubahan yang belum disimpan.
              </span>
              <span className="sc-row">
                <button
                  type="button"
                  className="sc-btn sc-btn--light sc-btn--sm"
                  onClick={() => setDirty(false)}
                >
                  Nanti saja
                </button>
                <button
                  type="button"
                  className="sc-btn sc-btn--accent sc-btn--sm"
                  disabled={saving}
                  onClick={save}
                >
                  {saving ? "Menyimpan…" : "Simpan perubahan"}
                </button>
              </span>
            </div>
          ) : null}
        </div>
      </div>
      {toast ? (
        <div className="sc-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
