import { useEffect, useMemo, useRef, useState } from "react";

export const css = `
.st-steps { display:grid; grid-template-columns:repeat(5, minmax(0,1fr)); gap:6px; padding:6px; border-radius:999px; background:var(--sc-card); }
.st-step { display:flex; align-items:center; justify-content:center; gap:8px; min-height:40px; padding:0 10px; border:0; border-radius:999px; background:transparent; font-size:13px; white-space:nowrap; }
.st-step__n { display:grid; place-items:center; width:22px; height:22px; flex-shrink:0; border-radius:50%; background:var(--sc-panel); font-size:11px; font-weight:600; }
.st-step[aria-current="step"] { background:var(--sc-ink); color:var(--sc-on-dark); }
.st-step[aria-current="step"] .st-step__n { background:var(--sc-orange); color:var(--sc-on-dark); }
.st-step[data-done="true"] .st-step__n { background:var(--sc-green-bg); color:var(--sc-green); }
.st-layout { display:grid; grid-template-columns:minmax(0,1fr) 320px; gap:16px; margin-top:16px; align-items:start; }
.st-body { min-height:520px; display:flex; flex-direction:column; gap:18px; }
.st-foot { display:flex; justify-content:space-between; gap:8px; margin-top:auto; padding-top:16px; border-top:1px solid var(--sc-line); }
.st-pick { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px; }
.st-option { position:relative; display:flex; gap:10px; align-items:center; padding:12px; border-radius:16px; background:var(--sc-panel); cursor:pointer; box-shadow:inset 0 0 0 2px transparent; transition:box-shadow 150ms ease; }
.st-option:has(input:checked) { background:var(--sc-card); box-shadow:inset 0 0 0 2px var(--sc-ink); }
.st-option:has(input:focus-visible) { outline:2px solid var(--sc-ink); outline-offset:2px; }
.st-option input { position:absolute; opacity:0; }
.st-option .sc-thumb { width:52px; height:52px; flex-shrink:0; font-size:18px; }
.st-images { display:grid; grid-template-columns:repeat(6, minmax(0,1fr)); gap:8px; }
.st-img { position:relative; aspect-ratio:1; cursor:pointer; }
.st-img input { position:absolute; top:6px; left:6px; width:16px; height:16px; margin:0; accent-color:var(--sc-ink); }
.st-img .sc-thumb { width:100%; height:100%; box-shadow:inset 0 0 0 2px transparent; }
.st-img:has(input:checked) .sc-thumb { box-shadow:inset 0 0 0 2px var(--sc-orange); }
.st-two { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.st-three { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:12px; }
.st-drop { display:flex; flex-direction:column; align-items:center; gap:8px; padding:32px; border:1px dashed var(--sc-dash); border-radius:16px; text-align:center; }
.st-rules { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:8px; }
.st-rules li { display:flex; gap:6px; align-items:flex-start; padding:10px; border-radius:12px; background:var(--sc-panel); font-size:12px; }
.st-render { display:flex; align-items:center; gap:12px; }
.st-render .sc-meter { flex:1; }
.st-counter { font-size:11px; font-variant-numeric:tabular-nums; }
.st-counter[data-over="true"] { color:var(--sc-red); font-weight:600; }
.st-targets { display:grid; grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); gap:8px; }
.st-target { display:flex; align-items:center; gap:10px; padding:12px; border-radius:14px; background:var(--sc-panel); cursor:pointer; }
.st-target input { width:16px; height:16px; margin:0; accent-color:var(--sc-ink); }
.st-preview { display:grid; grid-template-columns:260px minmax(0,1fr); gap:20px; align-items:start; }
.st-phone { padding:10px; border-radius:32px; background:var(--sc-ink); }
.st-screen { position:relative; display:flex; aspect-ratio:9 / 16; flex-direction:column; justify-content:flex-end; overflow:hidden; border-radius:24px; background:repeating-linear-gradient(135deg, var(--sc-ink-hover) 0 8px, var(--sc-ink) 8px 16px); color:var(--sc-on-dark); }
.st-screen--square { aspect-ratio:4 / 5; }
.st-screen__cta { position:absolute; top:40%; left:50%; padding:8px 14px; border-radius:999px; background:var(--sc-orange); font-size:13px; font-weight:600; white-space:nowrap; transform:translateX(-50%); }
.st-screen__cap { padding:12px; background:linear-gradient(transparent, var(--sc-ink)); font-size:11px; line-height:1.45; }
.st-screen__disc { position:absolute; top:12px; left:12px; padding:3px 8px; border-radius:6px; background:var(--sc-glass); font-size:10px; }
.st-thread { padding:14px; border-radius:16px; background:var(--sc-card); color:var(--sc-ink); font-size:12px; line-height:1.5; white-space:pre-wrap; }
.st-sum dl { display:grid; gap:12px; margin-top:12px; }
.st-sum dt { color:var(--sc-muted); font-size:11px; }
.st-sum dd { margin-top:2px; font-size:13px; font-weight:500; }
@media (max-width: 1180px) { .st-layout { grid-template-columns:minmax(0,1fr); } .st-step__label { display:none; } .st-pick { grid-template-columns:1fr 1fr; } .st-rules { grid-template-columns:1fr 1fr; } }
@media (max-width: 760px) { .st-images { grid-template-columns:repeat(3, minmax(0,1fr)); } .st-two, .st-three, .st-pick, .st-preview { grid-template-columns:minmax(0,1fr); } .st-phone { max-width:260px; } }
`;

