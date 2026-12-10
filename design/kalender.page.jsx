import { useMemo, useRef, useState } from "react";

export const css = `
.kl-layout { display:grid; grid-template-columns:minmax(0,1fr) 360px; gap:16px; align-items:start; }
.kl-week { display:grid; grid-template-columns:repeat(7, minmax(0,1fr)); gap:6px; margin-top:16px; }
.kl-dow { padding:0 8px 4px; color:var(--sc-muted); font-size:12px; }
.kl-day { display:flex; min-width:0; min-height:104px; flex-direction:column; gap:4px; padding:8px; border:0; border-radius:14px; background:var(--sc-panel); text-align:left; transition:box-shadow 150ms ease, background-color 150ms ease; }
.kl-day:hover { background:var(--sc-panel-hover); }
.kl-day[aria-pressed="true"] { background:var(--sc-card); box-shadow:inset 0 0 0 2px var(--sc-ink); }
.kl-day[data-muted="true"] { opacity:0.45; }
.kl-day__n { display:flex; align-items:center; justify-content:space-between; font-size:12px; font-weight:600; }
.kl-today { display:grid; place-items:center; width:22px; height:22px; border-radius:50%; background:var(--sc-orange); color:var(--sc-on-dark); }
.kl-pill { display:flex; min-width:0; align-items:center; gap:4px; padding:2px 6px; border-radius:6px; background:var(--sc-card); font-size:10px; }
.kl-pill i { width:6px; height:6px; flex-shrink:0; border-radius:50%; background:currentColor; }
.kl-pill span { overflow:hidden; color:var(--sc-ink); text-overflow:ellipsis; white-space:nowrap; }
.kl-pill[data-tone="ok"] { color:var(--sc-green); } .kl-pill[data-tone="wait"] { color:var(--sc-muted); } .kl-pill[data-tone="run"] { color:var(--sc-amber); } .kl-pill[data-tone="bad"] { color:var(--sc-red); }
.kl-more { color:var(--sc-muted); font-size:10px; }
.kl-legend { display:flex; flex-wrap:wrap; gap:12px; margin-top:14px; }
.kl-item { display:flex; flex-direction:column; gap:8px; padding:12px; border-radius:14px; background:var(--sc-panel); }
.kl-item__top { display:flex; align-items:flex-start; gap:10px; }
.kl-item__time { font-size:13px; font-weight:600; font-variant-numeric:tabular-nums; }
.kl-item__actions { display:flex; flex-wrap:wrap; gap:6px; }
.kl-edit { display:flex; gap:6px; align-items:center; }
.kl-edit input { width:120px; min-height:32px; }
@media (max-width: 1180px) { .kl-layout { grid-template-columns:minmax(0,1fr); } }
@media (max-width: 760px) { .kl-day { min-height:64px; padding:6px; } .kl-pill span, .kl-more { display:none; } .kl-pill { padding:0; background:transparent; } .kl-day { flex-direction:column; } .kl-dow { padding:0 2px; font-size:11px; } }
`;

