"use client";
/* Ported from design/studio.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/studio.css";
import { useEffect, useRef, useState } from "react";
import { api, rupiah } from "../api";
import { PLAT } from "../ui";

const STEPS = ["Produk", "Video", "Caption", "Platform & jadwal", "Review"];
const TARGETS = [
  {
    id: "ig-reels",
    label: "Instagram Reels",
    platform: "instagram",
    targetType: "reels",
  },
  {
    id: "ig-story",
    label: "Instagram Story",
    platform: "instagram",
    targetType: "story",
  },
  {
    id: "fb-reel",
    label: "Facebook Page · Reel",
    platform: "facebook",
    targetType: "reel",
  },
  {
    id: "fb-video",
    label: "Facebook Page · Video",
    platform: "facebook",
    targetType: "video",
  },
  {
    id: "th-video",
    label: "Threads · Video",
    platform: "threads",
    targetType: "video",
  },
];
const PLATFORM_NAME = {
  instagram: "Instagram",
  facebook: "Facebook Page",
  threads: "Threads",
};
const EMPTY_CAPTIONS = { instagram: "", facebook: "", threads: "" };

export default function Page() {
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState(null);
  const [links, setLinks] = useState([]);
  const [quotas, setQuotas] = useState([]);
  const [productId, setProductId] = useState("");
  const product = saved?.find((p) => p.productId === productId);
  const link = links.find((l) => l.productId === productId);
  const [mode, setMode] = useState("auto");
  const [images, setImages] = useState([]);
  const [title, setTitle] = useState("");
  const [points, setPoints] = useState(["", "", ""]);
  const [duration, setDuration] = useState(20);
  const [media, setMedia] = useState(null);
  const [captionTab, setCaptionTab] = useState("instagram");
  const [captions, setCaptions] = useState(EMPTY_CAPTIONS);
  const [disclosure, setDisclosure] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [targets, setTargets] = useState(["ig-reels", "fb-reel", "th-video"]);
  const [when, setWhen] = useState("schedule");
  const [date, setDate] = useState("");
  const [previewTab, setPreviewTab] = useState("ig-reels");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4000);
  };

  // The worker renders or probes the video; poll until it settles.
  useEffect(() => {
    if (!media || ["ready", "failed"].includes(media.status)) return undefined;
    const id = setInterval(
      () =>
        api(`/api/media/${media.id}`)
          .then((result) => setMedia(result.data))
          .catch(() => {}),
      1500,
    );
    return () => clearInterval(id);
  }, [media]);

  const cta = product ? `Cek no. ${product.bioNumber} di bio` : "";
  const go = link?.goDisplay ?? "";
  const threadsLength = captions.threads.length + disclosure.length + 2;
  const imagesOk = images.length >= 3 && images.length <= 6;
  const goMissing = go
    ? ["facebook", "threads"].filter((key) => !captions[key].includes(go))
    : [];
  const videoReady = media?.status === "ready";
  const canNext = [
    Boolean(product && link),
    videoReady,
    Boolean(captions.instagram) &&
      threadsLength <= 500 &&
      goMissing.length === 0,
    targets.length > 0 && (when === "now" || Boolean(date)),
    true,
  ][step];
  const chosenTargets = TARGETS.filter((t) => targets.includes(t.id));

  const pickProduct = async (item, knownLinks = links) => {
    setProductId(item.productId);
    setImages(item.imageUrls.slice(0, 4));
    setTitle(item.name.slice(0, 60));
    setMedia(null);
    setCaptions(EMPTY_CAPTIONS);
    if (knownLinks.some((l) => l.productId === item.productId)) return;
    try {
      const { data } = await api("/api/links", {
        method: "POST",
        body: { productId: item.productId, platform: "direct" },
      });
      setLinks((current) => [data, ...current]);
    } catch (error) {
      notify(error.message);
    }
  };
  useEffect(() => {
    Promise.all([
      api("/api/saved-products"),
      api("/api/links?limit=100"),
      api("/api/quotas"),
    ])
      .then(([s, l, q]) => {
        setSaved(s.data);
        setLinks(l.data);
        setQuotas(q.data);
        if (s.data[0]) pickProduct(s.data[0], l.data);
      })
      .catch((error) => {
        setSaved([]);
        notify(error.message);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const toggleImage = (url) =>
    setImages((current) =>
      current.includes(url)
        ? current.filter((i) => i !== url)
        : [...current, url],
    );
  const render = async () => {
    try {
      const { data } = await api("/api/media/renders", {
        method: "POST",
        body: {
          productId,
          imageUrls: images,
          title,
          price: rupiah(product.price),
          points: points.filter(Boolean),
          cta,
          durationSec: duration,
        },
      });
      setMedia(data);
    } catch (error) {
      notify(error.message);
    }
  };
  const upload = async (file) => {
    if (!file) return;
    try {
      const { data } = await api("/api/media/uploads", {
        method: "POST",
        body: {
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        },
      });
      setMedia({ ...data.media, status: "uploading" });
      const response = await fetch(data.upload.url, {
        method: data.upload.method,
        headers: data.upload.headers,
        body: file,
      });
      if (!response.ok) throw new Error("Unggahan gagal. Coba lagi.");
      setMedia(
        (await api(`/api/media/${data.media.id}/complete`, { method: "POST" }))
          .data,
      );
    } catch (error) {
      setMedia(null);
      notify(error.message);
    }
  };
  const runAi = async () => {
    setAiBusy(true);
    try {
      const { data } = await api("/api/captions/generate", {
        method: "POST",
        body: {
          productId,
          affiliateLinkId: link.id,
          ...(points.some(Boolean) ? { points: points.filter(Boolean) } : {}),
        },
      });
      setCaptions(data.captions);
      setDisclosure(data.disclosure);
      notify(
        data.warning ??
          (data.source === "ai"
            ? "Caption dibuat dengan AI"
            : "Caption dibuat dari template"),
      );
    } catch (error) {
      notify(error.message);
    }
    setAiBusy(false);
  };
  const next = () => {
    if (step === 1 && !captions.instagram) runAi();
    setStep((s) => s + 1);
  };
  const toggleTarget = (target) =>
    setTargets((current) =>
      current.includes(target.id)
        ? current.filter((x) => x !== target.id)
        : // One format per platform: picking a format replaces the platform's other one.
          [
            ...current.filter(
              (x) =>
                TARGETS.find((t) => t.id === x).platform !== target.platform,
            ),
            target.id,
          ],
    );
  const finish = async () => {
    setBusy(true);
    try {
      const { data } = await api("/api/content", {
        method: "POST",
        body: {
          clientRequestId: requestId,
          title,
          productId,
          affiliateLinkId: link.id,
          mediaAssetId: media.id,
          captions,
          targets: chosenTargets.map(({ platform, targetType }) => ({
            platform,
            targetType,
          })),
          action: when === "now" ? "publish" : "schedule",
          ...(when === "schedule"
            ? { scheduledAt: new Date(date).toISOString() }
            : {}),
        },
      });
      setDone(data);
      notify(
        when === "now"
          ? `${chosenTargets.length} target masuk antrean publikasi`
          : `${chosenTargets.length} target dijadwalkan · lihat di Kalender`,
      );
    } catch (error) {
      notify(error.message);
    }
    setBusy(false);
  };
  const restart = () => {
    setDone(null);
    setRequestId(crypto.randomUUID());
    setStep(0);
    setMedia(null);
    setCaptions(EMPTY_CAPTIONS);
  };
  const previewTarget =
    TARGETS.find((t) => t.id === previewTab) ?? chosenTargets[0];
  const previewCaption = captions[previewTarget?.platform ?? "instagram"];
  const mediaText = !media
    ? "Belum ada video"
    : {
        uploading: "Mengunggah…",
        queued: "Menunggu worker…",
        processing: `Worker ffmpeg · ${media.progress ?? 0}%`,
        ready: `Siap · ${Math.round(media.durationSec ?? 0)} dtk`,
        failed: media.error ?? "Gagal",
      }[media.status];

  if (saved && !saved.length) {
    return (
      <div data-node-id="studio.page">
        <div className="sc-head">
          <div>
            <h1>Studio konten</h1>
            <p>
              Rangkai video vertikal, caption per platform, lalu publikasikan
              atau jadwalkan.
            </p>
          </div>
        </div>
        <section className="sc-card">
          <p className="sc-empty">
            Belum ada produk tersimpan.{" "}
            <a href="/katalog" style={{ color: "var(--sc-ink)" }}>
              Simpan produk dari katalog
            </a>{" "}
            dulu.
          </p>
        </section>
        {toast ? (
          <div className="sc-toast" role="status">
            {toast}
          </div>
        ) : null}
      </div>
    );
  }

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
                disabled={index > step || Boolean(done)}
                aria-label={`Langkah ${index + 1}: ${label}${index < step ? ", selesai" : ""}`}
              >
                <span className="st-step__n" aria-hidden="true">
                  {index < step ? <Icon icon="lucide:check" /> : index + 1}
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
                Dari daftar produk tersimpan
              </legend>
              <div className="st-pick">
                {(saved ?? []).map((p) => (
                  <label key={p.productId} className="st-option">
                    <input
                      type="radio"
                      name="product"
                      checked={productId === p.productId}
                      onChange={() => pickProduct(p)}
                    />
                    <span className="sc-thumb">
                      {p.imageUrl ? (
                        <img
                          src={p.imageUrl}
                          alt=""
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <Icon icon="lucide:image" aria-hidden="true" />
                      )}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span className="sc-trunc" style={{ fontWeight: 600 }}>
                        {p.name}
                      </span>
                      <span className="sc-sub sc-num">
                        {rupiah(p.price)} · No. {p.bioNumber} di bio
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="sc-caption" style={{ marginTop: "12px" }}>
                Link pelacak:{" "}
                <strong style={{ color: "var(--sc-ink)" }}>
                  {go || "menyiapkan…"}
                </strong>{" "}
                ·{" "}
                <a href="/katalog" style={{ color: "var(--sc-ink)" }}>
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
                  <Icon icon="lucide:wand-sparkles" aria-hidden="true" />
                  Generate otomatis
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "upload"}
                  onClick={() => setMode("upload")}
                >
                  <Icon icon="lucide:upload" aria-hidden="true" />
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
                      {product.imageUrls.map((url, index) => (
                        <label key={url} className="st-img">
                          <span className="sc-thumb">
                            <img
                              src={url}
                              alt=""
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          </span>
                          <input
                            type="checkbox"
                            checked={images.includes(url)}
                            onChange={() => toggleImage(url)}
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
                      <input
                        className="sc-input"
                        value={title}
                        maxLength={60}
                        onChange={(event) => setTitle(event.target.value)}
                      />
                    </label>
                    <label className="sc-field">
                      <span className="sc-field__label">Harga</span>
                      <input
                        className="sc-input"
                        value={rupiah(product.price)}
                        readOnly
                      />
                    </label>
                  </div>
                  <div className="st-three">
                    {points.map((value, index) => (
                      <label key={index} className="sc-field">
                        <span className="sc-field__label">
                          Poin jualan {index + 1} (opsional)
                        </span>
                        <input
                          className="sc-input"
                          value={value}
                          maxLength={60}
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
                      <input className="sc-input" value={cta} readOnly />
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
                        onChange={(event) =>
                          setDuration(Number(event.target.value))
                        }
                      >
                        {[15, 20, 30].map((o) => (
                          <option key={o} value={o}>
                            {o} detik
                          </option>
                        ))}
                      </select>
                      <span className="sc-field__hint">
                        1080×1920 · H.264/AAC
                      </span>
                    </label>
                  </div>
                  <div className="sc-panel st-render">
                    <button
                      type="button"
                      className="sc-btn sc-btn--dark"
                      disabled={
                        !imagesOk ||
                        !title.trim() ||
                        (media && !["ready", "failed"].includes(media.status))
                      }
                      onClick={render}
                    >
                      <Icon
                        icon={media ? "lucide:rotate-cw" : "lucide:play"}
                        aria-hidden="true"
                      />
                      {media ? "Render ulang" : "Render video"}
                    </button>
                    <div
                      className="sc-meter"
                      role="progressbar"
                      aria-label="Progres render"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={videoReady ? 100 : (media?.progress ?? 0)}
                    >
                      <span
                        style={{
                          width: `${videoReady ? 100 : (media?.progress ?? 0)}%`,
                        }}
                      ></span>
                    </div>
                    <span
                      className="sc-caption"
                      role="status"
                      style={{ minWidth: "120px" }}
                    >
                      {mediaText}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <label className="st-drop">
                    <Icon
                      icon="lucide:cloud-upload"
                      aria-hidden="true"
                      style={{ fontSize: "28px" }}
                    />
                    <strong>Pilih video mp4 atau mov</strong>
                    <span className="sc-caption" role="status">
                      {media
                        ? mediaText
                        : "Diunggah langsung ke storage lewat URL bertanda tangan."}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime"
                      className="sc-sr"
                      onChange={(event) => upload(event.target.files?.[0])}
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
                        <Icon icon={icon} aria-hidden="true" />
                        {text}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {videoReady ? (
                <video
                  src={media.publicUrl}
                  controls
                  muted
                  style={{
                    width: "160px",
                    aspectRatio: "9 / 16",
                    borderRadius: "12px",
                    background: "#000",
                  }}
                />
              ) : null}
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
                  {Object.entries(PLATFORM_NAME).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={captionTab === key}
                      onClick={() => setCaptionTab(key)}
                    >
                      {label}
                      {goMissing.includes(key) ? (
                        <Icon
                          icon="lucide:circle-alert"
                          aria-label="perlu link"
                        />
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
                  <Icon icon="lucide:sparkles" aria-hidden="true" />
                  {aiBusy ? "Membuat…" : "Buat ulang caption"}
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
                  placeholder={aiBusy ? "Membuat caption…" : ""}
                  onChange={(event) =>
                    setCaptions((current) => ({
                      ...current,
                      [captionTab]: event.target.value,
                    }))
                  }
                ></textarea>
              </label>
              {disclosure ? (
                <div className="sc-lock">
                  <Icon icon="lucide:lock" aria-hidden="true" />
                  <span>
                    Disclosure ditambahkan otomatis dan tidak bisa dihapus: “
                    {disclosure}”
                  </span>
                </div>
              ) : null}
              <div
                className="sc-row"
                style={{ justifyContent: "space-between" }}
              >
                {goMissing.includes(captionTab) ? (
                  <span className="sc-field__error">
                    Tambahkan {go} ke caption ini.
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
                  Target publikasi{" "}
                  <span className="sc-caption" style={{ fontWeight: 400 }}>
                    · satu format per platform
                  </span>
                </legend>
                <div className="st-targets">
                  {TARGETS.map((t) => (
                    <label key={t.id} className="st-target">
                      <input
                        type="checkbox"
                        checked={targets.includes(t.id)}
                        onChange={() => toggleTarget(t)}
                      />
                      <span
                        className="sc-plat"
                        data-p={PLAT[t.platform].p}
                        aria-hidden="true"
                      >
                        <Icon icon={PLAT[t.platform].icon} />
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
                {quotas.map((q) => (
                  <span
                    key={q.platform}
                    className="sc-caption sc-num"
                    style={{ color: q.connected ? undefined : "var(--sc-red)" }}
                  >
                    {PLATFORM_NAME[q.platform]}{" "}
                    {q.connected
                      ? `${q.used}/${q.limit} post`
                      : "belum terhubung"}
                  </span>
                ))}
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
                    onClick={() => setWhen("now")}
                  >
                    Publikasikan sekarang
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={when === "schedule"}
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
                    <span className="sc-field__label">
                      Tanggal & jam (waktu perangkat)
                    </span>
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
                    value={previewTarget?.id}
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
                  aria-label={`Pratinjau ${previewTarget?.label}`}
                >
                  {previewTarget?.platform === "threads" ? (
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
                        {disclosure}
                      </div>
                      <div className="sc-thumb" style={{ flex: 1 }}>
                        <Icon icon="lucide:play" aria-hidden="true" />
                      </div>
                    </div>
                  ) : (
                    <div className="st-screen">
                      <span className="st-screen__disc">Konten affiliate</span>
                      <span className="st-screen__cta">{cta}</span>
                      {previewTarget?.targetType !== "story" ? (
                        <p className="st-screen__cap">
                          {previewCaption.split("\n")[0]}
                          <br />
                          {disclosure}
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
                                data-p={PLAT[t.platform].p}
                                aria-hidden="true"
                              >
                                <Icon icon={PLAT[t.platform].icon} />
                              </span>
                              {t.label}
                            </span>
                          </td>
                          <td className="sc-id">
                            {requestId.slice(0, 8)}-{t.platform}
                          </td>
                          <td>
                            <span
                              className="sc-status"
                              data-tone={done ? "run" : "wait"}
                            >
                              {done ? "Masuk antrean" : "Menunggu"}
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
              disabled={step === 0 || Boolean(done)}
              onClick={() => setStep((s) => s - 1)}
            >
              <Icon icon="lucide:arrow-left" aria-hidden="true" />
              Kembali
            </button>
            {step < 4 ? (
              <button
                type="button"
                className="sc-btn sc-btn--dark"
                disabled={!canNext}
                onClick={next}
              >
                Lanjut ke {STEPS[step + 1].toLowerCase()}
                <Icon icon="lucide:arrow-right" aria-hidden="true" />
              </button>
            ) : done ? (
              <span className="sc-row">
                <a className="sc-btn sc-btn--light" href="/riwayat">
                  Lihat riwayat
                </a>
                <button
                  type="button"
                  className="sc-btn sc-btn--dark"
                  onClick={restart}
                >
                  <Icon icon="lucide:plus" aria-hidden="true" />
                  Konten baru
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="sc-btn sc-btn--accent"
                disabled={busy}
                onClick={finish}
              >
                <Icon
                  icon={
                    when === "now" ? "lucide:send" : "lucide:calendar-check"
                  }
                  aria-hidden="true"
                />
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
              <dd>{product?.name ?? "—"}</dd>
            </div>
            <div>
              <dt>Video</dt>
              <dd>
                {mode === "upload" ? "Unggahan sendiri" : "Otomatis"} ·{" "}
                {mediaText}
              </dd>
            </div>
            <div>
              <dt>Caption</dt>
              <dd>
                {!captions.instagram
                  ? "Belum dibuat"
                  : goMissing.length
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
                  : date
                    ? new Date(date).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "Belum dipilih"}
              </dd>
            </div>
          </dl>
          <a
            className="sc-btn sc-btn--light"
            href="/kalender"
            style={{ width: "100%", marginTop: "16px" }}
          >
            <Icon icon="lucide:calendar" aria-hidden="true" />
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
