import { useMemo, useRef, useState } from "react";

export const css = `
.bt-grid { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:16px; }
.bt-span-2 { grid-column:span 2; }
.bt-delta-row { display:flex; align-items:center; gap:8px; margin-top:10px; }
.bt-actions { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:20px; }
.bt-accounts { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; margin-top:10px; }
.bt-acc { min-width:0; padding:10px; border-radius:12px; background:var(--sc-card); }
.bt-acc__top { display:flex; align-items:center; gap:6px; font-size:12px; font-weight:600; }
.bt-acc__ico { display:grid; place-items:center; width:20px; height:20px; border-radius:50%; background:var(--sc-ink); color:var(--sc-on-dark); font-size:11px; }
.bt-acc__name { margin-top:8px; overflow:hidden; font-size:13px; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
.bt-acc__exp { margin-top:2px; font-size:11px; color:var(--sc-muted); }
.bt-acc__status { display:inline-flex; align-items:center; gap:4px; margin-top:6px; font-size:11px; font-weight:600; }
.bt-ok { color:var(--sc-green); }
.bt-bad { color:var(--sc-red); }
.bt-stats { display:grid; grid-template-columns:1fr 1fr; gap:8px; padding:8px; border-radius:20px; background:var(--sc-card); }
.bt-stat { display:flex; min-width:0; min-height:150px; flex-direction:column; justify-content:space-between; padding:14px; border-radius:14px; background:var(--sc-panel); }
.bt-stat__head { display:flex; align-items:flex-start; justify-content:space-between; gap:8px; }
.bt-stat__head h2 { font-size:13px; font-weight:500; }
.bt-stat__ico { display:grid; place-items:center; width:28px; height:28px; border-radius:8px; background:var(--sc-card); font-size:14px; }
.bt-stat__value { font-size:30px; font-weight:600; letter-spacing:-0.02em; line-height:1; }
.bt-stat__foot { display:flex; align-items:center; gap:6px; margin-top:8px; font-size:11px; color:var(--sc-muted); }
.bt-stat--accent { background:var(--sc-orange); color:var(--sc-on-dark); }
.bt-stat--accent .bt-stat__ico { background:var(--sc-glass); color:var(--sc-on-dark); }
.bt-stat--accent .bt-stat__foot { color:var(--sc-on-dark); }
.bt-stat--accent .sc-delta--up { background:var(--sc-glass); color:var(--sc-on-dark); }
.bt-chart { margin-top:16px; }
.bt-chart__head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; font-size:12px; font-weight:600; }
.bt-legend { display:flex; gap:12px; font-weight:400; color:var(--sc-muted); font-size:11px; }
.bt-legend span { display:inline-flex; align-items:center; gap:5px; }
.bt-legend i { width:10px; height:10px; border-radius:2px; }
.bt-plot { display:grid; grid-template-columns:30px minmax(0,1fr); gap:6px; height:190px; margin-top:14px; }
.bt-yaxis { display:flex; flex-direction:column-reverse; justify-content:space-between; padding-bottom:20px; font-size:10px; color:var(--sc-soft); text-align:right; }
.bt-bars { display:grid; grid-template-columns:repeat(8, minmax(0,1fr)); gap:8px; align-items:end; padding-bottom:20px; }
.bt-bar { position:relative; display:flex; height:100%; flex-direction:column; justify-content:flex-end; align-items:center; }
.bt-bar__stack { display:flex; width:100%; max-width:30px; flex-direction:column; gap:2px; }
.bt-bar__stack > span { display:block; border-radius:6px; }
.bt-bar__label { position:absolute; bottom:-20px; font-size:10px; color:var(--sc-muted); }
.bt-meter-foot { display:flex; justify-content:space-between; gap:8px; margin-top:10px; font-size:12px; }
.bt-bio { position:relative; display:flex; gap:10px; margin:14px -20px -20px; padding:0 20px 20px; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:thin; }
.bt-bio__item { display:flex; flex:0 0 170px; min-height:150px; flex-direction:column; justify-content:space-between; padding:12px; border-radius:14px; background:var(--sc-panel); scroll-snap-align:start; }
.bt-bio__item--dark { background:var(--sc-ink); color:var(--sc-on-dark); }
.bt-bio__item--accent { background:var(--sc-orange); color:var(--sc-on-dark); }
.bt-bio__tag { align-self:flex-start; padding:3px 8px; border-radius:999px; background:var(--sc-card); color:var(--sc-ink); font-size:10px; font-weight:600; }
.bt-bio__no { font-size:26px; font-weight:600; line-height:1; }
.bt-bio__name { margin-top:6px; overflow:hidden; font-size:12px; text-overflow:ellipsis; white-space:nowrap; }
.bt-bio__meta { display:flex; justify-content:space-between; margin-top:4px; font-size:11px; opacity:0.85; }
.bt-bio__add { display:flex; flex:0 0 120px; flex-direction:column; align-items:center; justify-content:center; gap:6px; border:1px dashed var(--sc-dash); border-radius:14px; color:var(--sc-muted); font-size:12px; text-decoration:none; scroll-snap-align:start; }
.bt-tools { display:flex; align-items:center; gap:8px; }
.bt-tools .sc-search { width:220px; }
.bt-table { min-width:680px; }
.bt-table tr[data-selected="true"] { background:var(--sc-row-hover); }
.bt-foot { display:flex; justify-content:space-between; gap:12px; margin-top:12px; font-size:12px; color:var(--sc-muted); }
.bt-foot a { color:var(--sc-ink); font-weight:600; text-underline-offset:3px; }
@media (max-width: 1180px) { .bt-grid { grid-template-columns:repeat(2, minmax(0,1fr)); } .bt-chart-card, .bt-span-2 { grid-column:span 2; } }
@media (max-width: 760px) { .bt-grid { grid-template-columns:minmax(0,1fr); } .bt-chart-card, .bt-span-2 { grid-column:auto; } .bt-tools { width:100%; } .bt-tools .sc-search { flex:1; width:auto; } }
@media (max-width: 420px) { .bt-accounts, .bt-stats { grid-template-columns:minmax(0,1fr); } }
`;

