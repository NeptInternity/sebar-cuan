"use client";
/* Ported from design/pengaturan.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/pengaturan.css";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DISCLOSURE,
  ENGAGEMENT_CAPS,
  PLATFORM_DAILY_POST_CAP,
  USERNAME_PATTERN,
} from "@/lib/sebar/constants";
import { api } from "../api";

const SECTIONS = [
  ["profil", "lucide:user", "Profil"],
  ["batas", "lucide:gauge", "Batas harian"],
  ["caption", "lucide:type", "Caption"],
  ["katalog", "lucide:shopping-bag", "Katalog"],
  ["data", "lucide:shield", "Data & akun"],
];
const LIMITS = [
  [
    "commentReplyDailyLimit",
    "Balasan komentar otomatis",
    "Semua platform",
    ENGAGEMENT_CAPS.commentReply,
  ],
  [
    "privateReplyDailyLimit",
    "Private reply Instagram",
    "Satu kali per komentar, dalam 7 hari",
    ENGAGEMENT_CAPS.privateReply,
  ],
  [
    "outboundDailyLimit",
    "Balasan outbound Threads",
    "Wajib persetujuan manual",
    ENGAGEMENT_CAPS.outbound,
  ],
  [
    "instagramPostDailyLimit",
    "Post terjadwal Instagram",
    `Batas resmi ${PLATFORM_DAILY_POST_CAP.instagram} per 24 jam`,
    PLATFORM_DAILY_POST_CAP.instagram,
  ],
];

export default function Page({ profile, settings, categories, host }) {
  const router = useRouter();
  const form = useRef(null);
  const [active, setActive] = useState("profil");
  const [username, setUsername] = useState(profile.username);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4000);
  };
  const touch = () => setDirty(true);
  const usernameOk = USERNAME_PATTERN.test(username);
  const save = async () => {
    if (!usernameOk) {
      setActive("profil");
      notify("Periksa kembali username");
      return;
    }
    const data = new FormData(form.current);
    const text = (name) => String(data.get(name) ?? "");
    setSaving(true);
    try {
      await api("/api/profile", {
        method: "PATCH",
        body: {
          displayName: text("displayName"),
          username,
          bio: text("bio"),
          timezone: text("timezone"),
          notificationEmail: text("notificationEmail"),
        },
      });
      await api("/api/settings", {
        method: "PATCH",
        body: {
          limits: Object.fromEntries(
            LIMITS.map(([key]) => [key, Number(data.get(key))]),
          ),
          caption: {
            captionTone: text("captionTone"),
            defaultHashtags: text("defaultHashtags"),
            instagramCtaPattern: text("instagramCtaPattern"),
            aiCaptionEnabled: data.get("aiCaptionEnabled") === "on",
            videoAffiliateLabel: data.get("videoAffiliateLabel") === "on",
          },
          catalog: {
            preferredCategories: text("category") ? [text("category")] : [],
            minCommission: Number(data.get("minCommission")),
            defaultSort: text("defaultSort"),
            cacheTtlHours: Number(data.get("cacheTtlHours")),
          },
        },
      });
      setDirty(false);
      notify("Pengaturan disimpan");
      router.refresh();
    } catch (error) {
      notify(error.message);
    }
    setSaving(false);
  };
  const reset = () => {
    form.current.reset();
    setUsername(profile.username);
    setDirty(false);
  };

  return (
    <form
      ref={form}
      data-node-id="pengaturan.page"
      onChange={touch}
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="sc-head">
        <div>
          <h1>Pengaturan</h1>
          <p>
            Profil link-in-bio, batas otomasi, preferensi caption, dan katalog.
          </p>
        </div>
      </div>

      <div className="pg-layout">
        <nav className="sc-card pg-toc" aria-label="Bagian pengaturan">
          {SECTIONS.map(([id, icon, label]) => (
            <a
              key={id}
              href={`#pg-${id}`}
              aria-current={active === id ? "true" : undefined}
              onClick={(event) => {
                event.preventDefault();
                setActive(id);
                document
                  .getElementById(`pg-${id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <Icon icon={icon} aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>

        <div className="pg-sections">
          <section
            id="pg-profil"
            className="sc-card"
            aria-labelledby="pg-profil-t"
            data-node-id="pengaturan.profil"
          >
            <h2 id="pg-profil-t" className="sc-card__title">
              Profil
            </h2>
            <div className="pg-grid">
              <label className="sc-field">
                <span className="sc-field__label">Nama tampilan</span>
                <input
                  name="displayName"
                  className="sc-input"
                  required
                  maxLength={80}
                  defaultValue={profile.displayName}
                />
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Username link-in-bio</span>
                <span className="pg-prefix">
                  <span>{host}/@</span>
                  <input
                    className="sc-input"
                    value={username}
                    aria-invalid={!usernameOk}
                    aria-describedby="pg-user-msg"
                    onChange={(event) =>
                      setUsername(event.target.value.toLowerCase())
                    }
                  />
                </span>
                {usernameOk ? (
                  <span id="pg-user-msg" className="sc-field__hint">
                    Mengganti username membuat link bio lama tidak berlaku.
                  </span>
                ) : (
                  <span id="pg-user-msg" className="sc-field__error">
                    3–24 karakter: huruf kecil, angka, titik, atau garis bawah.
                  </span>
                )}
              </label>
              <label className="sc-field pg-wide">
                <span className="sc-field__label">Bio singkat</span>
                <textarea
                  name="bio"
                  className="sc-input"
                  style={{ minHeight: "72px" }}
                  maxLength={280}
                  defaultValue={profile.bio ?? ""}
                ></textarea>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Zona waktu</span>
                <select
                  name="timezone"
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue={profile.timezone}
                >
                  {[
                    ["Asia/Jakarta", "WIB"],
                    ["Asia/Makassar", "WITA"],
                    ["Asia/Jayapura", "WIT"],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {value} ({label})
                    </option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Email notifikasi</span>
                <input
                  name="notificationEmail"
                  className="sc-input"
                  type="email"
                  defaultValue={profile.notificationEmail ?? ""}
                />
              </label>
            </div>
          </section>

          <section
            id="pg-batas"
            className="sc-card"
            aria-labelledby="pg-batas-t"
            data-node-id="pengaturan.batas"
          >
            <h2 id="pg-batas-t" className="sc-card__title">
              Batas harian
            </h2>
            <p className="sc-caption">
              Batas aplikasi selalu di bawah batas resmi platform agar akun
              tetap aman.
            </p>
            <div className="sc-stack" style={{ gap: "8px", marginTop: "14px" }}>
              {LIMITS.map(([key, label, hint, max]) => (
                <label key={key} className="pg-limit">
                  <span>
                    <p>{label}</p>
                    <span className="sc-caption">
                      {hint} · maks. {max}
                    </span>
                  </span>
                  <input
                    name={key}
                    className="sc-input sc-num"
                    type="number"
                    required
                    min="0"
                    max={max}
                    defaultValue={settings.limits[key]}
                    aria-label={`${label}, maksimal ${max}`}
                  />
                </label>
              ))}
            </div>
          </section>

          <section
            id="pg-caption"
            className="sc-card"
            aria-labelledby="pg-caption-t"
            data-node-id="pengaturan.caption"
          >
            <h2 id="pg-caption-t" className="sc-card__title">
              Preferensi caption
            </h2>
            <div className="pg-grid">
              <label className="sc-field">
                <span className="sc-field__label">Gaya bahasa</span>
                <select
                  name="captionTone"
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue={settings.caption.captionTone}
                >
                  {[
                    ["santai_kak", "Santai, sapaan “kak”"],
                    ["santai_kamu", "Santai, sapaan “kamu”"],
                    ["formal", "Formal"],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Hashtag default</span>
                <input
                  name="defaultHashtags"
                  className="sc-input"
                  maxLength={200}
                  defaultValue={settings.caption.defaultHashtags}
                />
              </label>
              <label className="sc-field pg-wide">
                <span className="sc-field__label">Pola CTA Instagram</span>
                <input
                  name="instagramCtaPattern"
                  className="sc-input"
                  required
                  maxLength={120}
                  defaultValue={settings.caption.instagramCtaPattern}
                />
                <span className="sc-field__hint">
                  {"{bio}"} diganti nomor produk di link-in-bio.
                </span>
              </label>
              <div className="sc-lock pg-wide">
                <Icon icon="lucide:lock" aria-hidden="true" />
                <span>
                  Disclosure wajib, ditambahkan ke setiap caption dan tidak bisa
                  dimatikan: “{DISCLOSURE}”
                </span>
              </div>
            </div>
            <div className="pg-toggles">
              <label className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>
                    Buat caption dengan AI
                  </strong>
                  <span className="sc-sub">
                    Jika AI tidak tersedia, template cadangan dipakai.
                  </span>
                </span>
                <span className="sc-switch">
                  <input
                    name="aiCaptionEnabled"
                    type="checkbox"
                    defaultChecked={settings.caption.aiCaptionEnabled}
                  />
                  <span className="sc-switch__track" aria-hidden="true"></span>
                  <span className="sc-sr">Buat caption dengan AI</span>
                </span>
              </label>
              <label className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>
                    Label “Konten affiliate” di video
                  </strong>
                  <span className="sc-sub">
                    Teks kecil di pojok video hasil render.
                  </span>
                </span>
                <span className="sc-switch">
                  <input
                    name="videoAffiliateLabel"
                    type="checkbox"
                    defaultChecked={settings.caption.videoAffiliateLabel}
                  />
                  <span className="sc-switch__track" aria-hidden="true"></span>
                  <span className="sc-sr">Label konten affiliate di video</span>
                </span>
              </label>
            </div>
          </section>

          <section
            id="pg-katalog"
            className="sc-card"
            aria-labelledby="pg-katalog-t"
            data-node-id="pengaturan.katalog"
          >
            <h2 id="pg-katalog-t" className="sc-card__title">
              Preferensi katalog
            </h2>
            <div className="pg-grid">
              <label className="sc-field">
                <span className="sc-field__label">Kategori favorit</span>
                <select
                  name="category"
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue={settings.catalog.preferredCategories[0] ?? ""}
                >
                  <option value="">Semua kategori</option>
                  {categories.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Komisi minimal</span>
                <select
                  name="minCommission"
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue={String(settings.catalog.minCommission)}
                >
                  {[0, 3, 5, 8].map((o) => (
                    <option key={o} value={String(o)}>
                      {o ? `${o}%` : "Semua"}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">Urutan default</span>
                <select
                  name="defaultSort"
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue={settings.catalog.defaultSort}
                >
                  {[
                    ["commission", "Komisi tertinggi"],
                    ["sales", "Terlaris"],
                    ["price_asc", "Harga termurah"],
                    ["price_desc", "Harga termahal"],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sc-field">
                <span className="sc-field__label">
                  Simpan cache hasil pencarian
                </span>
                <select
                  name="cacheTtlHours"
                  className="sc-select"
                  style={{ minHeight: "40px" }}
                  defaultValue={String(settings.catalog.cacheTtlHours)}
                >
                  {[1, 6, 24].map((o) => (
                    <option key={o} value={String(o)}>
                      {o} jam
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section
            id="pg-data"
            className="sc-card pg-danger"
            aria-labelledby="pg-data-t"
            data-node-id="pengaturan.data"
          >
            <h2 id="pg-data-t" className="sc-card__title">
              Data & akun
            </h2>
            <div className="pg-toggles">
              <div className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>Ekspor data</strong>
                  <span className="sc-sub">
                    Profil, link, konten, jadwal, dan log dalam satu file JSON.
                    Token tidak ikut diekspor.
                  </span>
                </span>
                <a
                  className="sc-btn sc-btn--light sc-btn--sm"
                  href="/api/account/export"
                  download
                >
                  <Icon icon="lucide:download" aria-hidden="true" />
                  Ekspor
                </a>
              </div>
              <div className="pg-toggle">
                <span>
                  <strong style={{ fontSize: "13px" }}>
                    Hapus akun & semua data
                  </strong>
                  <span className="sc-sub">
                    Token dicabut dan data dihapus. Lihat kebijakan privasi.
                  </span>
                </span>
                <a
                  className="sc-btn sc-btn--sm"
                  href="/privasi"
                  style={{
                    background: "var(--sc-red-bg)",
                    color: "var(--sc-red)",
                  }}
                >
                  <Icon icon="lucide:trash-2" aria-hidden="true" />
                  Ajukan penghapusan
                </a>
              </div>
            </div>
          </section>

          {dirty ? (
            <div
              className="pg-bar"
              role="region"
              aria-label="Perubahan belum disimpan"
            >
              <span style={{ fontSize: "13px" }}>
                Ada perubahan yang belum disimpan.
              </span>
              <span className="sc-row">
                <button
                  type="button"
                  className="sc-btn sc-btn--light sc-btn--sm"
                  onClick={reset}
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  className="sc-btn sc-btn--accent sc-btn--sm"
                  disabled={saving}
                >
                  {saving ? "Menyimpan…" : "Simpan perubahan"}
                </button>
              </span>
            </div>
          ) : null}
        </div>
      </div>
      {toast ? (
        <div className="sc-toast" role="status">
          {toast}
        </div>
      ) : null}
    </form>
  );
}
