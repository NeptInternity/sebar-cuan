import { useMemo, useRef, useState } from "react";

export const css = `
.an-filters { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:16px; }
.an-kpis { display:grid; grid-template-columns:repeat(5, minmax(0,1fr)); gap:12px; }
.an-kpi { display:flex; flex-direction:column; gap:8px; padding:16px; border-radius:20px; background:var(--sc-card); }
.an-kpi--accent { background:var(--sc-orange); color:var(--sc-on-dark); }
.an-kpi--accent .sc-caption { color:var(--sc-on-dark); }
.an-kpi--accent .sc-delta--up { background:var(--sc-glass); color:var(--sc-on-dark); }
.an-kpi strong { font-size:26px; font-weight:600; letter-spacing:-0.02em; line-height:1; }
.an-row { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,1fr); gap:16px; margin-top:16px; }
.an-chart { position:relative; display:grid; grid-template-columns:repeat(var(--n), minmax(0,1fr)); gap:3px; align-items:end; height:200px; margin-top:16px; padding-bottom:22px; border-bottom:1px solid var(--sc-line); }
.an-col { position:relative; display:flex; height:100%; flex-direction:column; justify-content:flex-end; align-items:center; gap:2px; }
.an-col > i { display:block; width:100%; max-width:18px; border-radius:4px 4px 2px 2px; }
.an-col > b { position:absolute; bottom:-20px; color:var(--sc-muted); font-size:10px; font-weight:400; }
.an-col:hover > i { filter:brightness(1.15); }
.an-plat { display:grid; gap:14px; margin-top:16px; }
.an-plat__row { display:grid; grid-template-columns:110px minmax(0,1fr) auto; gap:10px; align-items:center; font-size:13px; }
.an-bar { height:10px; overflow:hidden; border-radius:999px; background:var(--sc-panel); }
.an-bar span { display:block; height:100%; border-radius:999px; background:var(--sc-ink); }
.an-tables { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:16px; margin-top:16px; }
.an-table { min-width:520px; }
.an-rank { display:inline-grid; place-items:center; width:22px; height:22px; border-radius:50%; background:var(--sc-panel); font-size:11px; font-weight:600; }
.an-top { background:var(--sc-orange); color:var(--sc-on-dark); }
@media (max-width: 1180px) { .an-kpis { grid-template-columns:repeat(3, minmax(0,1fr)); } .an-row, .an-tables { grid-template-columns:minmax(0,1fr); } }
@media (max-width: 760px) { .an-kpis { grid-template-columns:1fr 1fr; } .an-col > b { display:none; } }
`;

