import { useRef, useState } from "react";

export const css = `
.eg-stats { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:12px; margin-bottom:16px; }
.eg-stat { display:flex; flex-direction:column; gap:10px; padding:16px; border-radius:20px; background:var(--sc-card); }
.eg-stat strong { font-size:26px; font-weight:600; line-height:1; }
.eg-table { min-width:860px; }
.eg-quote { display:block; max-width:260px; overflow:hidden; font-style:normal; text-overflow:ellipsis; white-space:nowrap; }
.eg-rules { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; margin-top:16px; }
.eg-rule { display:flex; flex-direction:column; gap:12px; padding:16px; border-radius:16px; background:var(--sc-panel); }
.eg-rule[data-active="false"] { opacity:0.7; }
.eg-rule__head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
.eg-template { padding:10px 12px; border-radius:12px; background:var(--sc-card); font-size:12px; line-height:1.5; }
.eg-form { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:16px; padding:16px; border-radius:16px; box-shadow:inset 0 0 0 1px var(--sc-line); }
.eg-form .eg-wide { grid-column:1 / -1; }
.eg-off { display:flex; gap:16px; align-items:flex-start; padding:20px; border-radius:16px; background:var(--sc-panel); }
.eg-off ul { display:grid; gap:6px; margin-top:10px; font-size:13px; }
.eg-off li { display:flex; gap:8px; }
.eg-thread { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:16px; padding:16px; border-radius:16px; background:var(--sc-panel); }
.eg-thread__post { padding:12px; border-radius:12px; background:var(--sc-card); font-size:13px; line-height:1.5; }
@media (max-width: 1180px) { .eg-stats { grid-template-columns:repeat(2, minmax(0,1fr)); } .eg-rules { grid-template-columns:minmax(0,1fr); } }
@media (max-width: 760px) { .eg-form, .eg-thread { grid-template-columns:minmax(0,1fr); } .eg-off { flex-direction:column; } }
`;

const QUEUE = [
  {
    id: "c1",
    p: "ig",
    icon: "mdi:instagram",
    post: "Review rice cooker mini",
    user: "@dewi.masak",
    text: "mau kak link nya dong",
    rule: "Minta link",
    action: "Private reply DM",
    status: "Terkirim",
    time: "09.42",
  },
  {
    id: "c2",
    p: "ig",
    icon: "mdi:instagram",
    post: "Review rice cooker mini",
    user: "@anakkos.bdg",
    text: "Link ada di mana kak?",
    rule: "Minta link",
    action: "Balas komentar + DM",
    status: "Terkirim",
    time: "09.38",
  },
  {
    id: "c3",
    p: "th",
    icon: "simple-icons:threads",
    post: "Rice cooker 0,8 L",
    user: "@raka_p",
    text: "harganya berapa ya sekarang",
    rule: "Tanya harga",
    action: "Balas komentar",
    status: "Terkirim",
    time: "09.20",
  },
  {
    id: "c4",
    p: "fb",
    icon: "mdi:facebook",
    post: "Rak sepatu lipat",
    user: "Sri Wahyuni",
    text: "Mau kak, kirim link",
    rule: "Minta link",
    action: "Balas komentar",
    status: "Menunggu batas",
    time: "08.57",
  },
  {
    id: "c5",
    p: "ig",
    icon: "mdi:instagram",
    post: "Set pisau dapur",
    user: "@fajar.home",
    text: "link pls",
    rule: "Minta link",
    action: "Private reply DM",
    status: "Gagal",
    time: "08.10",
    error: "Jendela private reply 7 hari sudah lewat",
  },
];
const STATUS_TONE = { Terkirim: "ok", "Menunggu batas": "wait", Gagal: "bad" };
const RULES = [
  {
    id: "r1",
    name: "Minta link",
    platforms: ["Instagram", "Facebook Page", "Threads"],
    keywords: ["mau", "link", "minat", "beli di mana"],
    templates: [
      "Halo kak! Link-nya sudah aku kirim lewat DM ya 🙌",
      "Siap kak, cek DM ya. Produknya juga ada di no. {bio} di bio.",
      "Sudah aku DM linknya kak, makasih sudah mampir!",
    ],
    limit: 200,
    used: 64,
    scope: "Semua postingan",
    dm: true,
    active: true,
  },
  {
    id: "r2",
    name: "Tanya harga",
    platforms: ["Instagram", "Threads"],
    keywords: ["harga", "berapa", "hrg"],
    templates: [
      "Harga terbaru bisa dicek langsung di link no. {bio} di bio ya kak, sering ada voucher.",
    ],
    limit: 100,
    used: 18,
    scope: "Semua postingan",
    dm: false,
    active: true,
  },
  {
    id: "r3",
    name: "Promo 12.12 · rice cooker",
    platforms: ["Instagram"],
    keywords: ["promo", "diskon", "12.12"],
    templates: ["Promo 12.12 lagi jalan kak! Cek DM untuk link-nya."],
    limit: 50,
    used: 0,
    scope: "Satu postingan · Review rice cooker mini",
    dm: true,
    active: false,
  },
];
const THREADS = [
  {
    id: "o1",
    author: "@ibu.hemat",
    text: "Ada rekomendasi rice cooker kecil buat berdua? Yang awet dan gak lengket.",
    reply:
      "Aku pakai yang 0,8 L sudah 4 bulan, anti lengketnya masih oke. Ulasanku ada di profil kalau mau lihat 🙏",
  },
  {
    id: "o2",
    author: "@kosankeren",
    text: "butuh rak sepatu yang gak makan tempat, ada ide?",
    reply:
      "Coba rak lipat 5 susun, bisa dilipat kalau lagi gak dipakai. Aku pernah review, detailnya di profil.",
  },
];

