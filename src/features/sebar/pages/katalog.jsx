"use client";
/* Ported from design/katalog.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/katalog.css";
import { useEffect, useRef, useState } from "react";
import { api, rupiah } from "../api";

const sold = (value) =>
  value >= 1000
    ? `${(value / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`
    : String(value);
const SORTS = {
  "Komisi tertinggi": "commission",
  Terlaris: "sales",
  "Harga termurah": "price_asc",
  "Harga termahal": "price_desc",
};
const PRICES = {
  "Semua harga": "",
  "< Rp50.000": 50000,
  "< Rp100.000": 100000,
  "< Rp200.000": 200000,
};
const RATINGS = { "Semua rating": "", "4,5+": 4.5, "4,8+": 4.8 };
const COMMISSIONS = { "Semua komisi": "", "≥ 8%": 8, "≥ 10%": 10 };
const Thumb = ({ src }) =>
  src ? (
    <img
      src={src}
      alt=""
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        borderRadius: "inherit",
      }}
    />
  ) : (
    <Icon icon="lucide:image" aria-hidden="true" />
  );

export default function Page() {
  const [tab, setTab] = useState("hasil");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("Semua kategori");
  const [maxPrice, setMaxPrice] = useState("Semua harga");
  const [minRating, setMinRating] = useState("4,5+");
  const [minCommission, setMinCommission] = useState("Semua komisi");
  const [sort, setSort] = useState("Komisi tertinggi");
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedList, setSavedList] = useState([]);
  const [drawer, setDrawer] = useState(null);
  const [generated, setGenerated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const search = () => {
    const params = new URLSearchParams({ sort: SORTS[sort], limit: "24" });
    if (keyword.trim()) params.set("q", keyword.trim());
    if (category !== "Semua kategori") params.set("category", category);
    for (const [key, value] of [
      ["maxPrice", PRICES[maxPrice]],
      ["minRating", RATINGS[minRating]],
      ["minCommission", COMMISSIONS[minCommission]],
    ])
      if (value !== "") params.set(key, String(value));
    const started = performance.now();
    // Promise chain, not await: state is only set in callbacks, so the mount effect may call it.
    return api(`/api/catalog/search?${params}`)
      .then((result) => {
        setResults(result.data);
        setMeta({
          ...result.meta,
          seconds: (performance.now() - started) / 1000,
        });
        if (result.meta.warning) notify(result.meta.warning);
      })
      .catch((error) => notify(error.message))
      .finally(() => setLoading(false));
  };
  const loadSaved = () =>
    api("/api/saved-products")
      .then((result) => setSavedList(result.data))
      .catch((error) => notify(error.message));
  // Load the first page and the saved list once, with the default filters.
  useEffect(() => {
    search();
    loadSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSave = async (product) => {
    const savedId = savedList.find(
      (item) => item.productId === product.productId,
    )?.id;
    try {
      if (savedId) {
        await api(`/api/saved-products/${savedId}`, { method: "DELETE" });
        notify(
          `${product.name.split(" ").slice(0, 3).join(" ")} dihapus dari daftar pilihan`,
        );
      } else {
        await api("/api/saved-products", {
          method: "POST",
          body: { productId: product.productId },
        });
        notify("Disimpan ke daftar pilihan");
      }
      await loadSaved();
    } catch (error) {
      notify(error.message);
    }
  };
  const updateSaved = async (item, changes) => {
    setSavedList((list) =>
      list.map((row) => (row.id === item.id ? { ...row, ...changes } : row)),
    );
    try {
      await api(`/api/saved-products/${item.id}`, {
        method: "PATCH",
        body: changes,
      });
    } catch (error) {
      notify(error.message);
      loadSaved();
    }
  };
  const openLink = (product) => {
    setDrawer(product);
    setGenerated(null);
  };
  const generate = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const campaign = String(data.get("campaign")).trim();
    setBusy(true);
    try {
      const { data: link } = await api("/api/links", {
        method: "POST",
        body: {
          productId: drawer.productId,
          platform: data.get("platform"),
          ...(campaign ? { campaign } : {}),
        },
      });
      setGenerated({
        short: link.shortUrl,
        go: link.goDisplay,
        subs: link.subIds,
      });
    } catch (error) {
      notify(error.message);
    }
    setBusy(false);
  };
  const copy = (text) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    notify("Link disalin");
  };
  const isSaved = (product) =>
    savedList.some((item) => item.productId === product.productId);
  const items = results.map((p) => ({ ...p, productId: p.id }));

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
          {meta ? (
            <span className="sc-mode">
              <Icon icon="lucide:database-zap" aria-hidden="true" />
              {meta.mode === "mock" ? "Mode uji · " : ""}
              {meta.cached ? "Hasil dari cache" : "Langsung dari Shopee"} ·{" "}
              {meta.seconds.toLocaleString("id-ID", {
                maximumFractionDigits: 1,
              })}{" "}
              dtk
            </span>
          ) : null}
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
              setLoading(true);
              search();
            }}
            data-node-id="katalog.filters"
          >
            <label className="sc-field">
              <span className="sc-field__label">Kata kunci</span>
              <span className="sc-search">
                <Icon icon="lucide:search" aria-hidden="true" />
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
                {["Semua kategori", ...(meta?.categories ?? [])].map((o) => (
                  <option key={o}>{o}</option>
                ))}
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
                {Object.keys(PRICES).map((o) => (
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
                {Object.keys(RATINGS).map((o) => (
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
                {Object.keys(COMMISSIONS).map((o) => (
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
            <button
              type="submit"
              className="sc-btn sc-btn--dark"
              disabled={loading}
            >
              <Icon icon="lucide:search" aria-hidden="true" />
              {loading ? "Mencari…" : "Cari"}
            </button>
          </form>

          {items.length ? (
            <ul
              className="kt-grid"
              aria-label="Hasil pencarian produk"
              data-node-id="katalog.results"
              aria-busy={loading}
            >
              {items.map((p) => (
                <li key={p.id} className="kt-card">
                  <div
                    className="sc-thumb kt-thumb"
                    style={{ position: "relative" }}
                  >
                    <Thumb src={p.imageUrl} />
                    <div className="kt-thumb__badges">
                      <span className="sc-chip sc-chip--dark">
                        Komisi {p.commissionRate}%
                      </span>
                    </div>
                  </div>
                  <div className="kt-body">
                    <h2 className="kt-name" title={p.name}>
                      {p.name}
                    </h2>
                    <p className="kt-price sc-num">{rupiah(p.price)}</p>
                    <p className="kt-meta">
                      <span>
                        <Icon icon="lucide:star" aria-hidden="true" />
                        {p.rating.toLocaleString("id-ID")}
                      </span>
                      <span>{sold(p.salesCount)} terjual</span>
                      <span className="sc-trunc" style={{ maxWidth: "100%" }}>
                        {p.shopName}
                      </span>
                    </p>
                    <div className="kt-actions">
                      <button
                        type="button"
                        className="sc-btn sc-btn--light sc-btn--icon kt-save"
                        style={{ width: "40px", minHeight: "40px" }}
                        aria-pressed={isSaved(p)}
                        aria-label={
                          isSaved(p)
                            ? `Hapus ${p.name} dari daftar pilihan`
                            : `Simpan ${p.name}`
                        }
                        onClick={() => toggleSave(p)}
                      >
                        <Icon
                          icon={
                            isSaved(p)
                              ? "lucide:bookmark-check"
                              : "lucide:bookmark"
                          }
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        className="sc-btn sc-btn--dark"
                        onClick={() => openLink(p)}
                      >
                        <Icon icon="lucide:link-2" aria-hidden="true" />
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
                {loading ? "Mencari produk…" : "Belum ada produk yang cocok"}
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
                <div className="sc-thumb" style={{ position: "relative" }}>
                  <Thumb src={p.imageUrl} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h2
                    className="sc-trunc"
                    style={{ fontSize: "14px", fontWeight: 600 }}
                  >
                    {p.name}
                  </h2>
                  <p className="sc-caption sc-num">
                    {rupiah(p.price)} · komisi {p.commissionRate}% ·{" "}
                    {p.shopName}
                  </p>
                  <p className="sc-row" style={{ marginTop: "6px" }}>
                    <span className="sc-chip sc-chip--dark sc-num">
                      No. {p.bioNumber} di bio
                    </span>
                    {p.isTopPerformer ? (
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
                    defaultValue={p.note}
                    placeholder="Ide angle konten, bundling, dll."
                    onBlur={(event) => {
                      if (event.target.value !== p.note)
                        updateSaved(p, { note: event.target.value });
                    }}
                  ></textarea>
                </label>
                <div className="kt-saved__side">
                  <label className="sc-switch">
                    <input
                      type="checkbox"
                      checked={p.showInBio}
                      onChange={(event) =>
                        updateSaved(p, { showInBio: event.target.checked })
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
                  {rupiah(drawer.price)} · komisi {drawer.commissionRate}%
                </p>
              </div>
              <button
                type="button"
                className="sc-btn sc-btn--light sc-btn--icon"
                aria-label="Tutup"
                autoFocus
                onClick={() => setDrawer(null)}
              >
                <Icon icon="lucide:x" aria-hidden="true" />
              </button>
            </div>
            <form
              className="sc-stack"
              style={{ gap: "12px" }}
              onSubmit={generate}
            >
              <p className="sc-caption">
                SubId dipakai untuk atribusi klik dan komisi. Kode link dan
                konten ditambahkan otomatis.
              </p>
              <div className="kt-drawer__grid">
                <label className="sc-field">
                  <span className="sc-field__label">subId · Platform</span>
                  <select
                    name="platform"
                    className="sc-select"
                    style={{ minHeight: "40px" }}
                  >
                    {["instagram", "facebook", "threads", "bio", "direct"].map(
                      (o) => (
                        <option key={o}>{o}</option>
                      ),
                    )}
                  </select>
                </label>
                <label className="sc-field">
                  <span className="sc-field__label">
                    subId · Kampanye (opsional)
                  </span>
                  <input
                    name="campaign"
                    className="sc-input"
                    placeholder="mis. promo1212"
                    pattern="[A-Za-z0-9]{0,30}"
                    title="Huruf dan angka saja, maksimal 30"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="sc-btn sc-btn--dark"
                disabled={busy}
              >
                {busy ? "Membuat link…" : "Buat short link"}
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
                  href="/studio"
                  style={{ marginTop: "6px" }}
                >
                  <Icon icon="lucide:clapperboard" aria-hidden="true" />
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
