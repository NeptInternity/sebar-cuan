"use client";
/* Ported from design/beranda.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/beranda.css";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, rupiah } from "../api";
import {
  PLAT,
  TONE,
  dateTime,
  platformLine,
  shortId,
  statusLabel,
} from "../ui";

const ACCOUNT_NAME = {
  instagram: "Instagram",
  facebook: "Facebook",
  threads: "Threads",
};
const count = (value) =>
  value >= 1000
    ? `${(value / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`
    : value.toLocaleString("id-ID");
const monthName = (key) =>
  new Date(`${key}-15T00:00:00Z`).toLocaleDateString("id-ID", {
    month: "short",
    timeZone: "UTC",
  });
const monthLong = (key) =>
  new Date(`${key}-15T00:00:00Z`).toLocaleDateString("id-ID", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const pct = (current, previous) =>
  previous === 0
    ? current > 0
      ? 100
      : 0
    : Math.round(((current - previous) / previous) * 100);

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

export default function Page({ userName = "", username, dashboard, replies }) {
  const router = useRouter();
  const rows = dashboard.recentTargets;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [selected, setSelected] = useState([]);
  const months = dashboard.monthlyCommission;
  const [period, setPeriod] = useState(months.length - 1);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const q = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (!q ||
        `${row.id} ${row.title} ${platformLine(row)}`
          .toLowerCase()
          .includes(q)) &&
      (status === "Semua status" || statusLabel(row.status) === status),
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
  const retry = async (id) => {
    try {
      await api(`/api/targets/${id}/retry`, { method: "POST" });
      notify(`${shortId(id)} masuk antrean publikasi ulang`);
      router.refresh();
    } catch (error) {
      notify(error.message);
    }
  };
  const total = (row) => (row ? row.bio + row.direct : 0);
  const max = Math.max(1, ...months.map(total));
  const { clicksToday, ordersThisMonth, viewsThisWeek, scheduledToday } =
    dashboard.stats;
  const stats = [
    {
      label: "Klik hari ini",
      icon: "lucide:mouse-pointer-click",
      value: count(clicksToday.value),
      delta: clicksToday.delta,
      note: "vs kemarin",
      accent: true,
    },
    {
      label: "Order tervalidasi",
      icon: "lucide:shopping-bag",
      value: count(ordersThisMonth.value),
      delta: ordersThisMonth.delta,
      note: "bulan ini",
    },
    {
      label: "Tayangan",
      icon: "lucide:eye",
      value: count(viewsThisWeek.value),
      delta: viewsThisWeek.delta,
      note: "minggu ini",
    },
    {
      label: "Post terjadwal",
      icon: "lucide:calendar-clock",
      value: count(scheduledToday.value),
      note: `hari ini · ${scheduledToday.platforms} platform`,
    },
  ];
  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: dashboard.timezone,
  });

  return (
    <div data-node-id="beranda.page">
      <div className="sc-head">
        <div>
          <h1>
            Selamat datang
            {userName ? `, ${userName.trim().split(/\s+/)[0]}` : ""}
          </h1>
          <p>
            Ringkasan klik, komisi, dan jadwal posting kamu hari ini — {today}.
          </p>
        </div>
        {dashboard.mode === "mock" ? (
          <span className="sc-mode">
            <Icon icon="lucide:flask-conical" aria-hidden="true" />
            Mode uji · integrasi tiruan
          </span>
        ) : null}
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
                onChange={(event) => setPeriod(Number(event.target.value))}
              >
                {months
                  .map((row, index) => (
                    <option key={row.month} value={index}>
                      {monthLong(row.month)}
                    </option>
                  ))
                  .reverse()}
              </select>
            </label>
          </div>
          <p
            className="sc-big sc-num"
            style={{ marginTop: "8px", fontSize: "32px" }}
          >
            {rupiah(total(months[period]))}
          </p>
          <div className="bt-delta-row">
            <Delta
              value={pct(total(months[period]), total(months[period - 1]))}
            />
            <span className="sc-caption">
              vs bulan lalu · dari conversion report
            </span>
          </div>
          <div className="bt-actions">
            <a className="sc-btn sc-btn--dark" href="/katalog">
              <Icon icon="lucide:search" aria-hidden="true" />
              Cari produk
            </a>
            <a className="sc-btn sc-btn--light" href="/link">
              <Icon icon="lucide:link-2" aria-hidden="true" />
              Buat link
            </a>
          </div>
          <div className="sc-panel" style={{ marginTop: "16px" }}>
            <span className="sc-caption">
              Akun terhubung · {dashboard.onboarding.socialsConnected} dari 3
              platform
            </span>
            <ul className="bt-accounts">
              {dashboard.accounts.map((acc) => {
                const ok = acc.connected && acc.status === "active";
                return (
                  <li key={acc.platform} className="bt-acc">
                    <div className="bt-acc__top">
                      <span className="bt-acc__ico" aria-hidden="true">
                        <Icon icon={PLAT[acc.platform].icon} />
                      </span>
                      {ACCOUNT_NAME[acc.platform]}
                    </div>
                    <div className="bt-acc__name" title={acc.username ?? ""}>
                      {acc.username ?? "Belum terhubung"}
                    </div>
                    <div className="bt-acc__exp">
                      {acc.tokenExpiresAt
                        ? `Token s.d. ${new Date(acc.tokenExpiresAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`
                        : (acc.lastError ?? "—")}
                    </div>
                    <div
                      className={`bt-acc__status ${ok ? "bt-ok" : "bt-bad"}`}
                    >
                      <Icon
                        icon={
                          ok ? "lucide:circle-check" : "lucide:triangle-alert"
                        }
                        aria-hidden="true"
                      />
                      {ok ? (
                        "Aktif"
                      ) : (
                        <a href="/akun" style={{ color: "inherit" }}>
                          {acc.connected ? "Hubungkan ulang" : "Hubungkan"}
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section
          className="bt-stats"
          aria-label="Statistik hari ini"
          data-node-id="beranda.stats"
        >
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`bt-stat ${stat.accent ? "bt-stat--accent" : ""}`}
            >
              <div className="bt-stat__head">
                <h2>{stat.label}</h2>
                <span className="bt-stat__ico" aria-hidden="true">
                  <Icon icon={stat.icon} />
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
              Komisi link affiliate
            </h2>
            <a
              className="sc-caption"
              href="/analitik"
              style={{ color: "var(--sc-ink)" }}
            >
              Analitik
            </a>
          </div>
          <p className="sc-caption" style={{ marginTop: "4px" }}>
            Komisi per bulan,{" "}
            {months.length
              ? `${monthLong(months[0].month)}–${monthLong(months.at(-1).month)}`
              : ""}
          </p>
          <div className="sc-panel bt-chart">
            <div className="bt-chart__head">
              <span>Sumber komisi</span>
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
                {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                  <span key={v}>{v ? count(Math.round(max * v)) : "0"}</span>
                ))}
              </div>
              <ol className="bt-bars">
                {months.map((row) => (
                  <li key={row.month} className="bt-bar">
                    <span
                      className="bt-bar__stack"
                      title={`${monthName(row.month)}: link-in-bio ${rupiah(row.bio)}, link langsung ${rupiah(row.direct)}`}
                    >
                      <span
                        className="sc-hatch"
                        style={{ height: `${(row.bio / max) * 150}px` }}
                      ></span>
                      <span
                        className="sc-solid"
                        style={{ height: `${(row.direct / max) * 150}px` }}
                      ></span>
                    </span>
                    <span className="bt-bar__label" aria-hidden="true">
                      {monthName(row.month)}
                    </span>
                    <span className="sc-sr">
                      {monthName(row.month)}: link-in-bio {rupiah(row.bio)},
                      link langsung {rupiah(row.direct)}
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
              aria-valuemax={replies.limit}
              aria-valuenow={replies.used}
              aria-label="Balasan otomatis terkirim hari ini"
              style={{ marginTop: "16px", height: "14px" }}
            >
              <span
                style={{
                  width: `${Math.min(100, (replies.used / Math.max(1, replies.limit)) * 100)}%`,
                }}
              ></span>
            </div>
            <div className="bt-meter-foot">
              <span>
                <strong className="sc-num">{replies.used}</strong>{" "}
                <span className="sc-caption">terkirim dari</span>
              </span>
              <strong className="sc-num">{replies.limit} / hari</strong>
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
                <Icon icon="lucide:list-ordered" aria-hidden="true" />
                Link-in-bio
              </h2>
              <a
                className="sc-btn sc-btn--light sc-btn--sm"
                href={`/@${username}`}
              >
                <Icon icon="lucide:external-link" aria-hidden="true" />
                Lihat halaman
              </a>
            </div>
            <ul className="bt-bio" aria-label="Produk di halaman link-in-bio">
              {dashboard.bioTop.map((item, index) => (
                <li
                  key={item.id}
                  className={`bt-bio__item ${item.isTopPerformer ? "bt-bio__item--dark" : index === 0 ? "bt-bio__item--accent" : ""}`}
                >
                  <span className="bt-bio__tag">
                    {item.isTopPerformer
                      ? "Produk terbaik"
                      : item.showInBio
                        ? "Tampil di bio"
                        : "Tersimpan"}
                  </span>
                  <div>
                    <div className="bt-bio__no sc-num">
                      No. {item.bioNumber}
                    </div>
                    <div className="bt-bio__name" title={item.name}>
                      {item.name}
                    </div>
                    <div className="bt-bio__meta sc-num">
                      <span>{rupiah(item.price)}</span>
                      <span>{item.clicks} klik</span>
                    </div>
                  </div>
                </li>
              ))}
              <li style={{ display: "flex" }}>
                <a className="bt-bio__add" href="/katalog">
                  <Icon icon="lucide:plus" aria-hidden="true" />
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
                <Icon icon="lucide:search" aria-hidden="true" />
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
                    ...[
                      "published",
                      "processing",
                      "pending",
                      "failed",
                      "cancelled",
                    ].map(statusLabel),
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
                          aria-label={`Pilih ${shortId(row.id)}`}
                          checked={selected.includes(row.id)}
                          onChange={() => toggle(row.id)}
                        />
                      </td>
                      <td className="sc-id">{shortId(row.id)}</td>
                      <td>
                        <div
                          className="sc-row"
                          style={{ flexWrap: "nowrap", gap: "10px" }}
                        >
                          <span
                            className="sc-plat"
                            data-p={PLAT[row.platform].p}
                            aria-hidden="true"
                          >
                            <Icon icon={PLAT[row.platform].icon} />
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <span
                              className="sc-trunc"
                              style={{ maxWidth: "240px" }}
                            >
                              {row.title}
                            </span>
                            <span className="sc-sub">{platformLine(row)}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className="sc-status"
                          data-tone={TONE[row.status]}
                        >
                          {statusLabel(row.status)}
                        </span>
                        {row.status === "failed" ? (
                          <span className="sc-sub">
                            Percobaan {row.attempts}/3
                          </span>
                        ) : null}
                      </td>
                      <td
                        className="sc-num"
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--sc-muted)",
                        }}
                      >
                        {dateTime(
                          row.publishedAt ?? row.scheduledAt,
                          dashboard.timezone,
                        )}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {row.status === "failed" ? (
                          <button
                            type="button"
                            className="sc-btn sc-btn--dark sc-btn--sm"
                            onClick={() => retry(row.id)}
                          >
                            <Icon icon="lucide:rotate-cw" aria-hidden="true" />
                            Ulangi
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="sc-empty">
                      {rows.length
                        ? "Tidak ada publikasi yang cocok. Coba kata kunci atau status lain."
                        : "Belum ada publikasi. Buat konten di Studio."}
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
            <a href="/kalender">Lihat kalender</a>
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