const STEPS = ["Produk", "Video", "Caption", "Platform & jadwal", "Review"];
const PRODUCTS = [
  {
    id: "p1",
    name: "Rice cooker mini 0,8 L",
    price: "Rp189.000",
    bio: 12,
    go: "sebarcuan.id/go/rc12ig",
  },
  {
    id: "p3",
    name: "Rak sepatu lipat 5 susun",
    price: "Rp74.500",
    bio: 14,
    go: "sebarcuan.id/go/rs14fb",
  },
  {
    id: "p5",
    name: "Set pisau dapur 6 pcs",
    price: "Rp98.000",
    bio: 16,
    go: "sebarcuan.id/go/pd16ig",
  },
];
const DISCLOSURE =
  "#affiliate · Aku dapat komisi kecil kalau kamu beli lewat link ini, tanpa biaya tambahan.";
const TARGETS = [
  { id: "ig-reels", label: "Instagram Reels", p: "ig", icon: "mdi:instagram" },
  { id: "ig-feed", label: "Instagram Feed", p: "ig", icon: "mdi:instagram" },
  { id: "ig-story", label: "Instagram Story", p: "ig", icon: "mdi:instagram" },
  {
    id: "fb-reel",
    label: "Facebook Page · Reel",
    p: "fb",
    icon: "mdi:facebook",
  },
  {
    id: "th-video",
    label: "Threads · Video",
    p: "th",
    icon: "simple-icons:threads",
  },
];
const draftCaptions = (product) => ({
  instagram: `Masak nasi cuma 15 menit, pas buat anak kos 🍚\n\n✔ Kapasitas 0,8 L\n✔ Anti lengket, gampang dicuci\n\nCek no. ${product.bio} di bio ya!`,
  facebook: `Rice cooker mini ini andalan aku tiap pagi. Kapasitas 0,8 L, anti lengket, dan hemat listrik.\n\nLink produk: ${product.go}`,
  threads: `Rice cooker mini 0,8 L yang aku pakai tiap pagi. 15 menit nasi matang, anti lengket.\n${product.go}`,
});