const P = {
  ig: ["Instagram", "mdi:instagram"],
  fb: ["Facebook Page", "mdi:facebook"],
  th: ["Threads", "simple-icons:threads"],
};
const TONE = {
  Berhasil: "ok",
  Menunggu: "wait",
  Diproses: "run",
  Gagal: "bad",
  Dibatalkan: "wait",
};
const SEED = [
  {
    id: "t301",
    day: 2,
    time: "12.00",
    title: "Kotak makan 3 sekat",
    p: "ig",
    type: "Reels",
    status: "Berhasil",
  },
  {
    id: "t302",
    day: 2,
    time: "12.00",
    title: "Kotak makan 3 sekat",
    p: "th",
    type: "Teks",
    status: "Berhasil",
  },
  {
    id: "t305",
    day: 4,
    time: "19.00",
    title: "Tumbler stainless 900 ml",
    p: "th",
    type: "Video",
    status: "Berhasil",
  },
  {
    id: "t307",
    day: 5,
    time: "08.30",
    title: "Blender portabel USB",
    p: "fb",
    type: "Reel",
    status: "Berhasil",
  },
  {
    id: "t313",
    day: 8,
    time: "18.00",
    title: "Set pisau dapur 6 pcs",
    p: "ig",
    type: "Carousel",
    status: "Berhasil",
  },
  {
    id: "t314",
    day: 9,
    time: "12.15",
    title: "Lampu tidur sensor gerak",
    p: "th",
    type: "Teks",
    status: "Berhasil",
  },
  {
    id: "t315",
    day: 9,
    time: "20.00",
    title: "Rak sepatu lipat 5 susun",
    p: "ig",
    type: "Story",
    status: "Gagal",
    error: "Media container gagal diproses (percobaan 3/3)",
  },
  {
    id: "t312",
    day: 9,
    time: "20.00",
    title: "Rak sepatu lipat 5 susun",
    p: "fb",
    type: "Reel",
    status: "Berhasil",
  },
  {
    id: "t318",
    day: 10,
    time: "09.00",
    title: "Review rice cooker mini",
    p: "ig",
    type: "Reels",
    status: "Berhasil",
  },
  {
    id: "t317",
    day: 10,
    time: "09.00",
    title: "Review rice cooker mini",
    p: "th",
    type: "Video",
    status: "Diproses",
  },
  {
    id: "t316",
    day: 10,
    time: "19.30",
    title: "Tumbler stainless 900 ml",
    p: "fb",
    type: "Reel",
    status: "Menunggu",
  },
  {
    id: "t319",
    day: 10,
    time: "19.30",
    title: "Tumbler stainless 900 ml",
    p: "ig",
    type: "Reels",
    status: "Menunggu",
  },
  {
    id: "t320",
    day: 10,
    time: "21.00",
    title: "Tumbler stainless 900 ml",
    p: "th",
    type: "Teks",
    status: "Menunggu",
  },
  {
    id: "t321",
    day: 11,
    time: "19.30",
    title: "Rice cooker mini · part 2",
    p: "ig",
    type: "Reels",
    status: "Menunggu",
  },
  {
    id: "t322",
    day: 11,
    time: "19.30",
    title: "Rice cooker mini · part 2",
    p: "fb",
    type: "Reel",
    status: "Menunggu",
  },
  {
    id: "t323",
    day: 12,
    time: "12.12",
    title: "Organizer kulkas isi 4",
    p: "ig",
    type: "Feed",
    status: "Menunggu",
  },
  {
    id: "t324",
    day: 12,
    time: "12.12",
    title: "Organizer kulkas isi 4",
    p: "th",
    type: "Carousel",
    status: "Menunggu",
  },
  {
    id: "t326",
    day: 15,
    time: "19.00",
    title: "Set pisau dapur 6 pcs",
    p: "fb",
    type: "Foto",
    status: "Menunggu",
  },
  {
    id: "t328",
    day: 19,
    time: "10.00",
    title: "Blender portabel USB",
    p: "ig",
    type: "Story",
    status: "Menunggu",
  },
];
// Desember 2026 dimulai hari Selasa; minggu dimulai Senin.
const CELLS = [
  { n: 30, muted: true },
  ...Array.from({ length: 31 }, (_, i) => ({ n: i + 1 })),
  { n: 1, muted: true },
  { n: 2, muted: true },
  { n: 3, muted: true },
];

