"use client";
/* Ported from design/kalender.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/kalender.css";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { PLAT, TONE, platformLine, statusLabel } from "../ui";

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const localInput = (value) => {
  const d = new Date(value);
  return `${keyOf(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
// Monday-first grid covering the whole month, padded with the neighbouring months.
const monthCells = (year, month) => {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
  const days =
    Math.ceil(
      (((first.getDay() + 6) % 7) + new Date(year, month + 1, 0).getDate()) / 7,
    ) * 7;
  return Array.from(
    { length: days },
    (_, i) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
};

export default function Page() {
  const today = keyOf(new Date());
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [data, setData] = useState({ timezone: undefined, items: [] });
  const [version, setVersion] = useState(0);
  const [platform, setPlatform] = useState("all");
  const [day, setDay] = useState(today);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4000);
  };

  const cells = monthCells(month.year, month.month);
  const from = keyOf(cells[0]);
  const to = keyOf(cells.at(-1));
  useEffect(() => {
    api(`/api/calendar?from=${from}&to=${to}`)
      .then((result) => setData(result.data))
      .catch((error) => notify(error.message));
  }, [from, to, version]);

  const monthLabel = new Date(month.year, month.month, 15).toLocaleDateString(
    "id-ID",
    { month: "long", year: "numeric" },
  );
  const dayLabel = (key) =>
    new Date(`${key}T12:00:00`).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const time = (value) =>
    new Date(value).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: data.timezone,
    });
  const shift = (delta) =>
    setMonth((current) => {
      const d = new Date(current.year, current.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  const filtered = data.items.filter(
    (item) => platform === "all" || item.platform === platform,
  );
  const ofDay = (key) => filtered.filter((item) => item.date === key);
  const selected = ofDay(day);
  const inMonth = data.items.filter((item) =>
    item.date.startsWith(`${month.year}-${pad(month.month + 1)}`),
  );
  const counts = inMonth.reduce(
    (acc, item) => ({ ...acc, [item.status]: (acc[item.status] || 0) + 1 }),
    {},
  );
  const partial = new Set(
    inMonth
      .filter((item) => item.contentStatus === "partial")
      .map((item) => item.contentId),
  ).size;
  const act = async (path, body, message) => {
    try {
      await api(path, { method: body ? "PATCH" : "POST", body });
      notify(message);
      setEditing(null);
      setVersion((v) => v + 1);
    } catch (error) {
      notify(error.message);
    }
  };

  return (
    <div data-node-id="kalender.page">
      <div className="sc-head">
        <div>
          <h1>Kalender konten</h1>
          <p>
            Lihat jadwal per tanggal dan platform, ubah jadwal, batalkan, atau
            publikasikan ulang target yang gagal.
          </p>
        </div>
        <a className="sc-btn sc-btn--dark" href="/studio">
          <Icon icon="lucide:plus" aria-hidden="true" />
          Buat konten
        </a>
      </div>

      <div className="kl-layout">
        <section
          className="sc-card"
          aria-labelledby="kl-month"
          data-node-id="kalender.month"
        >
          <div className="sc-card__head">
            <div className="sc-row" style={{ gap: "4px" }}>
              <button
                type="button"
                className="sc-btn sc-btn--light sc-btn--icon"
                aria-label="Bulan sebelumnya"
                onClick={() => shift(-1)}
              >
                <Icon icon="lucide:chevron-left" aria-hidden="true" />
              </button>
              <h2
                id="kl-month"
                className="sc-card__title"
                style={{ fontSize: "18px", padding: "0 8px" }}
              >
                {monthLabel}
              </h2>
              <button
                type="button"
                className="sc-btn sc-btn--light sc-btn--icon"
                aria-label="Bulan berikutnya"
                onClick={() => shift(1)}
              >
                <Icon icon="lucide:chevron-right" aria-hidden="true" />
              </button>
            </div>
            <div
              className="sc-tabs sc-tabs--panel"
              role="group"
              aria-label="Filter platform"
            >
              {[
                ["all", "Semua"],
                ["instagram", "Instagram"],
                ["facebook", "Facebook"],
                ["threads", "Threads"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={platform === key}
                  onClick={() => setPlatform(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div
            className="kl-week"
            role="group"
            aria-label={`Kalender ${monthLabel}`}
          >
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
              <span key={d} className="kl-dow" aria-hidden="true">
                {d}
              </span>
            ))}
            {cells.map((cell) => {
              const key = keyOf(cell);
              const muted = cell.getMonth() !== month.month;
              const items = ofDay(key);
              return (
                <button
                  key={key}
                  type="button"
                  className="kl-day"
                  data-muted={muted ? "true" : "false"}
                  aria-pressed={day === key}
                  aria-label={`${dayLabel(key)}, ${items.length} target`}
                  onClick={() => setDay(key)}
                >
                  <span className="kl-day__n">
                    {key === today ? (
                      <span className="kl-today">{cell.getDate()}</span>
                    ) : (
                      <span className="sc-num">{cell.getDate()}</span>
                    )}
                    {items.length ? (
                      <span className="sc-caption sc-num">{items.length}</span>
                    ) : null}
                  </span>
                  {items.slice(0, 3).map((item) => (
                    <span
                      key={item.targetId}
                      className="kl-pill"
                      data-tone={TONE[item.status]}
                      aria-hidden="true"
                    >
                      <i></i>
                      <span>
                        {time(item.scheduledAt)}{" "}
                        {platformLine(item).split(" ")[0]}
                      </span>
                    </span>
                  ))}
                  {items.length > 3 ? (
                    <span className="kl-more">+{items.length - 3} lagi</span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="kl-legend" aria-label="Keterangan status">
            {["published", "pending", "processing", "failed"].map((status) => (
              <span key={status} className="sc-status" data-tone={TONE[status]}>
                {statusLabel(status)}{" "}
                <span className="sc-caption sc-num">{counts[status] || 0}</span>
              </span>
            ))}
            {partial ? (
              <span className="sc-status" data-tone="part">
                Parsial · {partial} konten
              </span>
            ) : null}
          </div>
        </section>

        <aside
          className="sc-card sc-stack"
          aria-labelledby="kl-day"
          data-node-id="kalender.day"
        >
          <div>
            <h2
              id="kl-day"
              className="sc-card__title"
              style={{ fontSize: "18px" }}
            >
              {dayLabel(day)}
            </h2>
            <p className="sc-caption">
              {selected.length
                ? `${selected.length} target terjadwal`
                : "Belum ada target"}
              {day === today ? " · hari ini" : ""}
            </p>
          </div>
          {selected.length ? (
            <ul className="sc-stack" style={{ gap: "8px" }}>
              {selected.map((item) => (
                <li key={item.targetId} className="kl-item">
                  <div className="kl-item__top">
                    <span
                      className="sc-plat"
                      data-p={PLAT[item.platform].p}
                      aria-hidden="true"
                    >
                      <Icon icon={PLAT[item.platform].icon} />
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p className="sc-trunc" style={{ fontWeight: 600 }}>
                        {item.title}
                      </p>
                      <p className="sc-caption">{platformLine(item)}</p>
                    </div>
                    <span className="kl-item__time">
                      {time(item.scheduledAt)}
                    </span>
                  </div>
                  <span className="sc-status" data-tone={TONE[item.status]}>
                    {statusLabel(item.status)}
                  </span>
                  {item.lastError && item.status === "failed" ? (
                    <p
                      className="sc-caption"
                      style={{ color: "var(--sc-red)" }}
                    >
                      {item.lastError}
                    </p>
                  ) : null}
                  {editing === item.targetId ? (
                    <form
                      className="kl-edit"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const at = String(
                          new FormData(event.currentTarget).get("at"),
                        );
                        act(
                          `/api/targets/${item.targetId}`,
                          { scheduledAt: new Date(at).toISOString() },
                          "Jadwal diubah",
                        );
                      }}
                    >
                      <label>
                        <span className="sc-sr">Jadwal baru</span>
                        <input
                          name="at"
                          type="datetime-local"
                          required
                          className="sc-input"
                          defaultValue={localInput(item.scheduledAt)}
                        />
                      </label>
                      <button
                        type="submit"
                        className="sc-btn sc-btn--dark sc-btn--sm"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        className="sc-btn sc-btn--ghost sc-btn--sm"
                        onClick={() => setEditing(null)}
                      >
                        Batal
                      </button>
                    </form>
                  ) : (
                    <div className="kl-item__actions">
                      {item.status === "pending" ? (
                        <>
                          <button
                            type="button"
                            className="sc-btn sc-btn--light sc-btn--sm"
                            onClick={() => setEditing(item.targetId)}
                          >
                            <Icon icon="lucide:clock" aria-hidden="true" />
                            Ubah jadwal
                          </button>
                          <button
                            type="button"
                            className="sc-btn sc-btn--ghost sc-btn--sm"
                            onClick={() =>
                              act(
                                `/api/targets/${item.targetId}/cancel`,
                                undefined,
                                `${item.title} dibatalkan`,
                              )
                            }
                          >
                            Batalkan
                          </button>
                        </>
                      ) : null}
                      {item.status === "failed" ? (
                        <button
                          type="button"
                          className="sc-btn sc-btn--dark sc-btn--sm"
                          onClick={() =>
                            act(
                              `/api/targets/${item.targetId}/retry`,
                              undefined,
                              "Masuk antrean publikasi ulang",
                            )
                          }
                        >
                          <Icon icon="lucide:rotate-cw" aria-hidden="true" />
                          Publikasi ulang
                        </button>
                      ) : null}
                      {item.permalink ? (
                        <a
                          className="sc-btn sc-btn--light sc-btn--sm"
                          href={item.permalink}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Icon
                            icon="lucide:external-link"
                            aria-hidden="true"
                          />
                          Lihat post
                        </a>
                      ) : null}
                      {item.status !== "pending" ? (
                        <a
                          className="sc-btn sc-btn--ghost sc-btn--sm"
                          href="/riwayat"
                        >
                          <Icon icon="lucide:scroll-text" aria-hidden="true" />
                          Lihat log
                        </a>
                      ) : null}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="sc-panel sc-empty" style={{ padding: "24px 12px" }}>
              <p>
                Tidak ada konten untuk tanggal ini
                {platform !== "all" ? " di platform terpilih" : ""}.
              </p>
              <a
                className="sc-btn sc-btn--dark sc-btn--sm"
                href="/studio"
                style={{ marginTop: "10px" }}
              >
                Jadwalkan konten
              </a>
            </div>
          )}
        </aside>
      </div>
      {toast ? (
        <div className="sc-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