export default function Page() {
  const [step, setStep] = useState(0);
  const [productId, setProductId] = useState("p1");
  const product = PRODUCTS.find((p) => p.id === productId);
  const [mode, setMode] = useState("auto");
  const [images, setImages] = useState([0, 1, 2, 3]);
  const [points, setPoints] = useState(["Matang 15 menit", "Anti lengket", ""]);
  const [duration, setDuration] = useState("20 detik");
  const [render, setRender] = useState({ state: "idle", progress: 0 });
  const [captionTab, setCaptionTab] = useState("instagram");
  const [captions, setCaptions] = useState(draftCaptions(PRODUCTS[0]));
  const [aiBusy, setAiBusy] = useState(false);
  const [targets, setTargets] = useState(["ig-reels", "fb-reel", "th-video"]);
  const [when, setWhen] = useState("schedule");
  const [date, setDate] = useState("2026-12-11T19:30");
  const [previewTab, setPreviewTab] = useState("ig-reels");
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2800);
  };

  useEffect(() => {
    if (render.state !== "rendering") return undefined;
    const id = setInterval(
      () =>
        setRender((current) =>
          current.progress >= 100
            ? { state: "done", progress: 100 }
            : { ...current, progress: current.progress + 20 },
        ),
      500,
    );
    return () => clearInterval(id);
  }, [render.state]);

  const threadsLength = captions.threads.length + DISCLOSURE.length + 2;
  const imagesOk = images.length >= 3 && images.length <= 6;
  const goMissing = ["facebook", "threads"].filter(
    (key) => !captions[key].includes(product.go),
  );
  const canNext = [
    true,
    mode === "upload" || render.state === "done",
    threadsLength <= 500 && goMissing.length === 0,
    targets.length > 0,
    true,
  ][step];
  const chosenTargets = TARGETS.filter((t) => targets.includes(t.id));

  const pickProduct = (id) => {
    setProductId(id);
    setCaptions(draftCaptions(PRODUCTS.find((p) => p.id === id)));
    setRender({ state: "idle", progress: 0 });
  };
  const toggleImage = (index) =>
    setImages((current) =>
      current.includes(index)
        ? current.filter((i) => i !== index)
        : [...current, index],
    );
  const runAi = () => {
    setAiBusy(true);
    setTimeout(() => {
      setCaptions(draftCaptions(product));
      setAiBusy(false);
      notify(
        "Caption dibuat ulang · AI tidak tersedia, pakai template cadangan",
      );
    }, 700);
  };
  const finish = () =>
    notify(
      when === "now"
        ? `${chosenTargets.length} target masuk antrean publikasi`
        : `${chosenTargets.length} target dijadwalkan · lihat di Kalender`,
    );
  const previewCaption = previewTab.startsWith("ig")
    ? captions.instagram
    : previewTab === "fb-reel"
      ? captions.facebook
      : captions.threads;

  return (
    <div data-node-id="studio.page">
      <div className="sc-head">
        <div>
          <h1>Studio konten</h1>
          <p>
            Rangkai video vertikal, caption per platform, lalu publikasikan atau
            jadwalkan.
          </p>
        </div>
        <span className="sc-mode">
          <iconify-icon icon="lucide:save" aria-hidden="true"></iconify-icon>
          Draf tersimpan otomatis
        </span>
      </div>

      <nav aria-label="Langkah pembuatan konten">
        <ol className="st-steps">
          {STEPS.map((label, index) => (
            <li key={label} style={{ display: "contents" }}>
              <button
                type="button"
                className="st-step"
                aria-current={index === step ? "step" : undefined}
                data-done={index < step ? "true" : "false"}
                onClick={() => index <= step && setStep(index)}
                disabled={index > step}
                aria-label={`Langkah ${index + 1}: ${label}${index < step ? ", selesai" : ""}`}
              >
                <span className="st-step__n" aria-hidden="true">
                  {index < step ? (
                    <iconify-icon icon="lucide:check"></iconify-icon>
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="st-step__label">{label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div className="st-layout">
        <section
          className="sc-card st-body"
          aria-labelledby="st-title"
          data-node-id="studio.step"
        >
          <div>
            <p className="sc-caption">Langkah {step + 1} dari 5</p>
            <h2
              id="st-title"
              className="sc-card__title"
              style={{ fontSize: "20px", marginTop: "2px" }}
            >
              {
                [
                  "Pilih produk",
                  "Siapkan video",
                  "Tulis caption",
                  "Pilih platform & jadwal",
                  "Review & publikasi",
                ][step]
              }
            </h2>
          </div>

          {step === 0 ? (
            <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
              <legend className="sc-caption" style={{ marginBottom: "10px" }}>
                Dari daftar pilihan katalog
              </legend>
              <div className="st-pick">
                {PRODUCTS.map((p) => (
                  <label key={p.id} className="st-option">
                    <input
                      type="radio"
                      name="product"
                      checked={productId === p.id}
                      onChange={() => pickProduct(p.id)}
                    />
                    <span className="sc-thumb">
                      <iconify-icon
                        icon="lucide:image"
                        aria-hidden="true"
                      ></iconify-icon>
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span className="sc-trunc" style={{ fontWeight: 600 }}>
                        {p.name}
                      </span>
                      <span className="sc-sub sc-num">
                        {p.price} · No. {p.bio} di bio
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="sc-caption" style={{ marginTop: "12px" }}>
                Link pelacak:{" "}
                <strong style={{ color: "var(--sc-ink)" }}>{product.go}</strong>{" "}
                ·{" "}
                <a href="#/katalog" style={{ color: "var(--sc-ink)" }}>
                  tambah produk dari katalog
                </a>
              </p>
            </fieldset>
          ) : null}

          {step === 1 ? (
            <>
              <div
                className="sc-tabs sc-tabs--panel"
                role="tablist"
                aria-label="Sumber video"
                style={{ alignSelf: "flex-start" }}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "auto"}
                  onClick={() => setMode("auto")}
                >
                  <iconify-icon
                    icon="lucide:wand-sparkles"
                    aria-hidden="true"
                  ></iconify-icon>
                  Generate otomatis
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "upload"}
                  onClick={() => setMode("upload")}
                >
                  <iconify-icon
                    icon="lucide:upload"
                    aria-hidden="true"
                  ></iconify-icon>
                  Unggah sendiri
                </button>
              </div>
              {mode === "auto" ? (
                <>
                  <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
                    <legend
                      className="sc-field__label"
                      style={{ marginBottom: "8px" }}
                    >
                      Gambar produk dari API{" "}
                      <span className="sc-caption" style={{ fontWeight: 400 }}>
                        · pilih 3–6 ({images.length} dipilih)
                      </span>
                    </legend>
                    <div className="st-images">
                      {[0, 1, 2, 3, 4, 5].map((index) => (
                        <label key={index} className="st-img">
                          <span className="sc-thumb">
                            <iconify-icon
                              icon="lucide:image"
                              aria-hidden="true"
                            ></iconify-icon>
                          </span>
                          <input
                            type="checkbox"
                            checked={images.includes(index)}
                            onChange={() => toggleImage(index)}
                            aria-label={`Gambar ${index + 1}`}
                          />
                        </label>
                      ))}
                    </div>
                    {!imagesOk ? (
                      <p
                        className="sc-field__error"
                        style={{ marginTop: "6px" }}
                      >
                        Pilih minimal 3 dan maksimal 6 gambar.
                      </p>
                    ) : null}
                  </fieldset>
                  <div className="st-two">
                    <label className="sc-field">
                      <span className="sc-field__label">Judul</span>
                      <input className="sc-input" defaultValue={product.name} />
                    </label>
                    <label className="sc-field">
                      <span className="sc-field__label">Harga</span>
                      <input
                        className="sc-input"
                        defaultValue={product.price}
                      />
                    </label>
                  </div>
                  <div className="st-three">
                    {points.map((value, index) => (
                      <label key={index} className="sc-field">
                        <span className="sc-field__label">
                          Poin jualan {index + 1}
                          {index === 2 ? " (opsional)" : ""}
                        </span>
                        <input
                          className="sc-input"
                          value={value}
                          onChange={(event) =>
                            setPoints((current) =>
                              current.map((v, i) =>
                                i === index ? event.target.value : v,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <div className="st-two">
                    <label className="sc-field">
                      <span className="sc-field__label">CTA</span>
                      <input
                        className="sc-input"
                        value={`Cek no. ${product.bio} di bio`}
                        readOnly
                      />
                      <span className="sc-field__hint">
                        Mengikuti nomor produk di link-in-bio.
                      </span>
                    </label>
                    <label className="sc-field">
                      <span className="sc-field__label">Durasi</span>
                      <select
                        className="sc-select"
                        style={{ minHeight: "40px" }}
                        value={duration}
                        onChange={(event) => setDuration(event.target.value)}
                      >
                        {["15 detik", "20 detik", "30 detik"].map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                      <span className="sc-field__hint">
                        1080×1920 · H.264/AAC · audio bebas royalti
                      </span>
                    </label>
                  </div>
                  <div className="sc-panel st-render">
                    <button
                      type="button"
                      className="sc-btn sc-btn--dark"
                      disabled={!imagesOk || render.state === "rendering"}
                      onClick={() =>
                        setRender({ state: "rendering", progress: 0 })
                      }
                    >
                      <iconify-icon
                        icon={
                          render.state === "done"
                            ? "lucide:rotate-cw"
                            : "lucide:play"
                        }
                        aria-hidden="true"
                      ></iconify-icon>
                      {render.state === "done"
                        ? "Render ulang"
                        : "Render video"}
                    </button>
                    <div
                      className="sc-meter"
                      role="progressbar"
                      aria-label="Progres render"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={render.progress}
                    >
                      <span style={{ width: `${render.progress}%` }}></span>
                    </div>
                    <span
                      className="sc-caption"
                      role="status"
                      style={{ minWidth: "120px" }}
                    >
                      {
                        {
                          idle: "Belum dirender",
                          rendering: `Worker ffmpeg · ${render.progress}%`,
                          done: "Selesai · 20 dtk",
                        }[render.state]
                      }
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <label className="st-drop">
                    <iconify-icon
                      icon="lucide:cloud-upload"
                      aria-hidden="true"
                      style={{ fontSize: "28px" }}
                    ></iconify-icon>
                    <strong>Pilih video mp4 atau mov</strong>
                    <span className="sc-caption">
                      Diunggah langsung ke object storage lewat presigned URL.
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime"
                      className="sc-sr"
                      onChange={(event) =>
                        event.target.files?.[0] &&
                        notify(
                          `${event.target.files[0].name} sedang divalidasi`,
                        )
                      }
                    />
                    <span className="sc-btn sc-btn--light sc-btn--sm">
                      Pilih file
                    </span>
                  </label>
                  <ul className="st-rules" aria-label="Syarat video">
                    {[
                      ["lucide:file-video", "Format mp4/mov"],
                      ["lucide:smartphone", "Rasio 9:16"],
                      ["lucide:timer", "Durasi 3–90 detik"],
                      ["lucide:hard-drive", "Ukuran maks. 300 MB"],
                    ].map(([icon, text]) => (
                      <li key={text}>
                        <iconify-icon
                          icon={icon}
                          aria-hidden="true"
                        ></iconify-icon>
                        {text}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div
                className="sc-row"
                style={{ justifyContent: "space-between" }}
              >
                <div
                  className="sc-tabs sc-tabs--panel"
                  role="tablist"
                  aria-label="Caption per platform"
                >
                  {[
                    ["instagram", "Instagram"],
                    ["facebook", "Facebook Page"],
                    ["threads", "Threads"],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={captionTab === key}
                      onClick={() => setCaptionTab(key)}
                    >
                      {label}
                      {goMissing.includes(key) ? (
                        <iconify-icon
                          icon="lucide:circle-alert"
                          aria-label="perlu link"
                        ></iconify-icon>
                      ) : null}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="sc-btn sc-btn--light sc-btn--sm"
                  onClick={runAi}
                  disabled={aiBusy}
                >
                  <iconify-icon
                    icon="lucide:sparkles"
                    aria-hidden="true"
                  ></iconify-icon>
                  {aiBusy ? "Membuat…" : "Buat dengan AI"}
                </button>
              </div>
              <label className="sc-field">
                <span className="sc-field__label">
                  Caption{" "}
                  {captionTab === "instagram"
                    ? "Instagram · CTA ke link-in-bio"
                    : captionTab === "facebook"
                      ? "Facebook Page · wajib memuat link /go"
                      : "Threads · wajib memuat link /go, maks. 500 karakter"}
                </span>
                <textarea
                  className="sc-input"
                  style={{ minHeight: "170px" }}
                  value={captions[captionTab]}
                  onChange={(event) =>
                    setCaptions((current) => ({
                      ...current,
                      [captionTab]: event.target.value,
                    }))
                  }
                ></textarea>
              </label>
              <div className="sc-lock">
                <iconify-icon
                  icon="lucide:lock"
                  aria-hidden="true"
                ></iconify-icon>
                <span>
                  Disclosure ditambahkan otomatis dan tidak bisa dihapus: “
                  {DISCLOSURE}”
                </span>
              </div>
              <div
                className="sc-row"
                style={{ justifyContent: "space-between" }}
              >
                {goMissing.includes(captionTab) ? (
                  <span className="sc-field__error">
                    Tambahkan {product.go} ke caption ini.
                  </span>
                ) : (
                  <span className="sc-caption">
                    Link dan disclosure sudah lengkap.
                  </span>
                )}
                {captionTab === "threads" ? (
                  <span className="st-counter" data-over={threadsLength > 500}>
                    {threadsLength}/500 karakter termasuk disclosure
                  </span>
                ) : null}
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
                <legend
                  className="sc-field__label"
                  style={{ marginBottom: "8px" }}
                >
                  Target publikasi
                </legend>
                <div className="st-targets">
                  {TARGETS.map((t) => (
                    <label key={t.id} className="st-target">
                      <input
                        type="checkbox"
                        checked={targets.includes(t.id)}
                        onChange={() =>
                          setTargets((current) =>
                            current.includes(t.id)
                              ? current.filter((x) => x !== t.id)
                              : [...current, t.id],
                          )
                        }
                      />
                      <span className="sc-plat" data-p={t.p} aria-hidden="true">
                        <iconify-icon icon={t.icon}></iconify-icon>
                      </span>
                      {t.label}
                    </label>
                  ))}
                </div>
                {!targets.length ? (
                  <p className="sc-field__error" style={{ marginTop: "6px" }}>
                    Pilih minimal satu target.
                  </p>
                ) : null}
              </fieldset>
              <div className="sc-panel sc-row" style={{ gap: "16px" }}>
                <span className="sc-caption">
                  <strong style={{ color: "var(--sc-ink)" }}>
                    Kuota hari ini
                  </strong>
                </span>
                <span className="sc-caption sc-num">Instagram 4/25 post</span>
                <span className="sc-caption sc-num">Threads 12/250 post</span>
                <span className="sc-caption">Facebook Page tersedia</span>
              </div>
              <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
                <legend
                  className="sc-field__label"
                  style={{ marginBottom: "8px" }}
                >
                  Waktu publikasi
                </legend>
                <div
                  className="sc-tabs sc-tabs--panel"
                  role="radiogroup"
                  aria-label="Waktu publikasi"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={when === "now"}
                    aria-pressed={when === "now"}
                    onClick={() => setWhen("now")}
                  >
                    Publikasikan sekarang
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={when === "schedule"}
                    aria-pressed={when === "schedule"}
                    onClick={() => setWhen("schedule")}
                  >
                    Jadwalkan
                  </button>
                </div>
                {when === "schedule" ? (
                  <label
                    className="sc-field"
                    style={{ maxWidth: "280px", marginTop: "12px" }}
                  >
                    <span className="sc-field__label">Tanggal & jam (WIB)</span>
                    <input
                      className="sc-input"
                      type="datetime-local"
                      value={date}
                      onChange={(event) => setDate(event.target.value)}
                    />
                  </label>
                ) : null}
              </fieldset>
            </>
          ) : null}

          {step === 4 ? (
            <div className="st-preview">
              <div>
                <label className="sc-field" style={{ marginBottom: "10px" }}>
                  <span className="sc-field__label">Pratinjau</span>
                  <select
                    className="sc-select"
                    style={{ minHeight: "36px" }}
                    value={previewTab}
                    onChange={(event) => setPreviewTab(event.target.value)}
                  >
                    {chosenTargets.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div
                  className="st-phone"
                  aria-label={`Pratinjau ${TARGETS.find((t) => t.id === previewTab)?.label}`}
                >
                  {previewTab === "th-video" ? (
                    <div
                      className="st-screen"
                      style={{
                        justifyContent: "flex-start",
                        padding: "12px",
                        gap: "10px",
                        background: "var(--sc-panel)",
                      }}
                    >
                      <div className="st-thread">
                        {captions.threads}
                        {"\n\n"}
                        {DISCLOSURE}
                      </div>
                      <div className="sc-thumb" style={{ flex: 1 }}>
                        <iconify-icon
                          icon="lucide:play"
                          aria-hidden="true"
                        ></iconify-icon>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`st-screen ${previewTab === "ig-feed" ? "st-screen--square" : ""}`}
                    >
                      <span className="st-screen__disc">Konten affiliate</span>
                      <span className="st-screen__cta">
                        Cek no. {product.bio} di bio
                      </span>
                      {previewTab !== "ig-story" ? (
                        <p className="st-screen__cap">
                          {previewCaption.split("\n")[0]}
                          <br />
                          {DISCLOSURE}
                        </p>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
              <div className="sc-stack" style={{ gap: "10px" }}>
                <p className="sc-field__label">Target yang akan dibuat</p>
                <div className="sc-table-wrap">
                  <table className="sc-table">
                    <thead>
                      <tr>
                        <th scope="col">Target</th>
                        <th scope="col">Idempotency key</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {chosenTargets.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <span
                              className="sc-row"
                              style={{ flexWrap: "nowrap" }}
                            >
                              <span
                                className="sc-plat"
                                data-p={t.p}
                                aria-hidden="true"
                              >
                                <iconify-icon icon={t.icon}></iconify-icon>
                              </span>
                              {t.label}
                            </span>
                          </td>
                          <td className="sc-id">cp-1210-{t.id}</td>
                          <td>
                            <span className="sc-status" data-tone="wait">
                              Menunggu
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="sc-caption">
                  Gagal akan dicoba ulang otomatis maksimal 3 kali, dan setiap
                  percobaan tercatat di publish log.
                </p>
              </div>
            </div>
          ) : null}

          <div className="st-foot">
            <button
              type="button"
              className="sc-btn sc-btn--ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => s - 1)}
            >
              <iconify-icon
                icon="lucide:arrow-left"
                aria-hidden="true"
              ></iconify-icon>
              Kembali
            </button>
            {step < 4 ? (
              <button
                type="button"
                className="sc-btn sc-btn--dark"
                disabled={!canNext}
                onClick={() => setStep((s) => s + 1)}
              >
                Lanjut ke {STEPS[step + 1].toLowerCase()}
                <iconify-icon
                  icon="lucide:arrow-right"
                  aria-hidden="true"
                ></iconify-icon>
              </button>
            ) : (
              <button
                type="button"
                className="sc-btn sc-btn--accent"
                onClick={finish}
              >
                <iconify-icon
                  icon={
                    when === "now" ? "lucide:send" : "lucide:calendar-check"
                  }
                  aria-hidden="true"
                ></iconify-icon>
                {when === "now"
                  ? `Publikasikan ${chosenTargets.length} target`
                  : `Jadwalkan ${chosenTargets.length} target`}
              </button>
            )}
          </div>
        </section>

        <aside
          className="sc-card st-sum"
          aria-labelledby="st-sum"
          data-node-id="studio.summary"
        >
          <h2 id="st-sum" className="sc-card__title">
            Ringkasan konten
          </h2>
          <dl>
            <div>
              <dt>Produk</dt>
              <dd>{product.name}</dd>
            </div>
            <div>
              <dt>Video</dt>
              <dd>
                {mode === "upload"
                  ? "Unggahan sendiri"
                  : render.state === "done"
                    ? `Otomatis · ${duration} · siap`
                    : `Otomatis · ${images.length} gambar · belum dirender`}
              </dd>
            </div>
            <div>
              <dt>Caption</dt>
              <dd>
                {goMissing.length
                  ? `Perlu link di ${goMissing.join(" & ")}`
                  : "3 platform · disclosure terkunci"}
              </dd>
            </div>
            <div>
              <dt>Target</dt>
              <dd>
                {chosenTargets.length
                  ? chosenTargets.map((t) => t.label).join(", ")
                  : "Belum dipilih"}
              </dd>
            </div>
            <div>
              <dt>Waktu</dt>
              <dd className="sc-num">
                {when === "now"
                  ? "Sekarang"
                  : new Date(date).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
              </dd>
            </div>
          </dl>
          <a
            className="sc-btn sc-btn--light"
            href="#/kalender"
            style={{ width: "100%", marginTop: "16px" }}
          >
            <iconify-icon
              icon="lucide:calendar"
              aria-hidden="true"
            ></iconify-icon>
            Buka kalender
          </a>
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
