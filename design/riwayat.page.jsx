import { useMemo, useState } from "react";

export const css = `
.rw-tools { display:flex; flex-wrap:wrap; gap:8px; }
.rw-tools .sc-search { width:260px; }
.rw-table { min-width:900px; }
.rw-detail td { padding:0 12px 14px; border-top:0; background:var(--sc-row-hover); }
.rw-detail pre { margin:0; padding:12px; overflow-x:auto; border-radius:12px; background:var(--sc-card); box-shadow:inset 0 0 0 1px var(--sc-line); font-size:11px; line-height:1.5; }
.rw-detail__grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.rw-toggle { display:inline-grid; place-items:center; width:28px; height:28px; border:0; border-radius:8px; background:var(--sc-panel); transition:transform 150ms ease; }
.rw-toggle[aria-expanded="true"] { transform:rotate(90deg); }
.rw-action { font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:12px; }
@media (max-width: 760px) { .rw-tools, .rw-tools .sc-search { width:100%; } .rw-detail__grid { grid-template-columns:minmax(0,1fr); } }
`;

const PUBLISH = [
  {
    id: "L-9921",
    time: "10 Des 09.00.41",
    target: "TGT-000318",
    p: "ig",
    icon: "mdi:instagram",
    attempt: "1/3",
    status: "Berhasil",
    summary: "200 · media_publish",
    req: {
      endpoint: "POST /{ig-user-id}/media_publish",
      creation_id: "1789…442",
      idempotency_key: "cp-1210-ig-reels",
    },
    res: { id: "1801…913", status_code: "FINISHED" },
  },
  {
    id: "L-9920",
    time: "10 Des 09.00.12",
    target: "TGT-000317",
    p: "th",
    icon: "simple-icons:threads",
    attempt: "1/3",
    status: "Diproses",
    summary: "202 · container IN_PROGRESS",
    req: { endpoint: "POST /{threads-user-id}/threads", media_type: "VIDEO" },
    res: { id: "1795…220", status: "IN_PROGRESS" },
  },
  {
    id: "L-9914",
    time: "9 Des 20.06.03",
    target: "TGT-000315",
    p: "ig",
    icon: "mdi:instagram",
    attempt: "3/3",
    status: "Gagal",
    summary: "400 · ERROR container",
    req: { endpoint: "POST /{ig-user-id}/media", media_type: "STORIES" },
    res: {
      error: {
        code: 2207026,
        message: "Video tidak memenuhi spesifikasi durasi",
      },
    },
  },
  {
    id: "L-9913",
    time: "9 Des 20.03.01",
    target: "TGT-000315",
    p: "ig",
    icon: "mdi:instagram",
    attempt: "2/3",
    status: "Gagal",
    summary: "400 · ERROR container",
    req: { endpoint: "POST /{ig-user-id}/media", media_type: "STORIES" },
    res: { error: { code: 2207026 } },
  },
  {
    id: "L-9911",
    time: "9 Des 20.00.22",
    target: "TGT-000312",
    p: "fb",
    icon: "mdi:facebook",
    attempt: "1/3",
    status: "Berhasil",
    summary: "200 · video_reels finish",
    req: { endpoint: "POST /{page-id}/video_reels", upload_phase: "finish" },
    res: { success: true, post_id: "1029…771" },
  },
  {
    id: "L-9907",
    time: "9 Des 12.15.09",
    target: "TGT-000314",
    p: "th",
    icon: "simple-icons:threads",
    attempt: "1/3",
    status: "Berhasil",
    summary: "200 · threads_publish",
    req: { endpoint: "POST /{threads-user-id}/threads_publish" },
    res: { id: "1795…004" },
  },
];
const AUDIT = [
  {
    time: "10 Des 09.00",
    action: "post.publish",
    entity: "TGT-000318",
    meta: "instagram · reels",
    ip: "a3f9…e21",
  },
  {
    time: "9 Des 21.14",
    action: "social.refresh_failed",
    entity: "threads · @rinaracik",
    meta: "token kedaluwarsa, notifikasi dikirim",
    ip: "scheduler",
  },
  {
    time: "9 Des 20.06",
    action: "post.retry_exhausted",
    entity: "TGT-000315",
    meta: "3 percobaan gagal",
    ip: "worker",
  },
  {
    time: "8 Des 10.22",
    action: "credential.update",
    entity: "shopee_credentials",
    meta: "secret diganti, terverifikasi",
    ip: "a3f9…e21",
  },
  {
    time: "3 Des 16.40",
    action: "social.connect",
    entity: "facebook_page · Racik Rumah Rina",
    meta: "scope pages_manage_posts, pages_read_engagement",
    ip: "a3f9…e21",
  },
  {
    time: "3 Des 16.31",
    action: "social.connect",
    entity: "instagram · @rinaracik",
    meta: "scope instagram_business_content_publish",
    ip: "a3f9…e21",
  },
];
const ENGAGE = [
  {
    time: "10 Des 09.42",
    p: "ig",
    icon: "mdi:instagram",
    type: "Private reply",
    source: "@dewi.masak · Review rice cooker",
    text: "Halo kak! Link-nya sudah aku kirim lewat DM ya 🙌",
    status: "Terkirim",
  },
  {
    time: "10 Des 09.20",
    p: "th",
    icon: "simple-icons:threads",
    type: "Balasan komentar",
    source: "@raka_p · Rice cooker 0,8 L",
    text: "Harga terbaru bisa dicek langsung di link no. 12 di bio ya kak.",
    status: "Terkirim",
  },
  {
    time: "10 Des 08.57",
    p: "fb",
    icon: "mdi:facebook",
    type: "Balasan komentar",
    source: "Sri Wahyuni · Rak sepatu lipat",
    text: "Siap kak, cek DM ya.",
    status: "Menunggu batas",
  },
  {
    time: "10 Des 08.10",
    p: "ig",
    icon: "mdi:instagram",
    type: "Private reply",
    source: "@fajar.home · Set pisau dapur",
    text: "Sudah aku DM linknya kak!",
    status: "Gagal",
  },
  {
    time: "7 Des 19.02",
    p: "th",
    icon: "simple-icons:threads",
    type: "Outbound (disetujui)",
    source: "@ibu.hemat",
    text: "Aku pakai yang 0,8 L sudah 4 bulan, anti lengketnya masih oke.",
    status: "Terkirim",
  },
];
const TONE = {
  Berhasil: "ok",
  Terkirim: "ok",
  Diproses: "run",
  Gagal: "bad",
  "Menunggu batas": "wait",
};