export default function Page() {
  const [posts, setPosts] = useState(SEED);
  const [platform, setPlatform] = useState("all");
  const [day, setDay] = useState(10);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2600);
  };

  const filtered = useMemo(
    () => posts.filter((post) => platform === "all" || post.p === platform),
    [posts, platform],
  );
  const ofDay = (n) =>
    filtered
      .filter((post) => post.day === n)
      .sort((a, b) => a.time.localeCompare(b.time));
  const selected = ofDay(day);
  const update = (id, patch, message) => {
    setPosts((current) =>
      current.map((post) => (post.id === id ? { ...post, ...patch } : post)),
    );
    notify(message);
  };
  const counts = posts.reduce(
    (acc, post) => ({ ...acc, [post.status]: (acc[post.status] || 0) + 1 }),
    {},
  );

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
        <a className="sc-btn sc-btn--dark" href="#/studio">
          <iconify-icon icon="lucide:plus" aria-hidden="true"></iconify-icon>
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
                disabled
              >
                <iconify-icon
                  icon="lucide:chevron-left"
                  aria-hidden="true"
                ></iconify-icon>
              </button>
              <h2
                id="kl-month"
                className="sc-card__title"
                style={{ fontSize: "18px", padding: "0 8px" }}
              >
                Desember 2026
              </h2>
              <button
                type="button"
                className="sc-btn sc-btn--light sc-btn--icon"
                aria-label="Bulan berikutnya"
                disabled
              >
                <iconify-icon
                  icon="lucide:chevron-right"
                  aria-hidden="true"
                ></iconify-icon>
              </button>
            </div>
            <div
              className="sc-tabs sc-tabs--panel"
              role="group"
              aria-label="Filter platform"
            >
              {[
                ["all", "Semua"],
                ["ig", "Instagram"],
                ["fb", "Facebook"],
                ["th", "Threads"],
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
            aria-label="Kalender Desember 2026"
          >
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
              <span key={d} className="kl-dow" aria-hidden="true">
                {d}
              </span>
            ))}
            {CELLS.map((cell, index) => {
              const items = cell.muted ? [] : ofDay(cell.n);
              return (
                <button
                  key={index}
                  type="button"
                  className="kl-day"
                  data-muted={cell.muted ? "true" : "false"}
                  disabled={cell.muted}
                  aria-pressed={!cell.muted && day === cell.n}
                  aria-label={`${cell.n} Desember, ${items.length} target`}
                  onClick={() => setDay(cell.n)}
                >
                  <span className="kl-day__n">
                    {cell.n === 10 && !cell.muted ? (
                      <span className="kl-today">10</span>
                    ) : (
                      <span className="sc-num">{cell.n}</span>
                    )}
                    {items.length ? (
                      <span className="sc-caption sc-num">{items.length}</span>
                    ) : null}
                  </span>
                  {items.slice(0, 3).map((item) => (
                    <span
                      key={item.id}
                      className="kl-pill"
                      data-tone={TONE[item.status]}
                      aria-hidden="true"
                    >
                      <i></i>
                      <span>
                        {item.time} {P[item.p][0].split(" ")[0]}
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
            {[
              ["ok", "Berhasil"],
              ["wait", "Menunggu"],
              ["run", "Diproses"],
              ["bad", "Gagal"],
            ].map(([tone, label]) => (
              <span key={label} className="sc-status" data-tone={tone}>
                {label}{" "}
                <span className="sc-caption sc-num">{counts[label] || 0}</span>
              </span>
            ))}
            <span className="sc-status" data-tone="part">
              Parsial · konten 9 Des
            </span>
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
              {day} Desember 2026
            </h2>
            <p className="sc-caption">
              {selected.length
                ? `${selected.length} target terjadwal`
                : "Belum ada target"}
              {day === 10 ? " · hari ini" : ""}
            </p>
          </div>
          {selected.length ? (
            <ul className="sc-stack" style={{ gap: "8px" }}>
              {selected.map((item) => (
                <li key={item.id} className="kl-item">
                  <div className="kl-item__top">
                    <span
                      className="sc-plat"
                      data-p={item.p}
                      aria-hidden="true"
                    >
                      <iconify-icon icon={P[item.p][1]}></iconify-icon>
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p className="sc-trunc" style={{ fontWeight: 600 }}>
                        {item.title}
                      </p>
                      <p className="sc-caption">
                        {P[item.p][0]} · {item.type}
                      </p>
                    </div>
                    <span className="kl-item__time">{item.time}</span>
                  </div>
                  <span className="sc-status" data-tone={TONE[item.status]}>
                    {item.status}
                  </span>
                  {item.error ? (
                    <p
                      className="sc-caption"
                      style={{ color: "var(--sc-red)" }}
                    >
                      {item.error}
                    </p>
                  ) : null}
                  {editing === item.id ? (
                    <form
                      className="kl-edit"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const t = new FormData(event.currentTarget).get("time");
                        update(
                          item.id,
                          { time: String(t).replace(":", ".") },
                          `Jadwal diubah ke ${t}`,
                        );
                        setEditing(null);
                      }}
                    >
                      <label>
                        <span className="sc-sr">Jam baru</span>
                        <input
                          name="time"
                          type="time"
                          className="sc-input"
                          defaultValue={item.time.replace(".", ":")}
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
                      {item.status === "Menunggu" ? (
                        <>
                          <button
                            type="button"
                            className="sc-btn sc-btn--light sc-btn--sm"
                            onClick={() => setEditing(item.id)}
                          >
                            <iconify-icon
                              icon="lucide:clock"
                              aria-hidden="true"
                            ></iconify-icon>
                            Ubah jadwal
                          </button>
                          <button
                            type="button"
                            className="sc-btn sc-btn--ghost sc-btn--sm"
                            onClick={() =>
                              update(
                                item.id,
                                { status: "Dibatalkan" },
                                `${item.title} dibatalkan`,
                              )
                            }
                          >
                            Batalkan
                          </button>
                        </>
                      ) : null}
                      {item.status === "Gagal" ? (
                        <button
                          type="button"
                          className="sc-btn sc-btn--dark sc-btn--sm"
                          onClick={() =>
                            update(
                              item.id,
                              { status: "Diproses", error: "" },
                              "Masuk antrean publikasi ulang",
                            )
                          }
                        >
                          <iconify-icon
                            icon="lucide:rotate-cw"
                            aria-hidden="true"
                          ></iconify-icon>
                          Publikasi ulang
                        </button>
                      ) : null}
                      {item.status === "Berhasil" ||
                      item.status === "Diproses" ||
                      item.status === "Dibatalkan" ? (
                        <a
                          className="sc-btn sc-btn--ghost sc-btn--sm"
                          href="#/riwayat"
                        >
                          <iconify-icon
                            icon="lucide:scroll-text"
                            aria-hidden="true"
                          ></iconify-icon>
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
                href="#/studio"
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
