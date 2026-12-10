"use client";
/* Ported from design/riwayat.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/riwayat.css";
import { useEffect, useState } from "react";
import { TASK_STATUS_LABEL } from "@/lib/sebar/labels";
import { api } from "../api";
import {
  PLAT,
  TONE as TARGET_TONE,
  dateTime,
  shortId,
  statusLabel,
} from "../ui";

const LOG_LABEL = {
  processing: "Diproses",
  published: "Berhasil",
  failed: "Gagal",
  postponed: "Ditunda",
};
const TONE = {
  ...TARGET_TONE,
  postponed: "wait",
  sent: "ok",
  rejected: "bad",
  skipped: "wait",
};
const RANGES = { "Hari ini": 1, "7 hari terakhir": 7, "30 hari terakhir": 30 };
const summary = (r) =>
  [
    r.httpStatus,
    r.responseSummary?.error?.message ??
      r.responseSummary?.status ??
      r.responseSummary?.id,
  ]
    .filter(Boolean)
    .join(" · ") || "—";
const meta = (value) =>
  Object.entries(value ?? {})
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)
    .join(", ");
const taskType = (r) =>
  `${r.privateMessage ? "Balasan + private reply" : "Balasan komentar"}${r.direction === "outbound" ? " (outbound)" : ""}`;

export default function Page() {
  const [tab, setTab] = useState("publish");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [range, setRange] = useState("7 hari terakhir");
  const [open, setOpen] = useState(null);
  const [logs, setLogs] = useState({
    publish: [],
    audit: [],
    tasks: [],
    error: "",
  });
  const days = RANGES[range];
  useEffect(() => {
    Promise.all([
      api(`/api/logs/publish?days=${days}&limit=100`),
      api(`/api/logs/audit?days=${days}&limit=100`),
      api("/api/engagement/tasks?limit=100"),
    ])
      .then(([p, a, t]) =>
        setLogs({
          publish: p.data,
          audit: a.data,
          tasks: t.data.filter(
            (r) =>
              Date.now() - new Date(r.createdAt).getTime() <= days * 86_400_000,
          ),
          error: "",
        }),
      )
      .catch((error) =>
        setLogs((current) => ({ ...current, error: error.message })),
      );
  }, [days]);
  const q = query.trim().toLowerCase();
  const match = (text, st) =>
    (!q || text.toLowerCase().includes(q)) &&
    (status === "Semua status" || !st || st === status);
  const publish = logs.publish.filter((r) =>
    match(
      `${r.id} ${r.targetId} ${r.title} ${summary(r)}`,
      LOG_LABEL[r.status],
    ),
  );
  const audit = logs.audit.filter((r) =>
    match(
      `${r.action} ${r.entityType} ${r.entityId ?? ""} ${meta(r.metadata)}`,
    ),
  );
  const engage = logs.tasks.filter((r) =>
    match(
      `${r.sourceAuthor ?? ""} ${r.sourcePostTitle ?? ""} ${r.finalReply ?? r.suggestedReply ?? ""}`,
      TASK_STATUS_LABEL[r.status],
    ),
  );
  const statuses = [
    "Semua status",
    ...Object.values(tab === "publish" ? LOG_LABEL : TASK_STATUS_LABEL),
  ];

  return (
    <div data-node-id="riwayat.page">
      <div className="sc-head">
        <div>
          <h1>Riwayat & log</h1>
          <p>
            Setiap percobaan publikasi, koneksi akun, dan balasan tercatat di
            sini. Secret dan token tidak pernah ditampilkan.
          </p>
        </div>
        <span className="sc-mode">
          <Icon icon="lucide:lock" aria-hidden="true" />
          IP disimpan sebagai hash
        </span>
      </div>

      <section className="sc-card" data-node-id="riwayat.panel">
        <div className="sc-card__head">
          <div
            className="sc-tabs sc-tabs--panel"
            role="tablist"
            aria-label="Jenis log"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "publish"}
              onClick={() => {
                setTab("publish");
                setStatus("Semua status");
              }}
            >
              Publish log{" "}
              <span className="sc-count">{logs.publish.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "audit"}
              onClick={() => {
                setTab("audit");
                setStatus("Semua status");
              }}
            >
              Audit log <span className="sc-count">{logs.audit.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "engage"}
              onClick={() => {
                setTab("engage");
                setStatus("Semua status");
              }}
            >
              Engagement <span className="sc-count">{logs.tasks.length}</span>
            </button>
          </div>
          <div className="rw-tools">
            <label className="sc-search">
              <Icon icon="lucide:search" aria-hidden="true" />
              <span className="sc-sr">Cari log</span>
              <input
                type="search"
                placeholder="ID, aksi, atau teks"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            {tab !== "audit" ? (
              <label>
                <span className="sc-sr">Status</span>
                <select
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {statuses.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            ) : null}
            <label>
              <span className="sc-sr">Rentang waktu</span>
              <select
                className="sc-select"
                style={{ minHeight: "40px" }}
                value={range}
                onChange={(event) => setRange(event.target.value)}
              >
                {Object.keys(RANGES).map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {logs.error ? (
          <p
            className="sc-field__error"
            role="alert"
            style={{ marginTop: "12px" }}
          >
            {logs.error}
          </p>
        ) : null}
        <div className="sc-table-wrap" style={{ marginTop: "16px" }}>
          {tab === "publish" ? (
            <table className="sc-table rw-table">
              <thead>
                <tr>
                  <th scope="col" style={{ width: "44px" }}>
                    <span className="sc-sr">Detail</span>
                  </th>
                  <th scope="col">Waktu</th>
                  <th scope="col">Log</th>
                  <th scope="col">Target</th>
                  <th scope="col">Percobaan</th>
                  <th scope="col">Status</th>
                  <th scope="col">Respons ringkas</th>
                </tr>
              </thead>
              <tbody>
                {publish.length ? (
                  publish.flatMap((r) => [
                    <tr key={r.id}>
                      <td>
                        <button
                          type="button"
                          className="rw-toggle"
                          aria-expanded={open === r.id}
                          aria-controls={`rw-${r.id}`}
                          aria-label={`Detail ${r.id}`}
                          onClick={() => setOpen(open === r.id ? null : r.id)}
                        >
                          <Icon
                            icon="lucide:chevron-right"
                            aria-hidden="true"
                          />
                        </button>
                      </td>
                      <td
                        className="sc-num sc-caption"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {dateTime(r.createdAt)}
                      </td>
                      <td className="sc-id">{shortId(r.id)}</td>
                      <td>
                        <span className="sc-row" style={{ flexWrap: "nowrap" }}>
                          <span
                            className="sc-plat"
                            data-p={PLAT[r.platform].p}
                            aria-hidden="true"
                          >
                            <Icon icon={PLAT[r.platform].icon} />
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <span
                              className="sc-trunc"
                              style={{ maxWidth: "200px" }}
                            >
                              {r.title}
                            </span>
                            <span className="sc-sub sc-id">
                              {shortId(r.targetId)} ·{" "}
                              {statusLabel(r.targetStatus)}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="sc-num">{r.attempt}/3</td>
                      <td>
                        <span className="sc-status" data-tone={TONE[r.status]}>
                          {LOG_LABEL[r.status] ?? r.status}
                        </span>
                      </td>
                      <td className="sc-caption">{summary(r)}</td>
                    </tr>,
                    open === r.id ? (
                      <tr
                        key={`${r.id}-d`}
                        className="rw-detail"
                        id={`rw-${r.id}`}
                      >
                        <td colSpan={7}>
                          <div className="rw-detail__grid">
                            <div>
                              <p
                                className="sc-field__label"
                                style={{ margin: "4px 0 6px" }}
                              >
                                request_summary
                              </p>
                              <pre>
                                {JSON.stringify(r.requestSummary, null, 2)}
                              </pre>
                            </div>
                            <div>
                              <p
                                className="sc-field__label"
                                style={{ margin: "4px 0 6px" }}
                              >
                                response_summary
                              </p>
                              <pre>
                                {JSON.stringify(r.responseSummary, null, 2)}
                              </pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null,
                  ])
                ) : (
                  <tr>
                    <td colSpan={7} className="sc-empty">
                      Tidak ada log yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : null}
          {tab === "audit" ? (
            <table className="sc-table rw-table">
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Aksi</th>
                  <th scope="col">Entitas</th>
                  <th scope="col">Keterangan</th>
                  <th scope="col">IP hash / sumber</th>
                </tr>
              </thead>
              <tbody>
                {audit.length ? (
                  audit.map((r) => (
                    <tr key={r.id}>
                      <td
                        className="sc-num sc-caption"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {dateTime(r.createdAt)}
                      </td>
                      <td>
                        <span
                          className={`sc-chip ${/fail|exhausted/.test(r.action) ? "sc-chip--bad" : ""}`}
                        >
                          <span className="rw-action">{r.action}</span>
                        </span>
                      </td>
                      <td>
                        {r.entityType}
                        {r.entityId
                          ? ` · ${r.entityId.length > 12 ? shortId(r.entityId) : r.entityId}`
                          : ""}
                      </td>
                      <td className="sc-caption">{meta(r.metadata) || "—"}</td>
                      <td className="sc-id">
                        {r.ipHash
                          ? `${r.ipHash.slice(0, 4)}…${r.ipHash.slice(-3)}`
                          : r.source}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="sc-empty">
                      Tidak ada log yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : null}
          {tab === "engage" ? (
            <table className="sc-table rw-table">
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Jenis</th>
                  <th scope="col">Sumber</th>
                  <th scope="col">Isi balasan</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {engage.length ? (
                  engage.map((r) => (
                    <tr key={r.id}>
                      <td
                        className="sc-num sc-caption"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {dateTime(r.createdAt)}
                      </td>
                      <td>
                        <span className="sc-row" style={{ flexWrap: "nowrap" }}>
                          <span
                            className="sc-plat"
                            data-p={PLAT[r.platform].p}
                            aria-hidden="true"
                          >
                            <Icon icon={PLAT[r.platform].icon} />
                          </span>
                          {taskType(r)}
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "220px" }}
                        >
                          {[r.sourceAuthor, r.sourcePostTitle]
                            .filter(Boolean)
                            .join(" · ") || r.sourceText}
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "300px" }}
                        >
                          {r.finalReply ?? r.suggestedReply ?? "—"}
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-status"
                          data-tone={TONE[r.status] ?? "wait"}
                        >
                          {TASK_STATUS_LABEL[r.status] ?? r.status}
                        </span>
                        {r.error ? (
                          <span className="sc-sub">{r.error}</span>
                        ) : null}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="sc-empty">
                      Tidak ada log yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : null}
        </div>
      </section>
    </div>
  );
}