export default function Page() {
  const [tab, setTab] = useState("publish");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [open, setOpen] = useState("L-9914");
  const q = query.trim().toLowerCase();
  const match = (text, st) =>
    (!q || text.toLowerCase().includes(q)) &&
    (status === "Semua status" || !st || st === status);
  const publish = useMemo(
    () =>
      PUBLISH.filter((r) =>
        match(`${r.id} ${r.target} ${r.summary}`, r.status),
      ),
    [q, status],
  );
  const audit = useMemo(
    () => AUDIT.filter((r) => match(`${r.action} ${r.entity} ${r.meta}`)),
    [q],
  );
  const engage = useMemo(
    () =>
      ENGAGE.filter((r) => match(`${r.source} ${r.text} ${r.type}`, r.status)),
    [q, status],
  );
  const statuses =
    tab === "publish"
      ? ["Semua status", "Berhasil", "Diproses", "Gagal"]
      : ["Semua status", "Terkirim", "Menunggu batas", "Gagal"];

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
          <iconify-icon icon="lucide:lock" aria-hidden="true"></iconify-icon>IP
          disimpan sebagai hash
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
              Publish log <span className="sc-count">{PUBLISH.length}</span>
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
              Audit log <span className="sc-count">{AUDIT.length}</span>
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
              Engagement <span className="sc-count">{ENGAGE.length}</span>
            </button>
          </div>
          <div className="rw-tools">
            <label className="sc-search">
              <iconify-icon
                icon="lucide:search"
                aria-hidden="true"
              ></iconify-icon>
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
                defaultValue="7 hari terakhir"
              >
                {["Hari ini", "7 hari terakhir", "30 hari terakhir"].map(
                  (o) => (
                    <option key={o}>{o}</option>
                  ),
                )}
              </select>
            </label>
          </div>
        </div>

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
                          <iconify-icon
                            icon="lucide:chevron-right"
                            aria-hidden="true"
                          ></iconify-icon>
                        </button>
                      </td>
                      <td
                        className="sc-num sc-caption"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {r.time}
                      </td>
                      <td className="sc-id">{r.id}</td>
                      <td>
                        <span className="sc-row" style={{ flexWrap: "nowrap" }}>
                          <span
                            className="sc-plat"
                            data-p={r.p}
                            aria-hidden="true"
                          >
                            <iconify-icon icon={r.icon}></iconify-icon>
                          </span>
                          <span className="sc-id">{r.target}</span>
                        </span>
                      </td>
                      <td className="sc-num">{r.attempt}</td>
                      <td>
                        <span className="sc-status" data-tone={TONE[r.status]}>
                          {r.status}
                        </span>
                      </td>
                      <td className="sc-caption">{r.summary}</td>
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
                              <pre>{JSON.stringify(r.req, null, 2)}</pre>
                            </div>
                            <div>
                              <p
                                className="sc-field__label"
                                style={{ margin: "4px 0 6px" }}
                              >
                                response_summary
                              </p>
                              <pre>{JSON.stringify(r.res, null, 2)}</pre>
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
                    <tr key={r.time + r.action}>
                      <td
                        className="sc-num sc-caption"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {r.time}
                      </td>
                      <td>
                        <span
                          className={`sc-chip ${r.action.includes("fail") || r.action.includes("exhausted") ? "sc-chip--bad" : ""}`}
                        >
                          <span className="rw-action">{r.action}</span>
                        </span>
                      </td>
                      <td>{r.entity}</td>
                      <td className="sc-caption">{r.meta}</td>
                      <td className="sc-id">{r.ip}</td>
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
                    <tr key={r.time + r.source}>
                      <td
                        className="sc-num sc-caption"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {r.time}
                      </td>
                      <td>
                        <span className="sc-row" style={{ flexWrap: "nowrap" }}>
                          <span
                            className="sc-plat"
                            data-p={r.p}
                            aria-hidden="true"
                          >
                            <iconify-icon icon={r.icon}></iconify-icon>
                          </span>
                          {r.type}
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "220px" }}
                        >
                          {r.source}
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "300px" }}
                        >
                          {r.text}
                        </span>
                      </td>
                      <td>
                        <span className="sc-status" data-tone={TONE[r.status]}>
                          {r.status}
                        </span>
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
