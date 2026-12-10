import { useMemo, useRef, useState } from "react";

export const css = `
.lk-grid { display:grid; grid-template-columns:minmax(0,380px) minmax(0,1fr); gap:16px; align-items:start; }
.lk-subs { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.lk-preview { display:flex; flex-direction:column; gap:6px; }
.lk-preview code { display:block; overflow:hidden; padding:10px 12px; border-radius:10px; background:var(--sc-card); font-size:12px; text-overflow:ellipsis; white-space:nowrap; }
.lk-summary { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; margin-top:16px; }
.lk-summary div { padding:12px; border-radius:14px; background:var(--sc-panel); }
.lk-summary strong { display:block; margin-top:4px; font-size:22px; font-weight:600; }
.lk-table { min-width:820px; }
.lk-code { display:inline-flex; align-items:center; gap:6px; }
.lk-subchips { display:flex; flex-wrap:wrap; gap:4px; max-width:220px; }
.lk-tools { display:flex; flex-wrap:wrap; gap:8px; }
.lk-tools .sc-search { width:240px; }
@media (max-width: 1180px) { .lk-grid { grid-template-columns:minmax(0,1fr); } }
@media (max-width: 760px) { .lk-subs, .lk-summary { grid-template-columns:minmax(0,1fr); } .lk-tools, .lk-tools .sc-search { width:100%; } }
`;

const LINKS = [
  {
    code: "rc12ig",
    product: "Rice cooker mini 0,8 L",
    platform: "instagram",
    subs: ["instagram", "reel-1012", "promo-1212"],
    clicks: 2140,
    orders: 18,
    created: "2 Des 2026",
  },
  {
    code: "tb13th",
    product: "Tumbler stainless 900 ml",
    platform: "threads",
    subs: ["threads", "post-0412", "promo-1212"],
    clicks: 1688,
    orders: 11,
    created: "4 Des 2026",
  },
  {
    code: "rs14fb",
    product: "Rak sepatu lipat 5 susun",
    platform: "facebook",
    subs: ["facebook", "reel-0912"],
    clicks: 974,
    orders: 6,
    created: "6 Des 2026",
  },
  {
    code: "lt15bi",
    product: "Lampu tidur sensor gerak",
    platform: "bio",
    subs: ["bio", "no-15"],
    clicks: 612,
    orders: 2,
    created: "7 Des 2026",
  },
  {
    code: "pd16ig",
    product: "Set pisau dapur 6 pcs",
    platform: "instagram",
    subs: ["instagram", "carousel-0812", "gajian"],
    clicks: 433,
    orders: 0,
    created: "8 Des 2026",
  },
];
const PLAT = {
  instagram: ["ig", "mdi:instagram"],
  threads: ["th", "simple-icons:threads"],
  facebook: ["fb", "mdi:facebook"],
  bio: ["sp", "lucide:list-ordered"],
};
const isShopeeUrl = (value) =>
  /^https?:\/\/(www\.)?(shopee\.co\.id|s\.shopee\.co\.id)\//i.test(
    value.trim(),
  );

