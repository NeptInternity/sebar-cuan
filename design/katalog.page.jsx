import { useMemo, useRef, useState } from "react";

export const css = `
.kt-filters { display:grid; grid-template-columns:minmax(220px,2fr) repeat(5, minmax(0,1fr)) auto; gap:10px; align-items:end; }
.kt-grid { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:16px; margin-top:16px; }
.kt-card { display:flex; min-width:0; flex-direction:column; padding:10px; border-radius:20px; background:var(--sc-card); }
.kt-thumb { position:relative; aspect-ratio:4 / 3; }
.kt-thumb__badges { position:absolute; inset:8px 8px auto 8px; display:flex; justify-content:space-between; gap:6px; }
.kt-thumb__src { position:absolute; right:8px; bottom:8px; padding:2px 6px; border-radius:6px; background:var(--sc-card); color:var(--sc-muted); font-size:10px; }
.kt-body { display:flex; flex:1; flex-direction:column; gap:6px; padding:12px 6px 6px; }
.kt-name { display:-webkit-box; min-height:38px; overflow:hidden; font-size:14px; font-weight:600; line-height:1.35; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
.kt-price { font-size:18px; font-weight:600; }
.kt-meta { display:flex; flex-wrap:wrap; gap:4px 10px; color:var(--sc-muted); font-size:12px; }
.kt-meta span { display:inline-flex; align-items:center; gap:3px; }
.kt-actions { display:grid; grid-template-columns:auto 1fr; gap:8px; margin-top:auto; padding-top:8px; }
.kt-save[aria-pressed="true"] { background:var(--sc-ink); color:var(--sc-on-dark); }
.kt-saved { display:grid; gap:12px; margin-top:16px; }
.kt-saved__item { display:grid; grid-template-columns:72px minmax(0,1.4fr) minmax(0,2fr) auto; gap:16px; align-items:center; padding:12px; border-radius:20px; background:var(--sc-card); }
.kt-saved__item .sc-thumb { width:72px; height:72px; }
.kt-saved__side { display:flex; flex-direction:column; align-items:flex-end; gap:8px; }
.kt-drawer-bg { position:fixed; inset:0; z-index:40; background:var(--sc-backdrop); }
.kt-drawer { position:fixed; top:12px; right:12px; bottom:12px; z-index:41; display:flex; width:min(420px, calc(100vw - 24px)); flex-direction:column; gap:16px; padding:20px; overflow-y:auto; border-radius:24px; background:var(--sc-card); box-shadow:var(--sc-shadow); }
.kt-drawer__head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
.kt-drawer__grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.kt-result { display:flex; flex-direction:column; gap:8px; }
.kt-link { display:flex; align-items:center; gap:8px; padding:8px 8px 8px 12px; border-radius:12px; background:var(--sc-card); }
.kt-link code { min-width:0; flex:1; overflow:hidden; font-size:12px; text-overflow:ellipsis; white-space:nowrap; }
@media (max-width: 1180px) { .kt-filters { grid-template-columns:repeat(3, minmax(0,1fr)); } .kt-filters > :first-child { grid-column:1 / -1; } .kt-grid { grid-template-columns:repeat(3, minmax(0,1fr)); } }
@media (max-width: 760px) { .kt-filters { grid-template-columns:1fr 1fr; } .kt-grid { grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; } .kt-saved__item { grid-template-columns:56px minmax(0,1fr); } .kt-saved__item .sc-thumb { width:56px; height:56px; } .kt-saved__item > :nth-child(n+3) { grid-column:1 / -1; } .kt-saved__side { flex-direction:row; justify-content:space-between; align-items:center; } }
@media (max-width: 420px) { .kt-grid { grid-template-columns:minmax(0,1fr); } }
`;

