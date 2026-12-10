"use client";
/* Ported from design/link.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/link.css";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";

const PLAT = {
  instagram: ["ig", "mdi:instagram"],
  threads: ["th", "simple-icons:threads"],
  facebook: ["fb", "mdi:facebook"],
  bio: ["sp", "lucide:list-ordered"],
  direct: ["sp", "lucide:link"],
};
const day = (value) =>
  new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const isShopeeUrl = (value) =>
  /^https?:\/\/(www\.)?(shopee\.co\.id|s\.shopee\.co\.id)\//i.test(
    value.trim(),
  );

export default function Page() {
  const [links, setLinks] = useState([]);
  const [url, setUrl] = useState("");
  const [subs, setSubs] = useState(["instagram", ""]);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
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
  const load = () =>
    api("/api/links?limit=100")
      .then((result) => setLinks(result.data))
      .catch((error) => notify(error.message));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const q = query.trim().toLowerCase();
  const visible = links.filter(
    (link) =>
      (!q ||
        `${link.code} ${link.productName ?? link.label} ${link.subIds.join(" ")}`
          .toLowerCase()
          .includes(q)) &&
      (platform === "Semua platform" || link.platform === platform),
  );
  const totalClicks = links.reduce((sum, link) => sum + link.clicks, 0);
  const totalOrders = links.reduce((sum, link) => sum + link.orders, 0);
  const host = links[0]?.goDisplay.replace(/\/go\/.*/, "") ?? "";

  const submit = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (!isShopeeUrl(url)) return;
    setBusy(true);
    try {
      const { data } = await api("/api/links", {
        method: "POST",
        body: {
          url: url.trim(),
          platform: subs[0],
          ...(subs[1] ? { campaign: subs[1] } : {}),
        },
      });
      notify(`Link ${data.goDisplay} dibuat`);
      setUrl("");
      setTouched(false);
      await load();
    } catch (error) {
      notify(error.message);
    }
    setBusy(false);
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
        <a className="sc-btn sc-btn--light" href="/katalog">
          <Icon icon="lucide:shopping-bag" aria-hidden="true" />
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
              SubId (kode link ditambahkan otomatis)
            </legend>
            <div className="lk-subs">
              <label className="sc-field">
                <span className="sc-field__hint">1 · Platform</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  value={subs[0]}
                  onChange={(event) =>
                    setSubs((current) => [event.target.value, current[1]])
                  }
                >
                  {Object.keys(PLAT).map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__hint">2 · Kampanye</span>
                <input
                  className="sc-input"
                  value={subs[1]}
                  placeholder="opsional, mis. promo1212"
                  maxLength={30}
                  onChange={(event) =>
                    setSubs((current) => [
                      current[0],
                      event.target.value.replace(/[^A-Za-z0-9]/g, ""),
                    ])
                  }
                />
              </label>
            </div>
          </fieldset>
          <div className="sc-panel lk-preview">
            <span className="sc-field__label">Pratinjau link pelacak</span>
            <code>{host || "domainmu"}/go/kode-otomatis</code>
            <span className="sc-caption">
              Redirect 302 ke Shopee, tetap jalan walau pencatatan klik gagal.
            </span>
          </div>
          <button type="submit" className="sc-btn sc-btn--dark" disabled={busy}>
            <Icon icon="lucide:link-2" aria-hidden="true" />
            {busy ? "Membuat link…" : "Buat link"}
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
                <Icon icon="lucide:search" aria-hidden="true" />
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
                  {["Semua platform", ...Object.keys(PLAT)].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="lk-summary">
            <div>
              <span className="sc-caption">Link aktif</span>
              <strong className="sc-num">
                {links.filter((link) => link.isActive).length}
              </strong>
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
                    <tr key={link.id}>
                      <td>
                        <span className="lk-code">
                          <span
                            className="sc-plat"
                            data-p={(PLAT[link.platform] ?? PLAT.direct)[0]}
                            aria-hidden="true"
                          >
                            <Icon
                              icon={(PLAT[link.platform] ?? PLAT.direct)[1]}
                            />
                          </span>
                          <span className="sc-id">/go/{link.code}</span>
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "200px" }}
                        >
                          {link.productName ?? link.label}
                        </span>
                      </td>
                      <td>
                        <span className="lk-subchips">
                          {link.subIds.map((s) => (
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
                        {day(link.createdAt)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="sc-btn sc-btn--light sc-btn--sm"
                          onClick={() => copy(link.goDisplay)}
                        >
                          <Icon icon="lucide:copy" aria-hidden="true" />
                          Salin
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="sc-empty">
                      {links.length
                        ? "Tidak ada link yang cocok dengan filter ini."
                        : "Belum ada link. Buat dari katalog atau tempel URL Shopee."}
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
