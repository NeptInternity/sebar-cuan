export const css = `
.sc-shell { --sc-bg:#e9e9e6; --sc-frame:#f4f4f1; --sc-card:#ffffff; --sc-panel:#f4f4f1; --sc-panel-hover:#e9e9e4; --sc-line:#e4e4df; --sc-dash:#c9c9c2; --sc-ink:#151515; --sc-ink-hover:#2c2c2c; --sc-on-dark:#ffffff; --sc-muted:#5f5f5a; --sc-soft:#74746e; --sc-orange:#cc4519; --sc-orange-soft:#f3b49b; --sc-orange-tint:#fde8df; --sc-green:#11703a; --sc-green-bg:#e3f4e8; --sc-red:#b8321a; --sc-red-bg:#fbe6e0; --sc-amber:#9a6200; --sc-amber-bg:#fbf0d9; --sc-blue-tint:#e3ebfb; --sc-gray-tint:#ececec; --sc-row-hover:#fafaf7; --sc-glass:rgb(255 255 255 / 20%); --sc-hatch-a:#e1e1dc; --sc-hatch-b:#f0f0ec; --sc-backdrop:rgb(21 21 21 / 35%); --sc-shadow:0 20px 50px rgb(0 0 0 / 18%);
  color-scheme: light; min-height:100vh; padding:20px; background:var(--sc-bg); color:var(--sc-ink); font-family:var(--font-body); font-size:14px; line-height:1.4; }
.sc-shell *, .sc-shell *::before, .sc-shell *::after { box-sizing:border-box; }
.sc-shell h1, .sc-shell h2, .sc-shell h3, .sc-shell p, .sc-shell ul, .sc-shell ol, .sc-shell dl, .sc-shell dd, .sc-shell figure { margin:0; }
.sc-shell ul, .sc-shell ol { padding:0; list-style:none; }
:where(.sc-shell) button { font:inherit; color:inherit; cursor:pointer; }
:where(.sc-shell) button:disabled { cursor:not-allowed; opacity:0.5; }
.sc-shell :focus-visible { outline:2px solid var(--sc-ink); outline-offset:2px; }
.sc-shell iconify-icon { display:inline-block; width:1em; height:1em; flex-shrink:0; }
.sc-sr { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
.sc-frame { max-width:1400px; margin:0 auto; padding:16px 20px 24px; border-radius:28px; background:var(--sc-frame); }

.sc-top { display:flex; align-items:center; justify-content:space-between; gap:16px; }
.sc-pill { display:flex; align-items:center; gap:4px; padding:6px; border-radius:999px; background:var(--sc-card); }
.sc-brand { gap:10px; padding:6px 16px 6px 6px; color:var(--sc-ink); font-weight:600; font-size:15px; text-decoration:none; white-space:nowrap; }
.sc-brand__mark { display:grid; place-items:center; width:32px; height:32px; border-radius:50%; background:var(--sc-orange); color:var(--sc-on-dark); font-size:15px; }
.sc-nav { position:relative; overflow-x:auto; scrollbar-width:none; }
.sc-nav a { display:block; padding:8px 16px; border-radius:999px; color:var(--sc-ink); text-decoration:none; font-size:13px; white-space:nowrap; transition:background-color 150ms ease; }
.sc-nav a:hover { background:var(--sc-panel); }
.sc-nav a[aria-current="page"] { background:var(--sc-ink); color:var(--sc-on-dark); }
.sc-right { display:flex; align-items:center; gap:10px; }
.sc-icon-btn { position:relative; display:grid; place-items:center; width:34px; height:34px; border:0; border-radius:50%; background:transparent; color:var(--sc-ink); font-size:17px; text-decoration:none; transition:background-color 150ms ease; }
.sc-icon-btn:hover { background:var(--sc-panel); }
.sc-icon-btn[aria-current="page"] { background:var(--sc-ink); color:var(--sc-on-dark); }
.sc-icon-btn__dot { position:absolute; top:6px; right:7px; width:8px; height:8px; border:2px solid var(--sc-card); border-radius:50%; background:var(--sc-orange); }
.sc-user { gap:10px; padding:6px 14px 6px 6px; border:0; }
.sc-avatar { display:grid; place-items:center; width:34px; height:34px; flex-shrink:0; border-radius:50%; background:var(--sc-ink); color:var(--sc-on-dark); font-size:12px; font-weight:600; }
.sc-user__text { display:flex; flex-direction:column; text-align:left; line-height:1.2; }
.sc-user__text strong { font-size:13px; font-weight:600; }
.sc-user__text span { font-size:11px; color:var(--sc-muted); }
.sc-body { display:grid; grid-template-columns:52px minmax(0,1fr); gap:20px; margin-top:20px; }
.sc-rail { display:flex; flex-direction:column; gap:12px; }
.sc-rail__group { display:flex; flex-direction:column; align-items:center; gap:6px; padding:8px 0; border-radius:999px; background:var(--sc-card); }
.sc-rail .sc-icon-btn { width:38px; height:38px; font-size:18px; }
.sc-main { min-width:0; }

.sc-head { display:flex; flex-wrap:wrap; align-items:flex-end; justify-content:space-between; gap:12px; margin-bottom:20px; }
.sc-head h1 { font-family:var(--font-display); font-size:30px; font-weight:600; letter-spacing:-0.02em; line-height:1.1; }
.sc-head p { margin-top:6px; color:var(--sc-muted); font-size:13px; }
.sc-head__actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.sc-mode { display:inline-flex; align-items:center; gap:6px; padding:6px 12px; border:1px dashed var(--sc-dash); border-radius:999px; color:var(--sc-muted); font-size:12px; }

.sc-card { min-width:0; padding:20px; border-radius:20px; background:var(--sc-card); }
.sc-card__head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; }
.sc-card__title { font-size:16px; font-weight:600; }
.sc-panel { padding:12px; border-radius:14px; background:var(--sc-panel); }
.sc-label { color:var(--sc-muted); font-size:13px; }
.sc-caption { color:var(--sc-muted); font-size:12px; }
.sc-num { font-variant-numeric:tabular-nums; }
.sc-stack { display:flex; min-width:0; flex-direction:column; gap:16px; }
.sc-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.sc-big { font-size:30px; font-weight:600; letter-spacing:-0.02em; line-height:1.1; }

.sc-btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:40px; padding:0 16px; border:0; border-radius:999px; font-size:13px; font-weight:500; text-decoration:none; white-space:nowrap; transition:background-color 150ms ease, transform 150ms ease; }
.sc-btn:active:not(:disabled) { transform:scale(0.98); }
.sc-btn--dark { background:var(--sc-ink); color:var(--sc-on-dark); }
.sc-btn--dark:hover:not(:disabled) { background:var(--sc-ink-hover); }
.sc-btn--light { background:var(--sc-panel); color:var(--sc-ink); }
.sc-btn--light:hover:not(:disabled) { background:var(--sc-panel-hover); }
.sc-btn--accent { background:var(--sc-orange); color:var(--sc-on-dark); }
.sc-btn--ghost { background:transparent; color:var(--sc-ink); box-shadow:inset 0 0 0 1px var(--sc-line); }
.sc-btn--ghost:hover:not(:disabled) { background:var(--sc-panel); }
.sc-btn--sm { min-height:32px; padding:0 12px; font-size:12px; }
.sc-btn--icon { width:32px; min-height:32px; padding:0; }

.sc-select { min-height:36px; padding:6px 30px 6px 12px; border:1px solid var(--sc-line); border-radius:12px; background:var(--sc-card) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23151515' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center; color:var(--sc-ink); font:inherit; font-size:13px; appearance:none; cursor:pointer; }
.sc-select--pill { min-height:30px; border-radius:999px; font-size:12px; }
.sc-input { width:100%; min-height:40px; padding:8px 12px; border:1px solid var(--sc-line); border-radius:12px; background:var(--sc-card); color:var(--sc-ink); font:inherit; font-size:13px; }
.sc-input:focus { border-color:var(--sc-ink); outline:0; }
textarea.sc-input { min-height:110px; resize:vertical; line-height:1.5; }
.sc-input[aria-invalid="true"] { border-color:var(--sc-red); }
.sc-field { display:flex; min-width:0; flex-direction:column; gap:6px; }
.sc-field__label { font-size:12px; font-weight:600; }
.sc-field__hint { color:var(--sc-muted); font-size:11px; }
.sc-field__error { color:var(--sc-red); font-size:11px; font-weight:600; }
.sc-search { position:relative; display:flex; align-items:center; gap:8px; min-width:0; padding:0 12px; border:1px solid var(--sc-line); border-radius:12px; background:var(--sc-card); color:var(--sc-soft); }
.sc-search input { width:100%; min-width:0; height:38px; border:0; outline:0; background:transparent; color:var(--sc-ink); font:inherit; font-size:13px; }
.sc-search:focus-within { border-color:var(--sc-ink); }

.sc-tabs { display:inline-flex; flex-wrap:wrap; gap:4px; padding:4px; border-radius:999px; background:var(--sc-card); }
.sc-tabs--panel { background:var(--sc-panel); }
.sc-tabs button { display:inline-flex; align-items:center; gap:6px; min-height:32px; padding:0 14px; border:0; border-radius:999px; background:transparent; font-size:13px; white-space:nowrap; transition:background-color 150ms ease; }
.sc-tabs button:hover { background:var(--sc-panel-hover); }
.sc-tabs button[aria-selected="true"], .sc-tabs button[aria-pressed="true"] { background:var(--sc-ink); color:var(--sc-on-dark); }
.sc-count { display:inline-grid; place-items:center; min-width:18px; height:18px; padding:0 5px; border-radius:999px; background:var(--sc-panel-hover); color:var(--sc-ink); font-size:11px; font-weight:600; }
.sc-tabs button[aria-selected="true"] .sc-count { background:var(--sc-glass); color:var(--sc-on-dark); }

.sc-chip { display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:999px; background:var(--sc-panel); color:var(--sc-ink); font-size:11px; font-weight:500; white-space:nowrap; }
.sc-chip--dark { background:var(--sc-ink); color:var(--sc-on-dark); }
.sc-chip--accent { background:var(--sc-orange-tint); color:var(--sc-red); }
.sc-chip--ok { background:var(--sc-green-bg); color:var(--sc-green); }
.sc-chip--bad { background:var(--sc-red-bg); color:var(--sc-red); }
.sc-chip--warn { background:var(--sc-amber-bg); color:var(--sc-amber); }
.sc-delta { display:inline-flex; align-items:center; gap:2px; padding:2px 7px; border-radius:6px; font-size:11px; font-weight:600; }
.sc-delta--up { background:var(--sc-green-bg); color:var(--sc-green); }
.sc-delta--down { background:var(--sc-red-bg); color:var(--sc-red); }
.sc-plat { display:inline-grid; place-items:center; width:26px; height:26px; flex-shrink:0; border-radius:8px; color:var(--sc-ink); font-size:14px; }
.sc-plat[data-p="ig"] { background:var(--sc-orange-tint); }
.sc-plat[data-p="fb"] { background:var(--sc-blue-tint); }
.sc-plat[data-p="th"] { background:var(--sc-gray-tint); }
.sc-plat[data-p="sp"] { background:var(--sc-ink); color:var(--sc-on-dark); }

.sc-status { display:inline-flex; align-items:center; gap:6px; white-space:nowrap; font-size:13px; }
.sc-status::before { content:""; width:7px; height:7px; border-radius:50%; background:currentColor; }
.sc-status[data-tone="ok"] { color:var(--sc-green); }
.sc-status[data-tone="wait"] { color:var(--sc-muted); }
.sc-status[data-tone="run"] { color:var(--sc-amber); }
.sc-status[data-tone="bad"] { color:var(--sc-red); }
.sc-status[data-tone="part"] { color:var(--sc-orange); }

.sc-table-wrap { position:relative; overflow-x:auto; border:1px solid var(--sc-line); border-radius:14px; }
.sc-table { width:100%; border-collapse:collapse; font-size:13px; }
.sc-table th { padding:11px 12px; background:var(--sc-panel); color:var(--sc-muted); font-size:12px; font-weight:500; text-align:left; white-space:nowrap; }
.sc-table td { padding:11px 12px; border-top:1px solid var(--sc-line); vertical-align:middle; }
.sc-table tbody tr { transition:background-color 150ms ease; }
.sc-table tbody tr:hover { background:var(--sc-row-hover); }
.sc-table input[type="checkbox"] { width:16px; height:16px; margin:0; accent-color:var(--sc-ink); cursor:pointer; }
.sc-id { font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:12px; white-space:nowrap; }
.sc-sub { display:block; color:var(--sc-muted); font-size:11px; }
.sc-trunc { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.sc-empty { padding:32px 12px; color:var(--sc-muted); text-align:center; }

.sc-switch { position:relative; display:inline-flex; align-items:center; gap:10px; cursor:pointer; font-size:13px; }
.sc-switch input { position:absolute; opacity:0; width:1px; height:1px; }
.sc-switch__track { position:relative; width:38px; height:22px; flex-shrink:0; border-radius:999px; background:var(--sc-dash); transition:background-color 150ms ease; }
.sc-switch__track::after { content:""; position:absolute; top:3px; left:3px; width:16px; height:16px; border-radius:50%; background:var(--sc-card); transition:transform 150ms ease; }
.sc-switch input:checked + .sc-switch__track { background:var(--sc-ink); }
.sc-switch input:checked + .sc-switch__track::after { transform:translateX(16px); }
.sc-switch input:focus-visible + .sc-switch__track { outline:2px solid var(--sc-ink); outline-offset:2px; }

.sc-meter { position:relative; height:12px; overflow:hidden; border-radius:999px; background:repeating-linear-gradient(135deg, var(--sc-hatch-a) 0 4px, var(--sc-hatch-b) 4px 8px); }
.sc-meter > span { position:absolute; inset:0 auto 0 0; border-radius:999px; background:var(--sc-orange); }
.sc-hatch { background:repeating-linear-gradient(135deg, var(--sc-orange) 0 4px, var(--sc-orange-soft) 4px 7px); }
.sc-solid { background:var(--sc-ink); }
.sc-lock { display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:10px; background:var(--sc-orange-tint); color:var(--sc-red); font-size:12px; font-weight:500; }
.sc-thumb { display:grid; place-items:center; border-radius:12px; background:repeating-linear-gradient(135deg, var(--sc-hatch-a) 0 6px, var(--sc-hatch-b) 6px 12px); color:var(--sc-soft); font-size:22px; }

.sc-toast { position:fixed; left:50%; bottom:24px; z-index:50; max-width:calc(100vw - 32px); padding:10px 16px; border-radius:999px; background:var(--sc-ink); color:var(--sc-on-dark); font-size:13px; transform:translateX(-50%); animation:sc-toast-in 200ms ease-out; }
@keyframes sc-toast-in { from { opacity:0; transform:translate(-50%, 8px); } to { opacity:1; transform:translate(-50%, 0); } }
@media (prefers-reduced-motion: reduce) { .sc-toast { animation:none; } .sc-shell * { transition:none !important; } }

@media (max-width: 1180px) {
  .sc-user__text { display:none; }
  .sc-nav a { padding:8px 12px; }
}
@media (max-width: 760px) {
  .sc-shell { padding:0; }
  .sc-frame { padding:12px; border-radius:0; }
  .sc-top { flex-wrap:wrap; }
  .sc-nav { order:3; width:100%; }
  .sc-body { grid-template-columns:minmax(0,1fr); }
  .sc-rail { display:none; }
  .sc-head h1 { font-size:24px; }
}
`;