const ACCOUNTS = [
  {
    platform: "Instagram",
    icon: "mdi:instagram",
    name: "@rinaracik",
    exp: "Token s.d. 2 Feb 2027",
    ok: true,
  },
  {
    platform: "Facebook",
    icon: "mdi:facebook",
    name: "Racik Rumah Rina",
    exp: "Token s.d. 2 Feb 2027",
    ok: true,
  },
  {
    platform: "Threads",
    icon: "simple-icons:threads",
    name: "@rinaracik",
    exp: "Refresh gagal 9 Des",
    ok: false,
  },
];
const STATS = [
  {
    label: "Klik hari ini",
    icon: "lucide:mouse-pointer-click",
    value: "1.284",
    delta: 9,
    note: "vs kemarin",
    accent: true,
  },
  {
    label: "Order tervalidasi",
    icon: "lucide:shopping-bag",
    value: "37",
    delta: 4,
    note: "bulan ini",
  },
  {
    label: "Tayangan",
    icon: "lucide:eye",
    value: "48,2 rb",
    delta: -3,
    note: "minggu ini",
  },
  {
    label: "Post terjadwal",
    icon: "lucide:calendar-clock",
    value: "6",
    note: "hari ini · 3 platform",
  },
];
const MONTHS = [
  { m: "Mei", direct: 6.2, bio: 3.1 },
  { m: "Jun", direct: 7.4, bio: 3.6 },
  { m: "Jul", direct: 5.8, bio: 4.0 },
  { m: "Agu", direct: 8.1, bio: 4.4 },
  { m: "Sep", direct: 7.0, bio: 5.2 },
  { m: "Okt", direct: 9.6, bio: 5.0 },
  { m: "Nov", direct: 8.4, bio: 6.1 },
  { m: "Des", direct: 6.9, bio: 4.8 },
];
const MAX = 16;
const BIO = [
  {
    no: 12,
    name: "Rice cooker mini 0,8 L",
    price: "Rp189.000",
    clicks: 214,
    tag: "Produk terbaik",
    tone: "dark",
  },
  {
    no: 13,
    name: "Tumbler stainless 900 ml",
    price: "Rp59.900",
    clicks: 168,
    tag: "Tampil di bio",
    tone: "accent",
  },
  {
    no: 14,
    name: "Rak sepatu lipat 5 susun",
    price: "Rp74.500",
    clicks: 97,
    tag: "Tampil di bio",
    tone: "light",
  },
  {
    no: 15,
    name: "Lampu tidur sensor gerak",
    price: "Rp42.000",
    clicks: 61,
    tag: "Tampil di bio",
    tone: "light",
  },
];
const TONE = {
  Berhasil: "ok",
  Menunggu: "wait",
  Diproses: "run",
  Gagal: "bad",
};
const ROWS = [
  {
    id: "TGT-000318",
    title: "Review rice cooker mini",
    platform: "Instagram · Reels",
    p: "ig",
    icon: "mdi:instagram",
    status: "Berhasil",
    time: "10 Des 2026, 09.00",
  },
  {
    id: "TGT-000317",
    title: "Review rice cooker mini",
    platform: "Threads · Video",
    p: "th",
    icon: "simple-icons:threads",
    status: "Diproses",
    time: "10 Des 2026, 09.00",
  },
  {
    id: "TGT-000316",
    title: "Tumbler stainless 900 ml",
    platform: "Facebook Page · Reel",
    p: "fb",
    icon: "mdi:facebook",
    status: "Menunggu",
    time: "10 Des 2026, 19.30",
  },
  {
    id: "TGT-000315",
    title: "Rak sepatu lipat 5 susun",
    platform: "Instagram · Story",
    p: "ig",
    icon: "mdi:instagram",
    status: "Gagal",
    note: "Percobaan 3/3",
    time: "9 Des 2026, 20.00",
  },
  {
    id: "TGT-000314",
    title: "Lampu tidur sensor gerak",
    platform: "Threads · Teks",
    p: "th",
    icon: "simple-icons:threads",
    status: "Berhasil",
    time: "9 Des 2026, 12.15",
  },
  {
    id: "TGT-000313",
    title: "Set pisau dapur 6 pcs",
    platform: "Instagram · Carousel",
    p: "ig",
    icon: "mdi:instagram",
    status: "Berhasil",
    time: "8 Des 2026, 18.00",
  },
];

