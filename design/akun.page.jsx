import { useRef, useState } from "react";

export const css = `
.ak-grid { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:16px; }
.ak-card { display:flex; flex-direction:column; gap:14px; }
.ak-card__top { display:flex; align-items:center; gap:12px; }
.ak-card__top .sc-plat { width:40px; height:40px; font-size:20px; }
.ak-dl { display:grid; grid-template-columns:auto 1fr; gap:6px 12px; font-size:12px; }
.ak-dl dt { color:var(--sc-muted); }
.ak-dl dd { margin:0; text-align:right; font-variant-numeric:tabular-nums; }
.ak-scopes { display:flex; flex-wrap:wrap; gap:4px; }
.ak-scopes code { padding:2px 6px; border-radius:6px; background:var(--sc-panel); font-size:10px; }
.ak-actions { display:flex; gap:6px; margin-top:auto; }
.ak-actions > * { flex:1; }
.ak-row { display:grid; grid-template-columns:minmax(0,1.2fr) minmax(0,1fr); gap:16px; margin-top:16px; align-items:start; }
.ak-form { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:14px; }
.ak-form .ak-wide { grid-column:1 / -1; }
.ak-secret { position:relative; }
.ak-secret .sc-input { padding-right:44px; }
.ak-secret button { position:absolute; top:50%; right:6px; display:grid; place-items:center; width:32px; height:32px; border:0; border-radius:8px; background:transparent; transform:translateY(-50%); }
.ak-notes { display:grid; gap:10px; margin-top:14px; }
.ak-note { display:flex; gap:10px; align-items:flex-start; padding:12px; border-radius:14px; background:var(--sc-panel); font-size:13px; }
.ak-note[data-tone="bad"] { background:var(--sc-red-bg); }
.ak-note[data-tone="warn"] { background:var(--sc-amber-bg); }
@media (max-width: 1180px) { .ak-grid { grid-template-columns:1fr 1fr; } .ak-row { grid-template-columns:minmax(0,1fr); } }
@media (max-width: 760px) { .ak-grid, .ak-form { grid-template-columns:minmax(0,1fr); } }
`;

const ACCOUNTS = [
  {
    id: "ig",
    name: "Instagram",
    icon: "mdi:instagram",
    handle: "@rinaracik",
    type: "Akun Professional (Creator)",
    status: "ok",
    expires: "1 Feb 2027",
    days: 53,
    scopes: [
      "instagram_business_basic",
      "instagram_business_content_publish",
      "instagram_business_manage_comments",
      "instagram_business_manage_messages",
    ],
  },
  {
    id: "fb",
    name: "Facebook Page",
    icon: "mdi:facebook",
    handle: "Racik Rumah Rina",
    type: "Facebook Page",
    status: "ok",
    expires: "Tanpa kedaluwarsa (Page token)",
    days: null,
    scopes: [
      "pages_manage_posts",
      "pages_read_engagement",
      "pages_manage_engagement",
      "pages_show_list",
    ],
  },
  {
    id: "th",
    name: "Threads",
    icon: "simple-icons:threads",
    handle: "@rinaracik",
    type: "Profil Threads",
    status: "bad",
    expires: "Kedaluwarsa 9 Des 2026",
    days: -1,
    scopes: [
      "threads_basic",
      "threads_content_publish",
      "threads_manage_replies",
      "threads_keyword_search",
    ],
  },
];