const PRODUCTS = [
  {
    id: "p1",
    name: "Rice cooker mini 0,8 L anti lengket",
    price: 189000,
    rating: 4.9,
    sold: 3200,
    commission: 10,
    category: "Dapur",
    shop: "RumahNyaman Official",
    top: true,
  },
  {
    id: "p2",
    name: "Tumbler stainless 900 ml tahan panas 12 jam",
    price: 59900,
    rating: 4.8,
    sold: 12000,
    commission: 8,
    category: "Dapur",
    shop: "Botolku Store",
  },
  {
    id: "p3",
    name: "Rak sepatu lipat 5 susun tanpa baut",
    price: 74500,
    rating: 4.7,
    sold: 5100,
    commission: 12,
    category: "Rumah tangga",
    shop: "Rapi Rumah",
  },
  {
    id: "p4",
    name: "Lampu tidur sensor gerak isi ulang USB",
    price: 42000,
    rating: 4.8,
    sold: 8400,
    commission: 9,
    category: "Elektronik",
    shop: "TerangTerus",
  },
  {
    id: "p5",
    name: "Set pisau dapur 6 pcs dengan stand",
    price: 98000,
    rating: 4.9,
    sold: 2700,
    commission: 11,
    category: "Dapur",
    shop: "RumahNyaman Official",
    top: true,
  },
  {
    id: "p6",
    name: "Blender portabel USB 380 ml",
    price: 129000,
    rating: 4.6,
    sold: 6000,
    commission: 7,
    category: "Elektronik",
    shop: "GadgetDapur",
  },
  {
    id: "p7",
    name: "Kotak makan 3 sekat microwave safe",
    price: 35500,
    rating: 4.8,
    sold: 15000,
    commission: 6,
    category: "Dapur",
    shop: "Botolku Store",
  },
  {
    id: "p8",
    name: "Organizer kulkas transparan isi 4",
    price: 49900,
    rating: 4.7,
    sold: 4400,
    commission: 13,
    category: "Rumah tangga",
    shop: "Rapi Rumah",
  },
];
const rupiah = (value) => `Rp${value.toLocaleString("id-ID")}`;
const sold = (value) =>
  value >= 1000
    ? `${(value / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`
    : String(value);
const SORTS = {
  "Komisi tertinggi": (a, b) => b.commission - a.commission,
  Terlaris: (a, b) => b.sold - a.sold,
  "Harga termurah": (a, b) => a.price - b.price,
  "Harga termahal": (a, b) => b.price - a.price,
};