function Delta({ value }) {
  const up = value >= 0;
  return (
    <span className={`sc-delta ${up ? "sc-delta--up" : "sc-delta--down"}`}>
      <iconify-icon
        icon={up ? "lucide:arrow-up" : "lucide:arrow-down"}
        aria-hidden="true"
      ></iconify-icon>
      <span className="sc-sr">{up ? "naik " : "turun "}</span>
      {Math.abs(value)}%
    </span>
  );
}

export default function Page() {
  const [rows, setRows] = useState(ROWS);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [selected, setSelected] = useState(["TGT-000315"]);
  const [period, setPeriod] = useState("Des 2026");
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const visible = useMemo(
    () =>
      rows.filter((row) => {
        const q = query.trim().toLowerCase();
        return (
          (!q ||
            `${row.id} ${row.title} ${row.platform}`
              .toLowerCase()
              .includes(q)) &&
          (status === "Semua status" || row.status === status)
        );
      }),
    [rows, query, status],
  );
  const allChecked =
    visible.length > 0 && visible.every((row) => selected.includes(row.id));
  const toggleAll = () =>
    setSelected(
      allChecked
        ? selected.filter((id) => !visible.some((row) => row.id === id))
        : [...new Set([...selected, ...visible.map((row) => row.id)])],
    );
  const toggle = (id) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  const retry = (id) => {
    setRows((current) =>
      current.map((row) =>
        row.id === id
          ? { ...row, status: "Diproses", note: "Percobaan ulang manual" }
          : row,
      ),
    );
    notify(`${id} masuk antrean publikasi ulang`);
  };
  const nov = period !== "Des 2026";

  return (
    <div data-node-id="beranda.page">
      <div className="sc-head">
        <div>
          <h1>Selamat pagi, Rina</h1>
          <p>
            Ringkasan klik, komisi, dan jadwal posting kamu hari ini — Kamis, 10
            Desember 2026.
          </p>
        </div>
        <span className="sc-mode">
          <iconify-icon
            icon="lucide:flask-conical"
            aria-hidden="true"
          ></iconify-icon>
          Mode mock · data contoh
        </span>
      </div>

      <div className="bt-grid">
        <section
          className="sc-card"
          aria-labelledby="bt-commission"
          data-node-id="beranda.commission"
        >
          <div className="sc-card__head">
            <h2
              id="bt-commission"
              className="sc-label"
              style={{ fontWeight: 400 }}
            >
              Komisi bulan ini
            </h2>
            <label>
              <span className="sc-sr">Periode komisi</span>
              <select
                className="sc-select sc-select--pill"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
              >
                <option>Des 2026</option>
                <option>Nov 2026</option>
              </select>
            </label>
          </div>
          <p
            className="sc-big sc-num"
            style={{ marginTop: "8px", fontSize: "32px" }}
          >
            {nov ? "Rp3.107.250" : "Rp3.482.600"}
          </p>
          <div className="bt-delta-row">
            <Delta value={nov ? 8 : 12} />
            <span className="sc-caption">
              vs bulan lalu · dari conversion report
            </span>
          </div>
          <div className="bt-actions">
            <a className="sc-btn sc-btn--dark" href="#/katalog">
              <iconify-icon
                icon="lucide:search"
                aria-hidden="true"
              ></iconify-icon>
              Cari produk
            </a>
            <a className="sc-btn sc-btn--light" href="#/link">
              <iconify-icon
                icon="lucide:link-2"
                aria-hidden="true"
              ></iconify-icon>
              Buat link
            </a>
          </div>
          <div className="sc-panel" style={{ marginTop: "16px" }}>
            <span className="sc-caption">Akun terhubung · 3 platform</span>
            <ul className="bt-accounts">
              {ACCOUNTS.map((acc) => (
                <li key={acc.platform} className="bt-acc">
                  <div className="bt-acc__top">
                    <span className="bt-acc__ico" aria-hidden="true">
                      <iconify-icon icon={acc.icon}></iconify-icon>
                    </span>
                    {acc.platform}
                  </div>
                  <div className="bt-acc__name" title={acc.name}>
                    {acc.name}
                  </div>
                  <div className="bt-acc__exp">{acc.exp}</div>
                  <div
                    className={`bt-acc__status ${acc.ok ? "bt-ok" : "bt-bad"}`}
                  >
                    <iconify-icon
                      icon={
                        acc.ok ? "lucide:circle-check" : "lucide:triangle-alert"
                      }
                      aria-hidden="true"
                    ></iconify-icon>
                    {acc.ok ? (
                      "Aktif"
                    ) : (
                      <a href="#/akun" style={{ color: "inherit" }}>
                        Hubungkan ulang
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          className="bt-stats"
          aria-label="Statistik hari ini"
          data-node-id="beranda.stats"
        >
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className={`bt-stat ${stat.accent ? "bt-stat--accent" : ""}`}
            >
              <div className="bt-stat__head">
                <h2>{stat.label}</h2>
                <span className="bt-stat__ico" aria-hidden="true">
                  <iconify-icon icon={stat.icon}></iconify-icon>
                </span>
              </div>
              <div>
                <p className="bt-stat__value sc-num">{stat.value}</p>
                <p className="bt-stat__foot">
                  {typeof stat.delta === "number" ? (
                    <Delta value={stat.delta} />
                  ) : null}
                  {stat.note}
                </p>
              </div>
            </div>
          ))}
        </section>

        <section
          className="sc-card bt-chart-card"
          aria-labelledby="bt-clicks"
          data-node-id="beranda.chart"
        >
          <div className="sc-card__head">
            <h2 id="bt-clicks" className="sc-card__title">
              Klik link affiliate
            </h2>
            <a
              className="sc-caption"
              href="#/analitik"
              style={{ color: "var(--sc-ink)" }}
            >
              Analitik
            </a>
          </div>
          <p className="sc-caption" style={{ marginTop: "4px" }}>
            Klik per bulan dari redirect /go, Mei–Des 2026
          </p>
          <div className="sc-panel bt-chart">
            <div className="bt-chart__head">
              <span>Sumber klik</span>
              <span className="bt-legend">
                <span>
                  <i className="sc-hatch" aria-hidden="true"></i>Link-in-bio
                </span>
                <span>
                  <i className="sc-solid" aria-hidden="true"></i>Link langsung
                </span>
              </span>
            </div>
            <div className="bt-plot">
              <div className="bt-yaxis" aria-hidden="true">
                {[0, 4, 8, 12, 16].map((v) => (
                  <span key={v}>{v ? `${v}rb` : "0"}</span>
                ))}
              </div>
              <ol className="bt-bars">
                {MONTHS.map((row) => (
                  <li key={row.m} className="bt-bar">
                    <span
                      className="bt-bar__stack"
                      title={`${row.m}: link-in-bio ${row.bio} rb, link langsung ${row.direct} rb`}
                    >
                      <span
                        className="sc-hatch"
                        style={{ height: `${(row.bio / MAX) * 150}px` }}
                      ></span>
                      <span
                        className="sc-solid"
                        style={{ height: `${(row.direct / MAX) * 150}px` }}
                      ></span>
                    </span>
                    <span className="bt-bar__label" aria-hidden="true">
                      {row.m}
                    </span>
                    <span className="sc-sr">
                      {row.m}: link-in-bio {row.bio} ribu klik, link langsung{" "}
                      {row.direct} ribu klik
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <div className="sc-stack">
          <section
            className="sc-card"
            aria-labelledby="bt-limit"
            data-node-id="beranda.limit"
          >
            <div className="sc-card__head">
              <h2 id="bt-limit" className="sc-card__title">
                Batas harian balasan otomatis
              </h2>
            </div>
            <div
              className="sc-meter"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={200}
              aria-valuenow={64}
              aria-label="Balasan otomatis terkirim hari ini"
              style={{ marginTop: "16px", height: "14px" }}
            >
              <span style={{ width: "32%" }}></span>
            </div>
            <div className="bt-meter-foot">
              <span>
                <strong className="sc-num">64</strong>{" "}
                <span className="sc-caption">terkirim dari</span>
              </span>
              <strong className="sc-num">200 / hari</strong>
            </div>
          </section>

          <section
            className="sc-card"
            aria-labelledby="bt-bio"
            data-node-id="beranda.bio"
          >
            <div className="sc-card__head">
              <h2
                id="bt-bio"
                className="sc-card__title"
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <iconify-icon
                  icon="lucide:list-ordered"
                  aria-hidden="true"
                ></iconify-icon>
                Link-in-bio
              </h2>
              <a className="sc-btn sc-btn--light sc-btn--sm" href="#/bio">
                <iconify-icon
                  icon="lucide:external-link"
                  aria-hidden="true"
                ></iconify-icon>
                Lihat halaman
              </a>
            </div>
            <ul className="bt-bio" aria-label="Produk di halaman link-in-bio">
              {BIO.map((item) => (
                <li
                  key={item.no}
                  className={`bt-bio__item ${item.tone === "dark" ? "bt-bio__item--dark" : ""} ${item.tone === "accent" ? "bt-bio__item--accent" : ""}`}
                >
                  <span className="bt-bio__tag">{item.tag}</span>
                  <div>
                    <div className="bt-bio__no sc-num">No. {item.no}</div>
                    <div className="bt-bio__name" title={item.name}>
                      {item.name}
                    </div>
                    <div className="bt-bio__meta sc-num">
                      <span>{item.price}</span>
                      <span>{item.clicks} klik</span>
                    </div>
                  </div>
                </li>
              ))}
              <li style={{ display: "flex" }}>
                <a className="bt-bio__add" href="#/katalog">
                  <iconify-icon
                    icon="lucide:plus"
                    aria-hidden="true"
                  ></iconify-icon>
                  Tambah produk
                </a>
              </li>
            </ul>
          </section>
        </div>

        <section
          className="sc-card bt-span-2"
          aria-labelledby="bt-publish"
          data-node-id="beranda.publish"
        >
          <div className="sc-card__head">
            <h2
              id="bt-publish"
              className="sc-card__title"
              style={{ fontSize: "18px" }}
            >
              Publikasi terbaru
            </h2>
            <div className="bt-tools">
              <label className="sc-search">
                <iconify-icon
                  icon="lucide:search"
                  aria-hidden="true"
                ></iconify-icon>
                <span className="sc-sr">Cari publikasi</span>
                <input
                  type="search"
                  placeholder="Cari konten atau ID"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <label>
                <span className="sc-sr">Filter status</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {[
                    "Semua status",
                    "Berhasil",
                    "Diproses",
                    "Menunggu",
                    "Gagal",
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="sc-table-wrap" style={{ marginTop: "16px" }}>
            <table className="sc-table bt-table">
              <thead>
                <tr>
                  <th scope="col" style={{ width: "40px" }}>
                    <input
                      type="checkbox"
                      aria-label="Pilih semua baris"
                      checked={allChecked}
                      onChange={toggleAll}
                    />
                  </th>
                  <th scope="col">ID target</th>
                  <th scope="col">Konten</th>
                  <th scope="col">Status</th>
                  <th scope="col">Jadwal</th>
                  <th scope="col">
                    <span className="sc-sr">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.length ? (
                  visible.map((row) => (
                    <tr
                      key={row.id}
                      data-selected={
                        selected.includes(row.id) ? "true" : "false"
                      }
                    >
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${row.id}`}
                          checked={selected.includes(row.id)}
                          onChange={() => toggle(row.id)}
                        />
                      </td>
                      <td className="sc-id">{row.id}</td>
                      <td>
                        <div
                          className="sc-row"
                          style={{ flexWrap: "nowrap", gap: "10px" }}
                        >
                          <span
                            className="sc-plat"
                            data-p={row.p}
                            aria-hidden="true"
                          >
                            <iconify-icon icon={row.icon}></iconify-icon>
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <span
                              className="sc-trunc"
                              style={{ maxWidth: "240px" }}
                            >
                              {row.title}
                            </span>
                            <span className="sc-sub">{row.platform}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className="sc-status"
                          data-tone={TONE[row.status]}
                        >
                          {row.status}
                        </span>
                        {row.note ? (
                          <span className="sc-sub">{row.note}</span>
                        ) : null}
                      </td>
                      <td
                        className="sc-num"
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--sc-muted)",
                        }}
                      >
                        {row.time}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {row.status === "Gagal" ? (
                          <button
                            type="button"
                            className="sc-btn sc-btn--dark sc-btn--sm"
                            onClick={() => retry(row.id)}
                          >
                            <iconify-icon
                              icon="lucide:rotate-cw"
                              aria-hidden="true"
                            ></iconify-icon>
                            Ulangi
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="sc-empty">
                      Tidak ada publikasi yang cocok. Coba kata kunci atau
                      status lain.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="bt-foot">
            <span>
              <strong className="sc-num" style={{ color: "var(--sc-ink)" }}>
                {selected.length}
              </strong>{" "}
              dipilih · {visible.length} dari {rows.length} target
            </span>
            <a href="#/kalender">Lihat kalender</a>
          </div>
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
