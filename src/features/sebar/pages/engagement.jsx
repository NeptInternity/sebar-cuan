"use client";
/* Ported from design/engagement.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/engagement.css";
import { useEffect, useRef, useState } from "react";
import { PLATFORM_LABEL, TASK_STATUS_LABEL } from "@/lib/sebar/labels";
import { api } from "../api";
import { PLAT } from "../ui";

const STATUS_TONE = {
  sent: "ok",
  queued: "run",
  waiting_limit: "wait",
  awaiting_approval: "wait",
  failed: "bad",
  rejected: "bad",
  skipped: "wait",
};
const percent = ({ used, limit }) =>
  `${Math.min(100, (used / Math.max(1, limit)) * 100)}%`;
const lines = (value) =>
  String(value || "")
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);

export default function Page() {
  const [tab, setTab] = useState("antrean");
  const [stats, setStats] = useState(null);
  const [queue, setQueue] = useState([]);
  const [rules, setRules] = useState([]);
  const [threads, setThreads] = useState([]);
  const [replies, setReplies] = useState({});
  const [keyword, setKeyword] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState("");
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4000);
  };
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    Promise.all([
      api("/api/engagement/stats"),
      api("/api/engagement/tasks?direction=inbound&limit=50"),
      api("/api/engagement/rules"),
      api(
        "/api/engagement/tasks?direction=outbound&status=awaiting_approval&limit=50",
      ),
    ])
      .then(([s, q, r, t]) => {
        setStats(s.data);
        setQueue(q.data);
        setRules(r.data);
        setThreads(t.data);
      })
      .catch((error) => notify(error.message));
  }, [version]);

  const run = async (key, request, message) => {
    setBusy(key);
    let ok = false;
    try {
      await request();
      if (message) notify(message);
      reload();
      ok = true;
    } catch (error) {
      notify(error.message);
    }
    setBusy("");
    return ok;
  };
  const addRule = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = {
      name: String(data.get("name")),
      platforms: data.getAll("platforms"),
      keywords: String(data.get("keywords") || "")
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      replyTemplates: lines(data.get("templates")),
      dailyLimit: Number(data.get("limit")) || 50,
      sendPrivateReply: data.get("dm") === "on",
    };
    if (
      !body.platforms.length ||
      !body.keywords.length ||
      !body.replyTemplates.length
    ) {
      notify(
        "Pilih platform, lalu isi minimal satu kata kunci dan satu template",
      );
      return;
    }
    run(
      "rule",
      () => api("/api/engagement/rules", { method: "POST", body }),
      "Aturan baru aktif",
    ).then((ok) => ok && setCreating(false));
  };
  const toggleOutbound = (enabled) =>
    run(
      "outbound",
      () =>
        api("/api/settings", {
          method: "PATCH",
          body: { outboundEnabled: enabled },
        }),
      enabled
        ? "Outbound Threads diaktifkan"
        : "Outbound Threads dinonaktifkan",
    );
  const search = async (event) => {
    event.preventDefault();
    setBusy("search");
    try {
      const { data } = await api("/api/engagement/outbound/search", {
        method: "POST",
        body: { keyword },
      });
      notify(
        data.length
          ? `${data.length} postingan ditemukan`
          : "Tidak ada postingan baru untuk kata kunci ini",
      );
      reload();
    } catch (error) {
      notify(error.message);
    }
    setBusy("");
  };
  const approve = (item) =>
    run(
      item.id,
      () =>
        api(`/api/engagement/tasks/${item.id}/approve`, {
          method: "POST",
          body: { reply: replies[item.id] ?? item.suggestedReply },
        }),
      `Balasan ke ${item.sourceAuthor} disetujui dan masuk antrean kirim`,
    );
  const reject = (item) =>
    run(
      item.id,
      () => api(`/api/engagement/tasks/${item.id}/reject`, { method: "POST" }),
      "Dilewati",
    );
  const limits = stats?.limits;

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
      </div>

      {limits ? (
        <div className="eg-stats">
          <div className="eg-stat">
            <span className="sc-caption">Balasan komentar 24 jam</span>
            <strong className="sc-num">
              {limits.commentReply.used}
              <span className="sc-caption"> / {limits.commentReply.limit}</span>
            </strong>
            <div
              className="sc-meter"
              role="meter"
              aria-label="Balasan komentar"
              aria-valuemin={0}
              aria-valuemax={limits.commentReply.limit}
              aria-valuenow={limits.commentReply.used}
            >
              <span style={{ width: percent(limits.commentReply) }}></span>
            </div>
          </div>
          <div className="eg-stat">
            <span className="sc-caption">Private reply DM</span>
            <strong className="sc-num">
              {limits.privateReply.used}
              <span className="sc-caption"> / {limits.privateReply.limit}</span>
            </strong>
            <div
              className="sc-meter"
              role="meter"
              aria-label="Private reply"
              aria-valuemin={0}
              aria-valuemax={limits.privateReply.limit}
              aria-valuenow={limits.privateReply.used}
            >
              <span style={{ width: percent(limits.privateReply) }}></span>
            </div>
          </div>
          <div className="eg-stat">
            <span className="sc-caption">Menunggu batas harian</span>
            <strong className="sc-num">{stats.waiting}</strong>
            <span className="sc-caption">Dikirim saat kuota tersedia</span>
          </div>
          <div className="eg-stat">
            <span className="sc-caption">Gagal 7 hari</span>
            <strong className="sc-num" style={{ color: "var(--sc-red)" }}>
              {stats.failed7d}
            </strong>
            <span className="sc-caption">Detail di riwayat log</span>
          </div>
        </div>
      ) : null}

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
              <Icon icon="lucide:plus" aria-hidden="true" />
              Aturan baru
            </button>
          ) : null}
          {tab === "outbound" && stats ? (
            <label className="sc-switch">
              <input
                type="checkbox"
                checked={stats.outboundEnabled}
                disabled={busy === "outbound"}
                onChange={(event) => toggleOutbound(event.target.checked)}
              />
              <span className="sc-switch__track" aria-hidden="true"></span>
              {stats.outboundEnabled ? "Aktif" : "Nonaktif"}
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
                  <th scope="col">Balasan</th>
                  <th scope="col">Status</th>
                  <th scope="col">Waktu</th>
                  <th scope="col">
                    <span className="sc-sr">Tindakan</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {queue.length ? (
                  queue.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span
                          className="sc-row"
                          style={{ flexWrap: "nowrap", gap: "10px" }}
                        >
                          <span
                            className="sc-plat"
                            data-p={PLAT[item.platform].p}
                            aria-hidden="true"
                          >
                            <Icon icon={PLAT[item.platform].icon} />
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <strong style={{ fontSize: "12px" }}>
                              {item.sourceAuthor}
                            </strong>
                            <q className="eg-quote">{item.sourceText}</q>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "170px" }}
                        >
                          {item.sourcePostTitle ?? "—"}
                        </span>
                      </td>
                      <td>
                        {item.ruleName ? (
                          <span className="sc-chip">{item.ruleName}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="sc-caption">
                        <span
                          className="sc-trunc"
                          style={{ maxWidth: "220px" }}
                        >
                          {item.finalReply ?? item.suggestedReply}
                        </span>
                        {item.privateMessage ? (
                          <span className="sc-sub">+ private reply</span>
                        ) : null}
                      </td>
                      <td>
                        <span
                          className="sc-status"
                          data-tone={STATUS_TONE[item.status]}
                        >
                          {TASK_STATUS_LABEL[item.status] ?? item.status}
                        </span>
                        {item.error ? (
                          <span className="sc-sub">{item.error}</span>
                        ) : null}
                      </td>
                      <td
                        className="sc-num sc-caption"
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {new Date(item.createdAt).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {["queued", "waiting_limit"].includes(item.status) ? (
                          <button
                            type="button"
                            className="sc-btn sc-btn--light sc-btn--sm"
                            disabled={busy === item.id}
                            onClick={() => reject(item)}
                          >
                            Lewati
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="sc-empty">
                      Belum ada komentar masuk. Komentar dari postinganmu muncul
                      di sini lewat webhook Meta.
                    </td>
                  </tr>
                )}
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
                    maxLength={80}
                    required
                  />
                </label>
                <fieldset
                  className="sc-field"
                  style={{ border: 0, margin: 0, padding: 0 }}
                >
                  <legend className="sc-field__label">Platform</legend>
                  <span className="sc-row">
                    {Object.keys(PLAT).map((p) => (
                      <label key={p} className="sc-row" style={{ gap: "6px" }}>
                        <input
                          type="checkbox"
                          name="platforms"
                          value={p}
                          defaultChecked={p === "instagram"}
                        />
                        {PLATFORM_LABEL[p]}
                      </label>
                    ))}
                  </span>
                </fieldset>
                <label className="sc-field eg-wide">
                  <span className="sc-field__label">Kata kunci pemicu</span>
                  <input
                    name="keywords"
                    className="sc-input"
                    placeholder="mau, link, minat"
                  />
                  <span className="sc-field__hint">
                    Pisahkan dengan koma. Huruf besar/kecil diabaikan. Berlaku
                    untuk semua postinganmu.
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
                      "Halo kak! Link sudah aku kirim lewat DM ya\nSiap kak, cek DM ya. Produknya no. {bio} di bio"
                    }
                  ></textarea>
                  <span className="sc-field__hint">
                    Bisa memakai {"{nama}"}, {"{produk}"}, {"{bio}"}, {"{link}"}
                    .
                  </span>
                </label>
                <label className="sc-field">
                  <span className="sc-field__label">Batas harian</span>
                  <input
                    name="limit"
                    type="number"
                    min="1"
                    max={limits?.commentReply.limit ?? 200}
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
                  <button
                    type="submit"
                    className="sc-btn sc-btn--dark"
                    disabled={busy === "rule"}
                  >
                    Simpan aturan
                  </button>
                </div>
              </form>
            ) : null}
            <div className="eg-rules">
              {rules.length ? (
                rules.map((rule) => (
                  <article
                    key={rule.id}
                    className="eg-rule"
                    data-active={rule.isActive ? "true" : "false"}
                  >
                    <div className="eg-rule__head">
                      <div style={{ minWidth: 0 }}>
                        <h2 style={{ fontSize: "15px", fontWeight: 600 }}>
                          {rule.name}
                        </h2>
                        <p className="sc-caption">
                          {rule.platforms
                            .map((p) => PLATFORM_LABEL[p])
                            .join(" · ")}{" "}
                          ·{" "}
                          {rule.mode === "outbound"
                            ? "Outbound"
                            : rule.postScope === "all"
                              ? "Semua postingan"
                              : "Satu postingan"}
                        </p>
                      </div>
                      <label className="sc-switch">
                        <input
                          type="checkbox"
                          checked={rule.isActive}
                          disabled={busy === rule.id}
                          onChange={(event) =>
                            run(rule.id, () =>
                              api(`/api/engagement/rules/${rule.id}`, {
                                method: "PATCH",
                                body: { isActive: event.target.checked },
                              }),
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
                      {rule.sendPrivateReply ? (
                        <span className="sc-chip sc-chip--accent">
                          <Icon icon="lucide:send" aria-hidden="true" />
                          Private reply
                        </span>
                      ) : null}
                    </div>
                    <p className="eg-template">
                      {rule.replyTemplates[0]}
                      <span className="sc-sub" style={{ marginTop: "4px" }}>
                        {rule.replyTemplates.length} variasi template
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
                          {rule.sentToday} / {rule.dailyLimit}
                        </span>
                      </div>
                      <div
                        className="sc-meter"
                        role="meter"
                        aria-label={`Pemakaian ${rule.name}`}
                        aria-valuemin={0}
                        aria-valuemax={rule.dailyLimit}
                        aria-valuenow={rule.sentToday}
                      >
                        <span
                          style={{
                            width: percent({
                              used: rule.sentToday,
                              limit: rule.dailyLimit,
                            }),
                          }}
                        ></span>
                      </div>
                    </div>
                  </article>
                ))
              ) : !creating ? (
                <div className="sc-panel sc-empty">
                  Belum ada aturan. Buat aturan supaya komentar dengan kata
                  kunci tertentu dibalas otomatis.
                </div>
              ) : null}
            </div>
          </>
        ) : null}

        {tab === "outbound" ? (
          stats?.outboundEnabled ? (
            <div className="sc-stack" style={{ marginTop: "16px" }}>
              <form
                className="sc-row"
                style={{ justifyContent: "space-between" }}
                onSubmit={search}
              >
                <span className="sc-row">
                  <label
                    className="sc-search"
                    style={{ width: "320px", maxWidth: "100%" }}
                  >
                    <Icon icon="lucide:search" aria-hidden="true" />
                    <span className="sc-sr">Kata kunci Threads</span>
                    <input
                      type="search"
                      value={keyword}
                      minLength={2}
                      maxLength={60}
                      required
                      placeholder="mis. rekomendasi rice cooker"
                      onChange={(event) => setKeyword(event.target.value)}
                    />
                  </label>
                  <button
                    type="submit"
                    className="sc-btn sc-btn--dark sc-btn--sm"
                    disabled={busy === "search"}
                  >
                    {busy === "search" ? "Mencari…" : "Cari"}
                  </button>
                </span>
                <span className="sc-chip sc-num">
                  {limits.outbound.used} / {limits.outbound.limit} balasan hari
                  ini
                </span>
              </form>
              {threads.length ? (
                threads.map((item) => (
                  <article key={item.id} className="eg-thread">
                    <div>
                      <p className="sc-field__label">{item.sourceAuthor}</p>
                      <p
                        className="eg-thread__post"
                        style={{ marginTop: "6px" }}
                      >
                        {item.sourceText}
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
                          maxLength={500}
                          value={replies[item.id] ?? item.suggestedReply}
                          onChange={(event) =>
                            setReplies((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                        ></textarea>
                      </label>
                      <div
                        className="sc-row"
                        style={{ justifyContent: "flex-end" }}
                      >
                        <button
                          type="button"
                          className="sc-btn sc-btn--ghost sc-btn--sm"
                          disabled={busy === item.id}
                          onClick={() => reject(item)}
                        >
                          Lewati
                        </button>
                        <button
                          type="button"
                          className="sc-btn sc-btn--dark sc-btn--sm"
                          disabled={
                            busy === item.id ||
                            !(replies[item.id] ?? item.suggestedReply).trim()
                          }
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
                  Belum ada saran yang perlu ditinjau. Cari kata kunci untuk
                  menemukan postingan Threads.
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
                <Icon icon="simple-icons:threads" />
              </span>
              <div>
                <h2 style={{ fontSize: "16px", fontWeight: 600 }}>
                  Outbound Threads sedang nonaktif
                </h2>
                <ul>
                  <li>
                    <Icon icon="lucide:search" aria-hidden="true" />
                    Cari postingan lewat keyword search resmi Threads.
                  </li>
                  <li>
                    <Icon icon="lucide:user-check" aria-hidden="true" />
                    Setiap balasan wajib kamu setujui satu per satu.
                  </li>
                  <li>
                    <Icon icon="lucide:gauge" aria-hidden="true" />
                    Maksimal {limits?.outbound.limit ?? 10} balasan per hari,
                    dan semua aktivitas dicatat di log.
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