export default function Page() {
  const [accounts, setAccounts] = useState(ACCOUNTS);
  const [busy, setBusy] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [shopee, setShopee] = useState({
    appId: "18311420021",
    secret: "",
    state: "verified",
  });
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const reconnect = (account) => {
    setBusy(account.id);
    setTimeout(() => {
      setAccounts((current) =>
        current.map((a) =>
          a.id === account.id
            ? { ...a, status: "ok", expires: "8 Feb 2027", days: 60 }
            : a,
        ),
      );
      setBusy("");
      notify(`${account.name} terhubung kembali · token disimpan terenkripsi`);
    }, 900);
  };
  const saveShopee = (event) => {
    event.preventDefault();
    if (!/^\d{6,}$/.test(shopee.appId)) {
      setShopee((s) => ({ ...s, state: "invalid" }));
      return;
    }
    setShopee((s) => ({ ...s, state: "checking" }));
    setTimeout(() => {
      setShopee((s) => ({ ...s, secret: "", state: "verified" }));
      notify("Kredensial Shopee terverifikasi dan disimpan terenkripsi");
    }, 900);
  };

  return (
    <div data-node-id="akun.page">
      <div className="sc-head">
        <div>
          <h1>Akun terhubung</h1>
          <p>
            Koneksi lewat OAuth resmi. Token dan secret disimpan terenkripsi dan
            tidak pernah ditampilkan ulang.
          </p>
        </div>
        <span className="sc-mode">
          <iconify-icon
            icon="lucide:flask-conical"
            aria-hidden="true"
          ></iconify-icon>
          Mode mock · tanpa panggilan API asli
        </span>
      </div>

      <div className="ak-grid">
        {accounts.map((account) => (
          <section
            key={account.id}
            className="sc-card ak-card"
            aria-labelledby={`ak-${account.id}`}
            data-node-id={`akun.${account.id}`}
          >
            <div className="ak-card__top">
              <span className="sc-plat" data-p={account.id} aria-hidden="true">
                <iconify-icon icon={account.icon}></iconify-icon>
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h2 id={`ak-${account.id}`} className="sc-card__title">
                  {account.name}
                </h2>
                <p className="sc-caption sc-trunc">{account.handle}</p>
              </div>
              <span className="sc-status" data-tone={account.status}>
                {account.status === "ok" ? "Terhubung" : "Perlu login ulang"}
              </span>
            </div>
            <dl className="ak-dl">
              <dt>Jenis</dt>
              <dd>{account.type}</dd>
              <dt>Token</dt>
              <dd
                style={{
                  color: account.status === "bad" ? "var(--sc-red)" : undefined,
                }}
              >
                {account.expires}
              </dd>
              <dt>Refresh otomatis</dt>
              <dd>
                {account.days === null
                  ? "Tidak perlu"
                  : account.status === "ok"
                    ? "7 hari sebelum habis"
                    : "Gagal 9 Des, 21.14"}
              </dd>
            </dl>
            <div>
              <p className="sc-caption" style={{ marginBottom: "6px" }}>
                Izin yang diberikan
              </p>
              <div className="ak-scopes">
                {account.scopes.map((s) => (
                  <code key={s}>{s}</code>
                ))}
              </div>
            </div>
            <div className="ak-actions">
              {account.status === "bad" ? (
                <button
                  type="button"
                  className="sc-btn sc-btn--accent"
                  disabled={busy === account.id}
                  onClick={() => reconnect(account)}
                >
                  <iconify-icon
                    icon="lucide:log-in"
                    aria-hidden="true"
                  ></iconify-icon>
                  {busy === account.id ? "Mengalihkan…" : "Hubungkan ulang"}
                </button>
              ) : (
                <button
                  type="button"
                  className="sc-btn sc-btn--light"
                  disabled={busy === account.id}
                  onClick={() => reconnect(account)}
                >
                  <iconify-icon
                    icon="lucide:refresh-cw"
                    aria-hidden="true"
                  ></iconify-icon>
                  {busy === account.id ? "Memperbarui…" : "Perbarui token"}
                </button>
              )}
              <button
                type="button"
                className="sc-btn sc-btn--ghost"
                onClick={() =>
                  notify(
                    `Putuskan ${account.name}? Jadwal ke akun ini akan dijeda. (konfirmasi di aplikasi asli)`,
                  )
                }
              >
                Putuskan
              </button>
            </div>
          </section>
        ))}
      </div>

      <div className="ak-row">
        <section
          className="sc-card"
          aria-labelledby="ak-shopee"
          data-node-id="akun.shopee"
        >
          <div className="sc-card__head">
            <div className="sc-row" style={{ flexWrap: "nowrap" }}>
              <span className="sc-plat" data-p="sp" aria-hidden="true">
                <iconify-icon icon="lucide:shopping-bag"></iconify-icon>
              </span>
              <div>
                <h2 id="ak-shopee" className="sc-card__title">
                  Shopee Affiliate Open API
                </h2>
                <p className="sc-caption">
                  AppID dan Secret dari dashboard Shopee Affiliate milikmu.
                </p>
              </div>
            </div>
            <span
              className="sc-status"
              data-tone={
                shopee.state === "verified"
                  ? "ok"
                  : shopee.state === "checking"
                    ? "run"
                    : shopee.state === "invalid"
                      ? "bad"
                      : "wait"
              }
            >
              {
                {
                  verified: "Terverifikasi",
                  checking: "Memeriksa…",
                  invalid: "Tidak valid",
                  draft: "Belum disimpan",
                }[shopee.state]
              }
            </span>
          </div>
          <form className="ak-form" onSubmit={saveShopee} noValidate>
            <label className="sc-field">
              <span className="sc-field__label">AppID</span>
              <input
                className="sc-input"
                inputMode="numeric"
                value={shopee.appId}
                aria-invalid={shopee.state === "invalid"}
                aria-describedby="ak-appid-msg"
                onChange={(event) =>
                  setShopee((s) => ({
                    ...s,
                    appId: event.target.value,
                    state: "draft",
                  }))
                }
              />
              {shopee.state === "invalid" ? (
                <span id="ak-appid-msg" className="sc-field__error">
                  AppID berupa angka, minimal 6 digit.
                </span>
              ) : (
                <span id="ak-appid-msg" className="sc-field__hint">
                  Contoh: 18311420021
                </span>
              )}
            </label>
            <label className="sc-field">
              <span className="sc-field__label">Secret</span>
              <span className="ak-secret">
                <input
                  className="sc-input"
                  type={showSecret ? "text" : "password"}
                  autoComplete="off"
                  value={shopee.secret}
                  placeholder="•••••••••••• tersimpan"
                  onChange={(event) =>
                    setShopee((s) => ({
                      ...s,
                      secret: event.target.value,
                      state: "draft",
                    }))
                  }
                />
                <button
                  type="button"
                  aria-label={
                    showSecret ? "Sembunyikan secret" : "Tampilkan secret"
                  }
                  aria-pressed={showSecret}
                  onClick={() => setShowSecret((v) => !v)}
                >
                  <iconify-icon
                    icon={showSecret ? "lucide:eye-off" : "lucide:eye"}
                    aria-hidden="true"
                  ></iconify-icon>
                </button>
              </span>
              <span className="sc-field__hint">
                Kosongkan jika tidak ingin mengganti.
              </span>
            </label>
            <div className="ak-wide sc-lock">
              <iconify-icon
                icon="lucide:shield"
                aria-hidden="true"
              ></iconify-icon>
              <span>
                Disimpan terenkripsi di server, dipakai untuk menandatangani
                request GraphQL. Secret lama tidak pernah dikirim kembali ke
                browser.
              </span>
            </div>
            <div
              className="ak-wide sc-row"
              style={{ justifyContent: "space-between" }}
            >
              <span className="sc-caption">
                Terakhir diverifikasi 8 Des 2026, 10.22
              </span>
              <button
                type="submit"
                className="sc-btn sc-btn--dark"
                disabled={shopee.state === "checking"}
              >
                <iconify-icon
                  icon="lucide:badge-check"
                  aria-hidden="true"
                ></iconify-icon>
                Simpan & uji koneksi
              </button>
            </div>
          </form>
        </section>

        <section
          className="sc-card"
          aria-labelledby="ak-notes"
          data-node-id="akun.notifications"
        >
          <div className="sc-card__head">
            <h2 id="ak-notes" className="sc-card__title">
              Notifikasi akun
            </h2>
            <span className="sc-count">3</span>
          </div>
          <ul className="ak-notes">
            {accounts.find((a) => a.id === "th").status === "bad" ? (
              <li className="ak-note" data-tone="bad">
                <iconify-icon
                  icon="lucide:circle-alert"
                  aria-hidden="true"
                ></iconify-icon>
                <span>
                  <strong>Token Threads kedaluwarsa.</strong> 1 jadwal (10 Des,
                  21.00) akan gagal sampai akun dihubungkan ulang.
                </span>
              </li>
            ) : null}
            <li className="ak-note" data-tone="warn">
              <iconify-icon
                icon="lucide:gauge"
                aria-hidden="true"
              ></iconify-icon>
              <span>
                <strong>Kuota Instagram 4/25 hari ini.</strong> Dihitung per 24
                jam bergulir.
              </span>
            </li>
            <li className="ak-note">
              <iconify-icon
                icon="lucide:webhook"
                aria-hidden="true"
              ></iconify-icon>
              <span>
                <strong>Webhook Meta aktif.</strong> Event komentar terakhir
                diterima 09.42, signature valid.
              </span>
            </li>
          </ul>
        </section>
      </div>
      {toast ? (
        <div className="sc-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