export default function Page() {
  const [tab, setTab] = useState("antrean");
  const [queue, setQueue] = useState(QUEUE);
  const [rules, setRules] = useState(RULES);
  const [creating, setCreating] = useState(false);
  const [outbound, setOutbound] = useState(false);
  const [threads, setThreads] = useState(THREADS);
  const [sent, setSent] = useState(3);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const addRule = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const keywords = String(data.get("keywords") || "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    const templates = String(data.get("templates") || "")
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!keywords.length || !templates.length) {
      notify("Isi minimal satu kata kunci dan satu template");
      return;
    }
    setRules((current) => [
      ...current,
      {
        id: `r${Date.now()}`,
        name: String(data.get("name") || "Aturan baru"),
        platforms: ["Instagram"],
        keywords,
        templates,
        limit: Number(data.get("limit")) || 50,
        used: 0,
        scope: String(data.get("scope")),
        dm: data.get("dm") === "on",
        active: true,
      },
    ]);
    setCreating(false);
    notify("Aturan baru aktif");
  };
  const approve = (item) => {
    if (sent >= 10) {
      notify("Batas 10 balasan outbound hari ini sudah tercapai");
      return;
    }
    setThreads((current) => current.filter((t) => t.id !== item.id));
    setSent((n) => n + 1);
    notify(`Balasan ke ${item.author} dikirim dan dicatat di log`);
  };

  return (
    <div data-node-id="engagement.page">
      <div className="sc-head">
        <div>
          <h1>Engagement</h1>
          <p>
            Balas komentar dan kirim private reply otomatis, hanya untuk
            postingan milik sendiri.
          </p>
        </div>
        <span className="sc-mode">
          <iconify-icon
            icon="lucide:shield-check"
            aria-hidden="true"
          ></iconify-icon>
          Webhook Meta aktif · signature diverifikasi
        </span>
      </div>

      <div className="eg-stats">
        <div className="eg-stat">
          <span className="sc-caption">Balasan komentar hari ini</span>
          <strong className="sc-num">
            64<span className="sc-caption"> / 200</span>
          </strong>
          <div
            className="sc-meter"
            role="meter"
            aria-label="Balasan komentar"
            aria-valuemin={0}
            aria-valuemax={200}
            aria-valuenow={64}
          >
            <span style={{ width: "32%" }}></span>
          </div>
        </div>
        <div className="eg-stat">
          <span className="sc-caption">Private reply DM</span>
          <strong className="sc-num">
            21<span className="sc-caption"> / 50</span>
          </strong>
          <div
            className="sc-meter"
            role="meter"
            aria-label="Private reply"
            aria-valuemin={0}
            aria-valuemax={50}
            aria-valuenow={21}
          >
            <span style={{ width: "42%" }}></span>
          </div>
        </div>
        <div className="eg-stat">
          <span className="sc-caption">Menunggu batas harian</span>
          <strong className="sc-num">
            {queue.filter((q) => q.status === "Menunggu batas").length}
          </strong>
          <span className="sc-caption">Dikirim saat kuota tersedia</span>
        </div>
        <div className="eg-stat">
          <span className="sc-caption">Gagal hari ini</span>
          <strong className="sc-num" style={{ color: "var(--sc-red)" }}>
            {queue.filter((q) => q.status === "Gagal").length}
          </strong>
          <span className="sc-caption">Detail di riwayat log</span>
        </div>
      </div>

      <section className="sc-card" data-node-id="engagement.panel">
        <div className="sc-card__head">
          <div
            className="sc-tabs sc-tabs--panel"
            role="tablist"
            aria-label="Bagian engagement"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "antrean"}
              onClick={() => setTab("antrean")}
            >
              Antrean & riwayat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "aturan"}
              onClick={() => setTab("aturan")}
            >
              Aturan <span className="sc-count">{rules.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "outbound"}
              onClick={() => setTab("outbound")}
            >
              Outbound Threads
            </button>
          </div>
          {tab === "aturan" && !creating ? (
            <button
              type="button"
              className="sc-btn sc-btn--dark sc-btn--sm"
              onClick={() => setCreating(true)}
            >
              <iconify-icon
                icon="lucide:plus"
                aria-hidden="true"
              ></iconify-icon>
              Aturan baru
            </button>
          ) : null}
          {tab === "outbound" ? (
            <label className="sc-switch">
              <input
                type="checkbox"
                checked={outbound}
                onChange={(event) => {
                  setOutbound(event.target.checked);
                  notify(
                    event.target.checked
                      ? "Outbound Threads diaktifkan"
                      : "Outbound Threads dinonaktifkan",
                  );
                }}
              />
              <span className="sc-switch__track" aria-hidden="true"></span>
              {outbound ? "Aktif" : "Nonaktif"}
            </label>
          ) : null}
        </div>

        {tab === "antrean" ? (
          <div className="sc-table-wrap" style={{ marginTop: "16px" }}>
            <table className="sc-table eg-table">
              <thead>
                <tr>
                  <th scope="col">Komentar</th>
                  <th scope="col">Postingan</th>
                  <th scope="col">Aturan</th>
                  <th scope="col">Aksi</th>
                  <th scope="col">Status</th>
                  <th scope="col">Jam</th>
                  <th scope="col">
                    <span className="sc-sr">Tindakan</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {queue.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span
                        className="sc-row"
                        style={{ flexWrap: "nowrap", gap: "10px" }}
                      >
                        <span
                          className="sc-plat"
                          data-p={item.p}
                          aria-hidden="true"
                        >
                          <iconify-icon icon={item.icon}></iconify-icon>
                        </span>
                        <span style={{ minWidth: 0 }}>
                          <strong style={{ fontSize: "12px" }}>
                            {item.user}
                          </strong>
                          <q className="eg-quote">{item.text}</q>
                        </span>
                      </span>
                    </td>
                    <td>
                      <span className="sc-trunc" style={{ maxWidth: "170px" }}>
                        {item.post}
                      </span>
                    </td>
                    <td>
                      <span className="sc-chip">{item.rule}</span>
                    </td>
                    <td className="sc-caption">{item.action}</td>
                    <td>
                      <span
                        className="sc-status"
                        data-tone={STATUS_TONE[item.status]}
                      >
                        {item.status}
                      </span>
                      {item.error ? (
                        <span className="sc-sub">{item.error}</span>
                      ) : null}
                    </td>
                    <td className="sc-num sc-caption">{item.time}</td>
                    <td style={{ textAlign: "right" }}>
                      {item.status === "Menunggu batas" ? (
                        <button
                          type="button"
                          className="sc-btn sc-btn--light sc-btn--sm"
                          onClick={() => {
                            setQueue((current) =>
                              current.map((q) =>
                                q.id === item.id
                                  ? { ...q, status: "Terkirim" }
                                  : q,
                              ),
                            );
                            notify("Balasan dikirim manual");
                          }}
                        >
                          Kirim sekarang
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === "aturan" ? (
          <>
            {creating ? (
              <form
                className="eg-form"
                onSubmit={addRule}
                aria-label="Aturan baru"
              >
                <label className="sc-field">
                  <span className="sc-field__label">Nama aturan</span>
                  <input
                    name="name"
                    className="sc-input"
                    placeholder="mis. Minta link"
                    required
                  />
                </label>
                <label className="sc-field">
                  <span className="sc-field__label">Berlaku untuk</span>
                  <select
                    name="scope"
                    className="sc-select"
                    style={{ minHeight: "40px" }}
                  >
                    <option>Semua postingan</option>
                    <option>Satu postingan · Review rice cooker mini</option>
                  </select>
                </label>
                <label className="sc-field eg-wide">
                  <span className="sc-field__label">Kata kunci pemicu</span>
                  <input
                    name="keywords"
                    className="sc-input"
                    placeholder="mau, link, minat"
                  />
                  <span className="sc-field__hint">
                    Pisahkan dengan koma. Huruf besar/kecil diabaikan.
                  </span>
                </label>
                <label className="sc-field eg-wide">
                  <span className="sc-field__label">
                    Template balasan (satu per baris, dipilih bergantian)
                  </span>
                  <textarea
                    name="templates"
                    className="sc-input"
                    placeholder={
                      "Halo kak! Link sudah aku kirim lewat DM ya\nSiap kak, cek DM ya"
                    }
                  ></textarea>
                </label>
                <label className="sc-field">
                  <span className="sc-field__label">Batas harian</span>
                  <input
                    name="limit"
                    type="number"
                    min="1"
                    max="500"
                    defaultValue="50"
                    className="sc-input"
                  />
                </label>
                <label
                  className="sc-switch"
                  style={{ alignSelf: "end", minHeight: "40px" }}
                >
                  <input name="dm" type="checkbox" defaultChecked />
                  <span className="sc-switch__track" aria-hidden="true"></span>
                  Kirim private reply Instagram
                </label>
                <div
                  className="eg-wide sc-row"
                  style={{ justifyContent: "flex-end" }}
                >
                  <button
                    type="button"
                    className="sc-btn sc-btn--ghost"
                    onClick={() => setCreating(false)}
                  >
                    Batal
                  </button>
                  <button type="submit" className="sc-btn sc-btn--dark">
                    Simpan aturan
                  </button>
                </div>
              </form>
            ) : null}
            <div className="eg-rules">
              {rules.map((rule) => (
                <article
                  key={rule.id}
                  className="eg-rule"
                  data-active={rule.active ? "true" : "false"}
                >
                  <div className="eg-rule__head">
                    <div style={{ minWidth: 0 }}>
                      <h2 style={{ fontSize: "15px", fontWeight: 600 }}>
                        {rule.name}
                      </h2>
                      <p className="sc-caption">
                        {rule.platforms.join(" · ")} · {rule.scope}
                      </p>
                    </div>
                    <label className="sc-switch">
                      <input
                        type="checkbox"
                        checked={rule.active}
                        onChange={(event) =>
                          setRules((current) =>
                            current.map((r) =>
                              r.id === rule.id
                                ? { ...r, active: event.target.checked }
                                : r,
                            ),
                          )
                        }
                      />
                      <span
                        className="sc-switch__track"
                        aria-hidden="true"
                      ></span>
                      <span className="sc-sr">Aktifkan {rule.name}</span>
                    </label>
                  </div>
                  <div className="sc-row">
                    {rule.keywords.map((k) => (
                      <span key={k} className="sc-chip sc-chip--dark">
                        {k}
                      </span>
                    ))}
                    {rule.dm ? (
                      <span className="sc-chip sc-chip--accent">
                        <iconify-icon
                          icon="lucide:send"
                          aria-hidden="true"
                        ></iconify-icon>
                        Private reply
                      </span>
                    ) : null}
                  </div>
                  <p className="eg-template">
                    {rule.templates[0]}
                    <span className="sc-sub" style={{ marginTop: "4px" }}>
                      {rule.templates.length} variasi template
                    </span>
                  </p>
                  <div>
                    <div
                      className="sc-row"
                      style={{
                        justifyContent: "space-between",
                        marginBottom: "6px",
                      }}
                    >
                      <span className="sc-caption">Batas harian</span>
                      <span className="sc-caption sc-num">
                        {rule.used} / {rule.limit}
                      </span>
                    </div>
                    <div
                      className="sc-meter"
                      role="meter"
                      aria-label={`Pemakaian ${rule.name}`}
                      aria-valuemin={0}
                      aria-valuemax={rule.limit}
                      aria-valuenow={rule.used}
                    >
                      <span
                        style={{ width: `${(rule.used / rule.limit) * 100}%` }}
                      ></span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : null}

        {tab === "outbound" ? (
          outbound ? (
            <div className="sc-stack" style={{ marginTop: "16px" }}>
              <div
                className="sc-row"
                style={{ justifyContent: "space-between" }}
              >
                <label
                  className="sc-search"
                  style={{ width: "320px", maxWidth: "100%" }}
                >
                  <iconify-icon
                    icon="lucide:search"
                    aria-hidden="true"
                  ></iconify-icon>
                  <span className="sc-sr">Kata kunci Threads</span>
                  <input type="search" defaultValue="rekomendasi rice cooker" />
                </label>
                <span className="sc-chip sc-num">
                  {sent} / 10 balasan hari ini
                </span>
              </div>
              {threads.length ? (
                threads.map((item) => (
                  <article key={item.id} className="eg-thread">
                    <div>
                      <p className="sc-field__label">{item.author}</p>
                      <p
                        className="eg-thread__post"
                        style={{ marginTop: "6px" }}
                      >
                        {item.text}
                      </p>
                    </div>
                    <div className="sc-stack" style={{ gap: "8px" }}>
                      <label className="sc-field">
                        <span className="sc-field__label">
                          Saran balasan (bisa diedit)
                        </span>
                        <textarea
                          className="sc-input"
                          style={{ minHeight: "80px" }}
                          defaultValue={item.reply}
                        ></textarea>
                      </label>
                      <div
                        className="sc-row"
                        style={{ justifyContent: "flex-end" }}
                      >
                        <button
                          type="button"
                          className="sc-btn sc-btn--ghost sc-btn--sm"
                          onClick={() =>
                            setThreads((current) =>
                              current.filter((t) => t.id !== item.id),
                            )
                          }
                        >
                          Lewati
                        </button>
                        <button
                          type="button"
                          className="sc-btn sc-btn--dark sc-btn--sm"
                          onClick={() => approve(item)}
                        >
                          Setujui & kirim
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div className="sc-panel sc-empty">
                  Semua saran sudah ditinjau. Cari kata kunci lain untuk
                  menemukan postingan baru.
                </div>
              )}
            </div>
          ) : (
            <div className="eg-off" style={{ marginTop: "16px" }}>
              <span
                className="sc-plat"
                data-p="th"
                style={{ width: "40px", height: "40px", fontSize: "20px" }}
                aria-hidden="true"
              >
                <iconify-icon icon="simple-icons:threads"></iconify-icon>
              </span>
              <div>
                <h2 style={{ fontSize: "16px", fontWeight: 600 }}>
                  Outbound Threads sedang nonaktif
                </h2>
                <ul>
                  <li>
                    <iconify-icon
                      icon="lucide:search"
                      aria-hidden="true"
                    ></iconify-icon>
                    Cari postingan lewat keyword search resmi Threads.
                  </li>
                  <li>
                    <iconify-icon
                      icon="lucide:user-check"
                      aria-hidden="true"
                    ></iconify-icon>
                    Setiap balasan wajib kamu setujui satu per satu.
                  </li>
                  <li>
                    <iconify-icon
                      icon="lucide:gauge"
                      aria-hidden="true"
                    ></iconify-icon>
                    Maksimal 10 balasan per hari, dan semua aktivitas dicatat di
                    log.
                  </li>
                </ul>
              </div>
            </div>
          )
        ) : null}
      </section>
      {toast ? (
        <div className="sc-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