const DAYS = [
  412, 380, 455, 520, 498, 610, 702, 488, 530, 575, 640, 590, 720, 812, 690,
  655, 730, 760, 845, 920, 780, 810, 870, 905, 1010, 1120, 980, 1050, 1190,
  1284,
];
const ORDERS = [
  2, 1, 3, 2, 3, 4, 5, 2, 3, 3, 4, 3, 5, 6, 4, 4, 5, 5, 6, 7, 5, 5, 6, 6, 7, 8,
  6, 7, 8, 9,
];
const PLATFORMS = [
  {
    name: "Instagram",
    p: "ig",
    icon: "mdi:instagram",
    clicks: 9820,
    orders: 61,
    commission: 1642300,
  },
  {
    name: "Link-in-bio",
    p: "sp",
    icon: "lucide:list-ordered",
    clicks: 6410,
    orders: 44,
    commission: 1118900,
  },
  {
    name: "Threads",
    p: "th",
    icon: "simple-icons:threads",
    clicks: 4380,
    orders: 21,
    commission: 486200,
  },
  {
    name: "Facebook Page",
    p: "fb",
    icon: "mdi:facebook",
    clicks: 2160,
    orders: 9,
    commission: 235200,
  },
];
const PRODUCTS = [
  {
    name: "Rice cooker mini 0,8 L",
    clicks: 6240,
    orders: 48,
    commission: 907200,
    top: true,
  },
  {
    name: "Tumbler stainless 900 ml",
    clicks: 5110,
    orders: 39,
    commission: 186900,
    top: false,
  },
  {
    name: "Set pisau dapur 6 pcs",
    clicks: 3380,
    orders: 22,
    commission: 237200,
    top: true,
  },
  {
    name: "Rak sepatu lipat 5 susun",
    clicks: 2970,
    orders: 15,
    commission: 134100,
    top: false,
  },
  {
    name: "Lampu tidur sensor gerak",
    clicks: 2050,
    orders: 8,
    commission: 30200,
    top: false,
  },
];
const CONTENT = [
  {
    title: "Review rice cooker mini",
    p: "ig",
    icon: "mdi:instagram",
    type: "Reels",
    views: 48200,
    clicks: 3120,
    commission: 512400,
  },
  {
    title: "Tumbler 12 jam tetap dingin",
    p: "th",
    icon: "simple-icons:threads",
    type: "Video",
    views: 21400,
    clicks: 1840,
    commission: 98400,
  },
  {
    title: "Set pisau dapur unboxing",
    p: "ig",
    icon: "mdi:instagram",
    type: "Carousel",
    views: 18900,
    clicks: 1310,
    commission: 154300,
  },
  {
    title: "Rak sepatu lipat 5 detik",
    p: "fb",
    icon: "mdi:facebook",
    type: "Reel",
    views: 12100,
    clicks: 640,
    commission: 61200,
  },
];
const rp = (value) => `Rp${value.toLocaleString("id-ID")}`;
const short = (value) =>
  value >= 1000
    ? `${(value / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`
    : String(value);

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
  const [period, setPeriod] = useState("30 hari");
  const [platform, setPlatform] = useState("Semua platform");
  const [product, setProduct] = useState("Semua produk");
  const [products, setProducts] = useState(PRODUCTS);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const days = period === "7 hari" ? 7 : 30;
  const series = DAYS.slice(-days);
  const orders = ORDERS.slice(-days);
  const max = Math.max(...series);
  const share =
    platform === "Semua platform"
      ? 1
      : (PLATFORMS.find((p) => p.name === platform)?.clicks || 0) /
        PLATFORMS.reduce((s, p) => s + p.clicks, 0);
  const kpi = useMemo(() => {
    const clicks = Math.round(series.reduce((s, v) => s + v, 0) * share);
    const ord = Math.round(orders.reduce((s, v) => s + v, 0) * share);
    return {
      clicks,
      views: Math.round(clicks * 6.4),
      ord,
      commission: Math.round(ord * 23600),
    };
  }, [series, orders, share]);
  const platMax = Math.max(...PLATFORMS.map((p) => p.clicks));

  return (
    <div data-node-id="analitik.page">
      <div className="sc-head">
        <div>
          <h1>Analitik</h1>
          <p>
            Klik dari redirect /go, tayangan dari insights platform, order dan
            komisi dari Shopee. Diatribusikan lewat subId.
          </p>
        </div>
        <span className="sc-mode">
          <iconify-icon
            icon="lucide:refresh-cw"
            aria-hidden="true"
          ></iconify-icon>
          Sinkron terakhir 10 Des, 06.00
        </span>
      </div>

      <div className="an-filters" role="group" aria-label="Filter analitik">
        <div className="sc-tabs" role="group" aria-label="Periode">
          {["7 hari", "30 hari"].map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={period === p}
              onClick={() => setPeriod(p)}
            >
              {p}
            </button>
          ))}
        </div>
        <label>
          <span className="sc-sr">Platform</span>
          <select
            className="sc-select"
            style={{ minHeight: "40px", borderRadius: "999px" }}
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
          >
            {["Semua platform", ...PLATFORMS.map((p) => p.name)].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sc-sr">Produk</span>
          <select
            className="sc-select"
            style={{ minHeight: "40px", borderRadius: "999px" }}
            value={product}
            onChange={(event) => setProduct(event.target.value)}
          >
            {["Semua produk", ...PRODUCTS.map((p) => p.name)].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sc-sr">Konten</span>
          <select
            className="sc-select"
            style={{ minHeight: "40px", borderRadius: "999px" }}
            defaultValue="Semua konten"
          >
            {["Semua konten", ...CONTENT.map((c) => c.title)].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="an-kpis" data-node-id="analitik.kpi">
        <div className="an-kpi an-kpi--accent">
          <span className="sc-caption">Klik</span>
          <strong className="sc-num">
            {kpi.clicks.toLocaleString("id-ID")}
          </strong>
          <span className="sc-row">
            <Delta value={14} />
            <span className="sc-caption">vs periode lalu</span>
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">Tayangan</span>
          <strong className="sc-num">{short(kpi.views)}</strong>
          <span className="sc-row">
            <Delta value={-3} />
            <span className="sc-caption">dari insights</span>
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">CTR klik/tayangan</span>
          <strong className="sc-num">15,6%</strong>
          <span className="sc-row">
            <Delta value={2} />
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">Order tervalidasi</span>
          <strong className="sc-num">{kpi.ord}</strong>
          <span className="sc-row">
            <Delta value={6} />
            <span className="sc-caption">validatedReport</span>
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">Komisi</span>
          <strong className="sc-num">{rp(kpi.commission)}</strong>
          <span className="sc-row">
            <Delta value={12} />
          </span>
        </div>
      </div>

      <div className="an-row">
        <section
          className="sc-card"
          aria-labelledby="an-daily"
          data-node-id="analitik.daily"
        >
          <div className="sc-card__head">
            <h2 id="an-daily" className="sc-card__title">
              Klik harian
            </h2>
            <span className="sc-caption">
              Arahkan kursor ke batang untuk melihat order
            </span>
          </div>
          <ol
            className="an-chart"
            style={{ "--n": series.length }}
            aria-label={`Klik harian ${period} terakhir`}
          >
            {series.map((value, index) => {
              const dayNo = 10 - (series.length - 1 - index);
              const label = dayNo > 0 ? `${dayNo} Des` : `${30 + dayNo} Nov`;
              return (
                <li
                  key={index}
                  className="an-col"
                  title={`${label}: ${value} klik, ${orders[index]} order`}
                >
                  <i
                    className={
                      index === series.length - 1 ? "sc-hatch" : "sc-solid"
                    }
                    style={{ height: `${(value / max) * 170}px` }}
                  ></i>
                  {index % (series.length > 10 ? 5 : 1) === 0 ||
                  index === series.length - 1 ? (
                    <b aria-hidden="true">{label}</b>
                  ) : null}
                  <span className="sc-sr">
                    {label}: {value} klik, {orders[index]} order
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <section
          className="sc-card"
          aria-labelledby="an-plat"
          data-node-id="analitik.platform"
        >
          <h2 id="an-plat" className="sc-card__title">
            Klik per sumber
          </h2>
          <ul className="an-plat">
            {PLATFORMS.map((p) => (
              <li key={p.name}>
                <div className="an-plat__row">
                  <span className="sc-row" style={{ flexWrap: "nowrap" }}>
                    <span className="sc-plat" data-p={p.p} aria-hidden="true">
                      <iconify-icon icon={p.icon}></iconify-icon>
                    </span>
                    <span className="sc-trunc">{p.name}</span>
                  </span>
                  <span className="an-bar" aria-hidden="true">
                    <span
                      style={{
                        width: `${(p.clicks / platMax) * 100}%`,
                        background:
                          platform === p.name ? "var(--sc-orange)" : undefined,
                      }}
                    ></span>
                  </span>
                  <span className="sc-num" style={{ fontWeight: 600 }}>
                    {p.clicks.toLocaleString("id-ID")}
                  </span>
                </div>
                <p
                  className="sc-caption sc-num"
                  style={{ paddingLeft: "120px" }}
                >
                  {p.orders} order · {rp(p.commission)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="an-tables">
        <section
          className="sc-card"
          aria-labelledby="an-products"
          data-node-id="analitik.products"
        >
          <div className="sc-card__head">
            <h2 id="an-products" className="sc-card__title">
              Produk terbaik
            </h2>
            <span className="sc-caption">Tanda terbaik tampil di katalog</span>
          </div>
          <div className="sc-table-wrap" style={{ marginTop: "12px" }}>
            <table className="sc-table an-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Produk</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Klik
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Order
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Komisi
                  </th>
                  <th scope="col">
                    <span className="sc-sr">Tandai</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {products
                  .filter(
                    (p) => product === "Semua produk" || p.name === product,
                  )
                  .map((p, index) => (
                    <tr key={p.name}>
                      <td>
                        <span
                          className={`an-rank ${index === 0 ? "an-top" : ""}`}
                        >
                          {index + 1}
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "180px" }}
                        >
                          {p.name}
                        </span>
                      </td>
                      <td className="sc-num" style={{ textAlign: "right" }}>
                        {p.clicks.toLocaleString("id-ID")}
                      </td>
                      <td className="sc-num" style={{ textAlign: "right" }}>
                        {p.orders}
                      </td>
                      <td className="sc-num" style={{ textAlign: "right" }}>
                        {rp(p.commission)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="sc-btn sc-btn--sm"
                          style={{
                            background: p.top
                              ? "var(--sc-orange-tint)"
                              : "var(--sc-panel)",
                            color: p.top ? "var(--sc-red)" : "var(--sc-ink)",
                          }}
                          aria-pressed={p.top}
                          onClick={() => {
                            setProducts((current) =>
                              current.map((x) =>
                                x.name === p.name ? { ...x, top: !x.top } : x,
                              ),
                            );
                            notify(
                              p.top
                                ? "Tanda terbaik dilepas"
                                : `${p.name} ditandai terbaik di katalog`,
                            );
                          }}
                        >
                          <iconify-icon
                            icon="lucide:trophy"
                            aria-hidden="true"
                          ></iconify-icon>
                          {p.top ? "Terbaik" : "Tandai"}
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          className="sc-card"
          aria-labelledby="an-content"
          data-node-id="analitik.content"
        >
          <div className="sc-card__head">
            <h2 id="an-content" className="sc-card__title">
              Konten terbaik
            </h2>
            <span className="sc-caption">Urut berdasarkan komisi</span>
          </div>
          <div className="sc-table-wrap" style={{ marginTop: "12px" }}>
            <table className="sc-table an-table">
              <thead>
                <tr>
                  <th scope="col">Konten</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Tayangan
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Klik
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    CTR
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Komisi
                  </th>
                </tr>
              </thead>
              <tbody>
                {CONTENT.filter(
                  (c) =>
                    platform === "Semua platform" ||
                    { ig: "Instagram", fb: "Facebook Page", th: "Threads" }[
                      c.p
                    ] === platform,
                ).map((c) => (
                  <tr key={c.title}>
                    <td>
                      <span
                        className="sc-row"
                        style={{ flexWrap: "nowrap", gap: "10px" }}
                      >
                        <span
                          className="sc-plat"
                          data-p={c.p}
                          aria-hidden="true"
                        >
                          <iconify-icon icon={c.icon}></iconify-icon>
                        </span>
                        <span style={{ minWidth: 0 }}>
                          <span
                            className="sc-trunc"
                            style={{ maxWidth: "170px" }}
                          >
                            {c.title}
                          </span>
                          <span className="sc-sub">{c.type}</span>
                        </span>
                      </span>
                    </td>
                    <td className="sc-num" style={{ textAlign: "right" }}>
                      {short(c.views)}
                    </td>
                    <td className="sc-num" style={{ textAlign: "right" }}>
                      {c.clicks.toLocaleString("id-ID")}
                    </td>
                    <td className="sc-num" style={{ textAlign: "right" }}>
                      {((c.clicks / c.views) * 100).toLocaleString("id-ID", {
                        maximumFractionDigits: 1,
                      })}
                      %
                    </td>
                    <td className="sc-num" style={{ textAlign: "right" }}>
                      {rp(c.commission)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