export default function Page() {
  const [tab, setTab] = useState("hasil");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("Semua kategori");
  const [maxPrice, setMaxPrice] = useState("Semua harga");
  const [minRating, setMinRating] = useState("4,5+");
  const [minCommission, setMinCommission] = useState("Semua komisi");
  const [sort, setSort] = useState("Komisi tertinggi");
  const [saved, setSaved] = useState({
    p1: {
      note: 'Bagus buat konten pagi, angle "masak nasi 15 menit".',
      bio: 12,
      show: true,
    },
    p3: { note: "", bio: 14, show: true },
    p5: { note: "Cocok dibundel sama talenan.", bio: 16, show: false },
  });
  const [drawer, setDrawer] = useState(null);
  const [generated, setGenerated] = useState(null);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const results = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const priceCap = {
      "Semua harga": Infinity,
      "< Rp50.000": 50000,
      "< Rp100.000": 100000,
      "< Rp200.000": 200000,
    }[maxPrice];
    const rating = { "Semua rating": 0, "4,5+": 4.5, "4,8+": 4.8 }[minRating];
    const comm = { "Semua komisi": 0, "≥ 8%": 8, "≥ 10%": 10 }[minCommission];
    return PRODUCTS.filter(
      (p) =>
        (!q || `${p.name} ${p.category} ${p.shop}`.toLowerCase().includes(q)) &&
        (category === "Semua kategori" || p.category === category) &&
        p.price < priceCap &&
        p.rating >= rating &&
        p.commission >= comm,
    ).sort(SORTS[sort]);
  }, [keyword, category, maxPrice, minRating, minCommission, sort]);

  const toggleSave = (product) =>
    setSaved((current) => {
      const next = { ...current };
      if (next[product.id]) {
        delete next[product.id];
        notify(
          `${product.name.split(" ").slice(0, 3).join(" ")} dihapus dari daftar pilihan`,
        );
      } else {
        next[product.id] = {
          note: "",
          bio: 17 + Object.keys(current).length,
          show: false,
        };
        notify("Disimpan ke daftar pilihan");
      }
      return next;
    });
  const openLink = (product) => {
    setDrawer(product);
    setGenerated(null);
  };
  const generate = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const code = `${drawer.id}${String(data.get("platform")).slice(0, 2).toLowerCase()}${Math.floor(Math.random() * 90 + 10)}`;
    setGenerated({
      short: `https://s.shopee.co.id/${code.toUpperCase()}x`,
      go: `sebarcuan.id/go/${code}`,
      subs: [
        data.get("platform"),
        data.get("content"),
        data.get("campaign"),
      ].filter(Boolean),
    });
  };
  const copy = (text) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    notify("Link disalin");
  };
  const savedList = PRODUCTS.filter((p) => saved[p.id]);

  return (
    <div data-node-id="katalog.page">
      <div className="sc-head">
        <div>
          <h1>Katalog produk</h1>
          <p>
            Cari produk lewat Shopee Affiliate Open API, simpan yang cocok, lalu
            buat link affiliate.
          </p>
        </div>
        <div className="sc-head__actions">
          <span className="sc-mode">
            <iconify-icon
              icon="lucide:database-zap"
              aria-hidden="true"
            ></iconify-icon>
            Hasil dari cache · 0,4 dtk
          </span>
          <div className="sc-tabs" role="tablist" aria-label="Tampilan katalog">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "hasil"}
              onClick={() => setTab("hasil")}
            >
              Hasil pencarian <span className="sc-count">{results.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "pilihan"}
              onClick={() => setTab("pilihan")}
            >
              Daftar pilihan{" "}
              <span className="sc-count">{savedList.length}</span>
            </button>
          </div>
        </div>
      </div>

      {tab === "hasil" ? (
        <>
          <form
            className="sc-card kt-filters"
            role="search"
            aria-label="Filter katalog"
            onSubmit={(event) => {
              event.preventDefault();
              notify(`Menampilkan ${results.length} produk`);
            }}
            data-node-id="katalog.filters"
          >
            <label className="sc-field">
              <span className="sc-field__label">Kata kunci</span>
              <span className="sc-search">
                <iconify-icon
                  icon="lucide:search"
                  aria-hidden="true"
                ></iconify-icon>
                <input
                  type="search"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="mis. tumbler, rak sepatu"
                />
              </span>
            </label>
            <label className="sc-field">
              <span className="sc-field__label">Kategori</span>
              <select
                className="sc-select"
                style={{ minHeight: "40px" }}
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {["Semua kategori", "Dapur", "Rumah tangga", "Elektronik"].map(
                  (o) => (
                    <option key={o}>{o}</option>
                  ),
                )}
              </select>
            </label>
            <label className="sc-field">
              <span className="sc-field__label">Harga</span>
              <select
                className="sc-select"
                style={{ minHeight: "40px" }}
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              >
                {[
                  "Semua harga",
                  "< Rp50.000",
                  "< Rp100.000",
                  "< Rp200.000",
                ].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label className="sc-field">
              <span className="sc-field__label">Rating</span>
              <select
                className="sc-select"
                style={{ minHeight: "40px" }}
                value={minRating}
                onChange={(event) => setMinRating(event.target.value)}
              >
                {["Semua rating", "4,5+", "4,8+"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label className="sc-field">
              <span className="sc-field__label">Komisi</span>
              <select
                className="sc-select"
                style={{ minHeight: "40px" }}
                value={minCommission}
                onChange={(event) => setMinCommission(event.target.value)}
              >
                {["Semua komisi", "≥ 8%", "≥ 10%"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label className="sc-field">
              <span className="sc-field__label">Urutkan</span>
              <select
                className="sc-select"
                style={{ minHeight: "40px" }}
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                {Object.keys(SORTS).map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="sc-btn sc-btn--dark">
              <iconify-icon
                icon="lucide:search"
                aria-hidden="true"
              ></iconify-icon>
              Cari
            </button>
          </form>

          {results.length ? (
            <ul
              className="kt-grid"
              aria-label="Hasil pencarian produk"
              data-node-id="katalog.results"
            >
              {results.map((p) => (
                <li key={p.id} className="kt-card">
                  <div className="sc-thumb kt-thumb">
                    <iconify-icon
                      icon="lucide:image"
                      aria-hidden="true"
                    ></iconify-icon>
                    <div className="kt-thumb__badges">
                      <span className="sc-chip sc-chip--dark">
                        Komisi {p.commission}%
                      </span>
                      {p.top ? (
                        <span
                          className="sc-chip"
                          style={{
                            background: "var(--sc-orange)",
                            color: "var(--sc-on-dark)",
                          }}
                        >
                          <iconify-icon
                            icon="lucide:trophy"
                            aria-hidden="true"
                          ></iconify-icon>
                          Terbaik
                        </span>
                      ) : null}
                    </div>
                    <span className="kt-thumb__src">Foto dari API</span>
                  </div>
                  <div className="kt-body">
                    <h2 className="kt-name" title={p.name}>
                      {p.name}
                    </h2>
                    <p className="kt-price sc-num">{rupiah(p.price)}</p>
                    <p className="kt-meta">
                      <span>
                        <iconify-icon
                          icon="lucide:star"
                          aria-hidden="true"
                        ></iconify-icon>
                        {p.rating.toLocaleString("id-ID")}
                      </span>
                      <span>{sold(p.sold)} terjual</span>
                      <span className="sc-trunc" style={{ maxWidth: "100%" }}>
                        {p.shop}
                      </span>
                    </p>
                    <div className="kt-actions">
                      <button
                        type="button"
                        className="sc-btn sc-btn--light sc-btn--icon kt-save"
                        style={{ width: "40px", minHeight: "40px" }}
                        aria-pressed={Boolean(saved[p.id])}
                        aria-label={
                          saved[p.id]
                            ? `Hapus ${p.name} dari daftar pilihan`
                            : `Simpan ${p.name}`
                        }
                        onClick={() => toggleSave(p)}
                      >
                        <iconify-icon
                          icon={
                            saved[p.id]
                              ? "lucide:bookmark-check"
                              : "lucide:bookmark"
                          }
                          aria-hidden="true"
                        ></iconify-icon>
                      </button>
                      <button
                        type="button"
                        className="sc-btn sc-btn--dark"
                        onClick={() => openLink(p)}
                      >
                        <iconify-icon
                          icon="lucide:link-2"
                          aria-hidden="true"
                        ></iconify-icon>
                        Buat link
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="sc-card sc-empty" style={{ marginTop: "16px" }}>
              <p style={{ fontWeight: 600, color: "var(--sc-ink)" }}>
                Belum ada produk yang cocok
              </p>
              <p>
                Longgarkan filter harga, rating, atau komisi, lalu cari lagi.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="kt-saved" data-node-id="katalog.saved">
          {savedList.length ? (
            savedList.map((p) => (
              <article key={p.id} className="kt-saved__item">
                <div className="sc-thumb">
                  <iconify-icon
                    icon="lucide:image"
                    aria-hidden="true"
                  ></iconify-icon>
                </div>
                <div style={{ minWidth: 0 }}>
                  <h2
                    className="sc-trunc"
                    style={{ fontSize: "14px", fontWeight: 600 }}
                  >
                    {p.name}
                  </h2>
                  <p className="sc-caption sc-num">
                    {rupiah(p.price)} · komisi {p.commission}% · {p.shop}
                  </p>
                  <p className="sc-row" style={{ marginTop: "6px" }}>
                    <span className="sc-chip sc-chip--dark sc-num">
                      No. {saved[p.id].bio} di bio
                    </span>
                    {p.top ? (
                      <span className="sc-chip sc-chip--accent">
                        Produk terbaik
                      </span>
                    ) : null}
                  </p>
                </div>
                <label className="sc-field">
                  <span className="sc-field__label">Catatan pribadi</span>
                  <textarea
                    className="sc-input"
                    style={{ minHeight: "56px" }}
                    value={saved[p.id].note}
                    placeholder="Ide angle konten, bundling, dll."
                    onChange={(event) =>
                      setSaved((current) => ({
                        ...current,
                        [p.id]: { ...current[p.id], note: event.target.value },
                      }))
                    }
                  ></textarea>
                </label>
                <div className="kt-saved__side">
                  <label className="sc-switch">
                    <input
                      type="checkbox"
                      checked={saved[p.id].show}
                      onChange={(event) =>
                        setSaved((current) => ({
                          ...current,
                          [p.id]: {
                            ...current[p.id],
                            show: event.target.checked,
                          },
                        }))
                      }
                    />
                    <span
                      className="sc-switch__track"
                      aria-hidden="true"
                    ></span>
                    Tampil di bio
                  </label>
                  <div className="sc-row">
                    <button
                      type="button"
                      className="sc-btn sc-btn--ghost sc-btn--sm"
                      onClick={() => toggleSave(p)}
                    >
                      Hapus
                    </button>
                    <button
                      type="button"
                      className="sc-btn sc-btn--dark sc-btn--sm"
                      onClick={() => openLink(p)}
                    >
                      Buat link
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="sc-card sc-empty">
              Daftar pilihan masih kosong. Simpan produk dari hasil pencarian.
            </div>
          )}
        </div>
      )}

      {drawer ? (
        <>
          <div
            className="kt-drawer-bg"
            onClick={() => setDrawer(null)}
            aria-hidden="true"
          ></div>
          <aside
            className="kt-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="kt-drawer-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") setDrawer(null);
            }}
          >
            <div className="kt-drawer__head">
              <div style={{ minWidth: 0 }}>
                <p className="sc-caption">Buat link affiliate</p>
                <h2
                  id="kt-drawer-title"
                  style={{
                    marginTop: "4px",
                    fontSize: "18px",
                    fontWeight: 600,
                  }}
                >
                  {drawer.name}
                </h2>
                <p className="sc-caption sc-num" style={{ marginTop: "4px" }}>
                  {rupiah(drawer.price)} · komisi {drawer.commission}%
                </p>
              </div>
              <button
                type="button"
                className="sc-btn sc-btn--light sc-btn--icon"
                aria-label="Tutup"
                autoFocus
                onClick={() => setDrawer(null)}
              >
                <iconify-icon icon="lucide:x" aria-hidden="true"></iconify-icon>
              </button>
            </div>
            <form
              className="sc-stack"
              style={{ gap: "12px" }}
              onSubmit={generate}
            >
              <p className="sc-caption">
                SubId dipakai untuk atribusi klik dan komisi. Maksimal 5 subId
                per link.
              </p>
              <div className="kt-drawer__grid">
                <label className="sc-field">
                  <span className="sc-field__label">subId 1 · Platform</span>
                  <select
                    name="platform"
                    className="sc-select"
                    style={{ minHeight: "40px" }}
                  >
                    {["instagram", "facebook", "threads", "bio"].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
                <label className="sc-field">
                  <span className="sc-field__label">subId 2 · ID konten</span>
                  <input
                    name="content"
                    className="sc-input"
                    defaultValue="reel-1012"
                  />
                </label>
                <label className="sc-field">
                  <span className="sc-field__label">subId 3 · Kampanye</span>
                  <input
                    name="campaign"
                    className="sc-input"
                    defaultValue="promo-1212"
                  />
                </label>
                <label className="sc-field">
                  <span className="sc-field__label">subId 4 · Opsional</span>
                  <input
                    name="extra"
                    className="sc-input"
                    placeholder="mis. variasi-a"
                  />
                </label>
              </div>
              <button type="submit" className="sc-btn sc-btn--dark">
                Buat short link
              </button>
            </form>
            {generated ? (
              <div className="sc-panel kt-result" role="status">
                <span className="sc-field__label">
                  Link pelacak (dipakai di caption & bio)
                </span>
                <div className="kt-link">
                  <code>{generated.go}</code>
                  <button
                    type="button"
                    className="sc-btn sc-btn--dark sc-btn--sm"
                    onClick={() => copy(generated.go)}
                  >
                    Salin
                  </button>
                </div>
                <span className="sc-field__label" style={{ marginTop: "4px" }}>
                  Short link Shopee
                </span>
                <div className="kt-link">
                  <code>{generated.short}</code>
                  <button
                    type="button"
                    className="sc-btn sc-btn--light sc-btn--sm"
                    onClick={() => copy(generated.short)}
                  >
                    Salin
                  </button>
                </div>
                <p className="sc-row" style={{ marginTop: "4px" }}>
                  {generated.subs.map((s) => (
                    <span key={s} className="sc-chip">
                      {s}
                    </span>
                  ))}
                </p>
                <a
                  className="sc-btn sc-btn--accent"
                  href="#/studio"
                  style={{ marginTop: "6px" }}
                >
                  <iconify-icon
                    icon="lucide:clapperboard"
                    aria-hidden="true"
                  ></iconify-icon>
                  Pakai di Studio Konten
                </a>
              </div>
            ) : null}
          </aside>
        </>
      ) : null}
      {toast ? (
        <div className="sc-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
