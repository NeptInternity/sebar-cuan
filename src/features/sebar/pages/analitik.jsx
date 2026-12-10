"use client";
/* Ported from design/analitik.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/analitik.css";
import { useEffect, useRef, useState } from "react";
import { api, rupiah as rp } from "../api";
import { PLAT, platformLine } from "../ui";

const SOURCES = {
  instagram: { name: "Instagram", ...PLAT.instagram },
  bio: { name: "Link-in-bio", p: "sp", icon: "lucide:list-ordered" },
  threads: { name: "Threads", ...PLAT.threads },
  facebook: { name: "Facebook Page", ...PLAT.facebook },
  direct: { name: "Link langsung", p: "sp", icon: "lucide:link" },
};
const short = (value) =>
  value >= 1000
    ? `${(value / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`
    : String(value);
const dayLabel = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });

function Delta({ value }) {
  const up = value >= 0;
  return (
    <span className={`sc-delta ${up ? "sc-delta--up" : "sc-delta--down"}`}>
      <Icon
        icon={up ? "lucide:arrow-up" : "lucide:arrow-down"}
        aria-hidden="true"
      />
      <span className="sc-sr">{up ? "naik " : "turun "}</span>
      {Math.abs(value)}%
    </span>
  );
}

export default function Page() {
  const [days, setDays] = useState(30);
  const [platform, setPlatform] = useState("");
  const [product, setProduct] = useState("");
  const [data, setData] = useState(null);
  const [saved, setSaved] = useState([]);
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4000);
  };

  useEffect(() => {
    const params = new URLSearchParams({ days: String(days) });
    if (platform) params.set("platform", platform);
    if (product) params.set("productId", product);
    Promise.all([api(`/api/analytics?${params}`), api("/api/saved-products")])
      .then(([a, s]) => {
        setData(a.data);
        setSaved(s.data);
      })
      .catch((error) => notify(error.message));
  }, [days, platform, product, version]);

  const toggleTop = async (row) => {
    const item = saved.find((s) => s.productId === row.productId);
    try {
      await api(`/api/saved-products/${item.id}`, {
        method: "PATCH",
        body: { isTopPerformer: !row.isTopPerformer },
      });
      notify(
        row.isTopPerformer
          ? "Tanda terbaik dilepas"
          : `${row.name} ditandai terbaik di katalog`,
      );
      setVersion((v) => v + 1);
    } catch (error) {
      notify(error.message);
    }
  };
  const sync = () =>
    api("/api/analytics/sync", { method: "POST" })
      .then(() => notify("Sinkronisasi order & insights masuk antrean"))
      .catch((error) => notify(error.message));
  if (!data)
    return (
      <div data-node-id="analitik.page">
        <div className="sc-head">
          <div>
            <h1>Analitik</h1>
            <p>Memuat data…</p>
          </div>
        </div>
        {toast ? (
          <div className="sc-toast" role="status">
            {toast}
          </div>
        ) : null}
      </div>
    );
  const { totals } = data;
  const series = data.daily;
  const max = Math.max(1, ...series.map((d) => d.clicks));
  const platMax = Math.max(1, ...data.byPlatform.map((p) => p.clicks));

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
        <button
          type="button"
          className="sc-btn sc-btn--light sc-btn--sm"
          onClick={sync}
        >
          <Icon icon="lucide:refresh-cw" aria-hidden="true" />
          Sinkronkan sekarang
        </button>
      </div>

      <div className="an-filters" role="group" aria-label="Filter analitik">
        <div className="sc-tabs" role="group" aria-label="Periode">
          {[7, 30, 90].map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={days === p}
              onClick={() => setDays(p)}
            >
              {p} hari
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
            <option value="">Semua platform</option>
            {Object.entries(SOURCES).map(([key, s]) => (
              <option key={key} value={key}>
                {s.name}
              </option>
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
            <option value="">Semua produk</option>
            {saved.map((s) => (
              <option key={s.productId} value={s.productId}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="an-kpis" data-node-id="analitik.kpi">
        <div className="an-kpi an-kpi--accent">
          <span className="sc-caption">Klik</span>
          <strong className="sc-num">
            {totals.clicks.value.toLocaleString("id-ID")}
          </strong>
          <span className="sc-row">
            <Delta value={totals.clicks.delta} />
            <span className="sc-caption">vs periode lalu</span>
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">Tayangan</span>
          <strong className="sc-num">{short(totals.views.value)}</strong>
          <span className="sc-row">
            <Delta value={totals.views.delta} />
            <span className="sc-caption">dari insights</span>
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">CTR klik/tayangan</span>
          <strong className="sc-num">
            {totals.clickThroughRate.toLocaleString("id-ID")}%
          </strong>
          <span className="sc-caption">
            konversi {totals.conversionRate.toLocaleString("id-ID")}%
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">Order tervalidasi</span>
          <strong className="sc-num">{totals.orders.value}</strong>
          <span className="sc-row">
            <Delta value={totals.orders.delta} />
            <span className="sc-caption">conversion report</span>
          </span>
        </div>
        <div className="an-kpi">
          <span className="sc-caption">Komisi</span>
          <strong className="sc-num">{rp(totals.commission.value)}</strong>
          <span className="sc-row">
            <Delta value={totals.commission.delta} />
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
            aria-label={`Klik harian ${days} hari terakhir`}
          >
            {series.map((day, index) => {
              const label = dayLabel(day.date);
              return (
                <li
                  key={day.date}
                  className="an-col"
                  title={`${label}: ${day.clicks} klik, ${day.orders} order`}
                >
                  <i
                    className={
                      index === series.length - 1 ? "sc-hatch" : "sc-solid"
                    }
                    style={{ height: `${(day.clicks / max) * 170}px` }}
                  ></i>
                  {index %
                    (series.length > 10 ? Math.ceil(series.length / 6) : 1) ===
                    0 || index === series.length - 1 ? (
                    <b aria-hidden="true">{label}</b>
                  ) : null}
                  <span className="sc-sr">
                    {label}: {day.clicks} klik, {day.orders} order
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
            {data.byPlatform.map((p) => (
              <li key={p.platform}>
                <div className="an-plat__row">
                  <span className="sc-row" style={{ flexWrap: "nowrap" }}>
                    <span
                      className="sc-plat"
                      data-p={SOURCES[p.platform].p}
                      aria-hidden="true"
                    >
                      <Icon icon={SOURCES[p.platform].icon} />
                    </span>
                    <span className="sc-trunc">{SOURCES[p.platform].name}</span>
                  </span>
                  <span className="an-bar" aria-hidden="true">
                    <span
                      style={{
                        width: `${(p.clicks / platMax) * 100}%`,
                        background:
                          platform === p.platform
                            ? "var(--sc-orange)"
                            : undefined,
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
                {data.byProduct.length ? (
                  data.byProduct.map((p, index) => (
                    <tr key={p.productId}>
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
                        {saved.some((s) => s.productId === p.productId) ? (
                          <button
                            type="button"
                            className="sc-btn sc-btn--sm"
                            style={{
                              background: p.isTopPerformer
                                ? "var(--sc-orange-tint)"
                                : "var(--sc-panel)",
                              color: p.isTopPerformer
                                ? "var(--sc-red)"
                                : "var(--sc-ink)",
                            }}
                            aria-pressed={p.isTopPerformer}
                            onClick={() => toggleTop(p)}
                          >
                            <Icon icon="lucide:trophy" aria-hidden="true" />
                            {p.isTopPerformer ? "Terbaik" : "Tandai"}
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="sc-empty">
                      Belum ada klik pada periode ini.
                    </td>
                  </tr>
                )}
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
                {data.byContent.length ? (
                  data.byContent.map((c) => (
                    <tr key={c.contentId}>
                      <td>
                        <span
                          className="sc-row"
                          style={{ flexWrap: "nowrap", gap: "10px" }}
                        >
                          {c.platforms[0] ? (
                            <span
                              className="sc-plat"
                              data-p={PLAT[c.platforms[0].platform].p}
                              aria-hidden="true"
                            >
                              <Icon icon={PLAT[c.platforms[0].platform].icon} />
                            </span>
                          ) : null}
                          <span style={{ minWidth: 0 }}>
                            <span
                              className="sc-trunc"
                              style={{ maxWidth: "170px" }}
                            >
                              {c.title}
                            </span>
                            <span className="sc-sub">
                              {c.platforms.map(platformLine).join(", ") || "—"}
                            </span>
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
                        {c.views
                          ? `${((c.clicks / c.views) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`
                          : "—"}
                      </td>
                      <td className="sc-num" style={{ textAlign: "right" }}>
                        {rp(c.commission)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="sc-empty">
                      Belum ada konten terpublikasi pada periode ini.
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