const NAV = [
  { label: "Beranda", href: "#/beranda" },
  { label: "Katalog", href: "#/katalog" },
  { label: "Studio Konten", href: "#/studio" },
  { label: "Kalender", href: "#/kalender" },
  { label: "Engagement", href: "#/engagement" },
  { label: "Analitik", href: "#/analitik" },
];

const RAIL = [
  { icon: "lucide:link-2", label: "Link affiliate", href: "#/link" },
  { icon: "lucide:list-ordered", label: "Link-in-bio publik", href: "#/bio" },
  { icon: "lucide:history", label: "Riwayat & log", href: "#/riwayat" },
  { icon: "lucide:plug", label: "Akun terhubung", href: "#/akun" },
  { icon: "lucide:settings", label: "Pengaturan", href: "#/pengaturan" },
];

const RAIL_BOTTOM = [
  { icon: "lucide:shield-check", label: "Privasi & data", href: "#/privasi" },
  { icon: "lucide:log-out", label: "Keluar", href: "#/masuk" },
];

const isActive = (href, route) => href.slice(1) === route;

export default function Layout({ children, route }) {
  return (
    <div className="sc-shell" data-node-id="shell.root">
      <div className="sc-frame">
        <header className="sc-top" data-node-id="shell.topbar">
          <a className="sc-pill sc-brand" href="#/beranda">
            <span className="sc-brand__mark" aria-hidden="true">
              S
            </span>
            Sebar Cuan
          </a>
          <nav className="sc-pill sc-nav" aria-label="Navigasi utama">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href, route) ? "page" : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="sc-right">
            <div className="sc-pill">
              <a
                className="sc-icon-btn"
                href="#/katalog"
                aria-label="Cari produk"
              >
                <iconify-icon
                  icon="lucide:search"
                  aria-hidden="true"
                ></iconify-icon>
              </a>
              <a
                className="sc-icon-btn"
                href="#/akun"
                aria-label="Notifikasi, 2 belum dibaca"
              >
                <iconify-icon
                  icon="lucide:bell"
                  aria-hidden="true"
                ></iconify-icon>
                <span className="sc-icon-btn__dot" aria-hidden="true"></span>
              </a>
              <a
                className="sc-icon-btn"
                href="#/privasi"
                aria-label="Bantuan dan privasi"
              >
                <iconify-icon
                  icon="lucide:circle-help"
                  aria-hidden="true"
                ></iconify-icon>
              </a>
            </div>
            <a
              className="sc-pill sc-user"
              href="#/pengaturan"
              aria-label="Pengaturan akun Rina Rahma"
              style={{ color: "var(--sc-ink)", textDecoration: "none" }}
            >
              <span className="sc-avatar" aria-hidden="true">
                RR
              </span>
              <span className="sc-user__text">
                <strong>Rina Rahma</strong>
                <span>sebarcuan.id/@rinaracik</span>
              </span>
              <iconify-icon
                icon="lucide:chevron-right"
                aria-hidden="true"
              ></iconify-icon>
            </a>
          </div>
        </header>
        <div className="sc-body">
          <nav
            className="sc-rail"
            aria-label="Alat cepat"
            data-node-id="shell.rail"
          >
            <div className="sc-rail__group">
              {RAIL.map((item) => (
                <a
                  key={item.href}
                  className="sc-icon-btn"
                  href={item.href}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={isActive(item.href, route) ? "page" : undefined}
                >
                  <iconify-icon
                    icon={item.icon}
                    aria-hidden="true"
                  ></iconify-icon>
                </a>
              ))}
            </div>
            <div className="sc-rail__group">
              {RAIL_BOTTOM.map((item) => (
                <a
                  key={item.href}
                  className="sc-icon-btn"
                  href={item.href}
                  aria-label={item.label}
                  title={item.label}
                >
                  <iconify-icon
                    icon={item.icon}
                    aria-hidden="true"
                  ></iconify-icon>
                </a>
              ))}
            </div>
          </nav>
          <main className="sc-main" data-node-id="shell.main">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