export default function Page() {
  const [links, setLinks] = useState(LINKS);
  const [url, setUrl] = useState(
    "https://shopee.co.id/product/123456/987654321",
  );
  const [subs, setSubs] = useState([
    "instagram",
    "reel-1012",
    "promo-1212",
    "",
    "",
  ]);
  const [touched, setTouched] = useState(false);
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("Semua platform");
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const invalid = touched && !isShopeeUrl(url);
  const nextCode = `ln${String(links.length + 17).padStart(2, "0")}${subs[0].slice(0, 2)}`;
  const visible = useMemo(
    () =>
      links.filter((link) => {
        const q = query.trim().toLowerCase();
        return (
          (!q ||
            `${link.code} ${link.product} ${link.subs.join(" ")}`
              .toLowerCase()
              .includes(q)) &&
          (platform === "Semua platform" || link.platform === platform)
        );
      }),
    [links, query, platform],
  );
  const totalClicks = links.reduce((sum, link) => sum + link.clicks, 0);
  const totalOrders = links.reduce((sum, link) => sum + link.orders, 0);

  const submit = (event) => {
    event.preventDefault();
    setTouched(true);
    if (!isShopeeUrl(url)) return;
    setLinks((current) => [
      {
        code: nextCode,
        product: "Produk dari URL tempelan",
        platform: subs[0],
        subs: subs.filter(Boolean),
        clicks: 0,
        orders: 0,
        created: "10 Des 2026",
      },
      ...current,
    ]);
    notify(`Link sebarcuan.id/go/${nextCode} dibuat`);
  };
  const copy = (text) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    notify(`${text} disalin`);
  };

  return (
    <div data-node-id="link.page">
      <div className="sc-head">
        <div>
          <h1>Link affiliate</h1>
          <p>
            Setiap link dibungkus jadi /go/[kode] di domain kamu, jadi klik
            tercatat sebelum diarahkan ke Shopee.
          </p>
        </div>
        <a className="sc-btn sc-btn--light" href="#/katalog">
          <iconify-icon
            icon="lucide:shopping-bag"
            aria-hidden="true"
          ></iconify-icon>
          Dari katalog
        </a>
      </div>

      <div className="lk-grid">
        <form
          className="sc-card sc-stack"
          onSubmit={submit}
          noValidate
          aria-labelledby="lk-new"
          data-node-id="link.form"
        >
          <h2 id="lk-new" className="sc-card__title">
            Buat dari URL Shopee
          </h2>
          <label className="sc-field">
            <span className="sc-field__label">URL produk Shopee</span>
            <input
              className="sc-input"
              type="url"
              value={url}
              aria-invalid={invalid}
              aria-describedby="lk-url-msg"
              onChange={(event) => setUrl(event.target.value)}
              onBlur={() => setTouched(true)}
              placeholder="https://shopee.co.id/..."
            />
            {invalid ? (
              <span id="lk-url-msg" className="sc-field__error">
                Tempel URL dari shopee.co.id atau s.shopee.co.id.
              </span>
            ) : (
              <span id="lk-url-msg" className="sc-field__hint">
                Short link dibuat lewat generateShortLink.
              </span>
            )}
          </label>
          <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
            <legend className="sc-field__label" style={{ marginBottom: "8px" }}>
              SubId (maks. 5)
            </legend>
            <div className="lk-subs">
              {["Platform", "ID konten", "Kampanye", "subId 4", "subId 5"].map(
                (label, index) => (
                  <label key={label} className="sc-field">
                    <span className="sc-field__hint">
                      {index + 1} · {label}
                    </span>
                    {index === 0 ? (
                      <select
                        className="sc-select"
                        style={{ minHeight: "40px" }}
                        value={subs[0]}
                        onChange={(event) =>
                          setSubs((current) => [
                            event.target.value,
                            ...current.slice(1),
                          ])
                        }
                      >
                        {["instagram", "facebook", "threads", "bio"].map(
                          (o) => (
                            <option key={o}>{o}</option>
                          ),
                        )}
                      </select>
                    ) : (
                      <input
                        className="sc-input"
                        value={subs[index]}
                        placeholder="opsional"
                        maxLength={50}
                        onChange={(event) =>
                          setSubs((current) =>
                            current.map((v, i) =>
                              i === index ? event.target.value : v,
                            ),
                          )
                        }
                      />
                    )}
                  </label>
                ),
              )}
            </div>
          </fieldset>
          <div className="sc-panel lk-preview">
            <span className="sc-field__label">Pratinjau link pelacak</span>
            <code>sebarcuan.id/go/{nextCode}</code>
            <span className="sc-caption">
              Redirect 302 ke Shopee, tetap jalan walau pencatatan klik gagal.
            </span>
          </div>
          <button type="submit" className="sc-btn sc-btn--dark">
            <iconify-icon
              icon="lucide:link-2"
              aria-hidden="true"
            ></iconify-icon>
            Buat link
          </button>
        </form>

        <section
          className="sc-card"
          aria-labelledby="lk-list"
          data-node-id="link.list"
        >
          <div className="sc-card__head">
            <h2
              id="lk-list"
              className="sc-card__title"
              style={{ fontSize: "18px" }}
            >
              Semua link
            </h2>
            <div className="lk-tools">
              <label className="sc-search">
                <iconify-icon
                  icon="lucide:search"
                  aria-hidden="true"
                ></iconify-icon>
                <span className="sc-sr">Cari link</span>
                <input
                  type="search"
                  placeholder="Kode, produk, atau subId"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <label>
                <span className="sc-sr">Filter platform</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  value={platform}
                  onChange={(event) => setPlatform(event.target.value)}
                >
                  {[
                    "Semua platform",
                    "instagram",
                    "facebook",
                    "threads",
                    "bio",
                  ].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="lk-summary">
            <div>
              <span className="sc-caption">Link aktif</span>
              <strong className="sc-num">{links.length}</strong>
            </div>
            <div>
              <span className="sc-caption">Total klik</span>
              <strong className="sc-num">
                {totalClicks.toLocaleString("id-ID")}
              </strong>
            </div>
            <div>
              <span className="sc-caption">Order teratribusi</span>
              <strong className="sc-num">{totalOrders}</strong>
            </div>
          </div>
          <div className="sc-table-wrap" style={{ marginTop: "16px" }}>
            <table className="sc-table lk-table">
              <thead>
                <tr>
                  <th scope="col">Kode /go</th>
                  <th scope="col">Produk</th>
                  <th scope="col">SubId</th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Klik
                  </th>
                  <th scope="col" style={{ textAlign: "right" }}>
                    Order
                  </th>
                  <th scope="col">Dibuat</th>
                  <th scope="col">
                    <span className="sc-sr">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.length ? (
                  visible.map((link) => (
                    <tr key={link.code}>
                      <td>
                        <span className="lk-code">
                          <span
                            className="sc-plat"
                            data-p={PLAT[link.platform][0]}
                            aria-hidden="true"
                          >
                            <iconify-icon
                              icon={PLAT[link.platform][1]}
                            ></iconify-icon>
                          </span>
                          <span className="sc-id">/go/{link.code}</span>
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "200px" }}
                        >
                          {link.product}
                        </span>
                      </td>
                      <td>
                        <span className="lk-subchips">
                          {link.subs.map((s) => (
                            <span key={s} className="sc-chip">
                              {s}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td className="sc-num" style={{ textAlign: "right" }}>
                        {link.clicks.toLocaleString("id-ID")}
                      </td>
                      <td className="sc-num" style={{ textAlign: "right" }}>
                        {link.orders}
                      </td>
                      <td
                        className="sc-num"
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--sc-muted)",
                        }}
                      >
                        {link.created}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="sc-btn sc-btn--light sc-btn--sm"
                          onClick={() => copy(`sebarcuan.id/go/${link.code}`)}
                        >
                          <iconify-icon
                            icon="lucide:copy"
                            aria-hidden="true"
                          ></iconify-icon>
                          Salin
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="sc-empty">
                      Tidak ada link yang cocok dengan filter ini.
                    </td>
                  </tr>
                )}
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
