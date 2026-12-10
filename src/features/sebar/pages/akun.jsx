"use client";
/* Ported from design/akun.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/akun.css";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "../api";
import { PLAT } from "../ui";

const NAME = {
  instagram: "Instagram",
  facebook: "Facebook Page",
  threads: "Threads",
};
const day = (value) =>
  value
    ? new Date(value).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

export default function Page({
  accounts,
  shopee: savedShopee,
  notifications,
  mode,
  flash,
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [shopee, setShopee] = useState({
    appId: "",
    secret: "",
    state:
      savedShopee.status === "verified"
        ? "verified"
        : savedShopee.status === "invalid"
          ? "invalid"
          : "draft",
    error: savedShopee.lastError,
  });
  const [toast, setToast] = useState("");
  const timer = useRef(0);
  const notify = (message) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 4000);
  };
  useEffect(() => {
    if (flash) notify(flash);
  }, [flash]);

  const act = async (account, request, done) => {
    setBusy(account.platform);
    try {
      const result = await request();
      if (result?.data?.authorizeUrl) {
        window.location.assign(result.data.authorizeUrl);
        return;
      }
      notify(done);
      router.refresh();
    } catch (error) {
      notify(error.message);
    }
    setBusy("");
  };
  const connect = (account) =>
    act(
      account,
      () =>
        api(`/api/social-accounts/${account.platform}/connect`, {
          method: "POST",
        }),
      `${NAME[account.platform]} terhubung · token disimpan terenkripsi`,
    );
  const refresh = (account) =>
    act(
      account,
      () =>
        api(`/api/social-accounts/${account.platform}/refresh`, {
          method: "POST",
        }),
      `Token ${NAME[account.platform]} diperbarui`,
    );
  const disconnect = (account) => {
    if (
      !window.confirm(
        `Putuskan ${NAME[account.platform]}? Jadwal ke akun ini akan gagal sampai dihubungkan lagi.`,
      )
    )
      return;
    act(
      account,
      () =>
        api(`/api/social-accounts/${account.platform}`, { method: "DELETE" }),
      `${NAME[account.platform]} diputuskan`,
    );
  };
  const saveShopee = async (event) => {
    event.preventDefault();
    if (!/^\d{5,20}$/.test(shopee.appId) || shopee.secret.length < 8) {
      setShopee((s) => ({
        ...s,
        state: "invalid",
        error: "Isi AppID (angka) dan Secret (minimal 8 karakter).",
      }));
      return;
    }
    setShopee((s) => ({ ...s, state: "checking" }));
    try {
      const { data } = await api("/api/shopee/credentials", {
        method: "PUT",
        body: { appId: shopee.appId, secret: shopee.secret },
      });
      setShopee({
        appId: "",
        secret: "",
        state: data.status === "verified" ? "verified" : "invalid",
        error: data.lastError,
      });
      notify(
        data.status === "verified"
          ? "Kredensial Shopee terverifikasi dan disimpan terenkripsi"
          : (data.lastError ?? "Kredensial Shopee ditolak"),
      );
      router.refresh();
    } catch (error) {
      setShopee((s) => ({ ...s, state: "invalid", error: error.message }));
    }
  };

  return (
    <div data-node-id="akun.page">
      <div className="sc-head">
        <div>
          <h1>Akun terhubung</h1>
          <p>
            Koneksi lewat OAuth resmi. Token dan secret disimpan terenkripsi dan
            tidak pernah ditampilkan ulang.
          </p>
        </div>
        {mode === "mock" ? (
          <span className="sc-mode">
            <Icon icon="lucide:flask-conical" aria-hidden="true" />
            Mode uji · tanpa panggilan API asli
          </span>
        ) : null}
      </div>

      <div className="ak-grid">
        {accounts.map((account) => {
          const ok =
            account.connected &&
            account.status === "active" &&
            (account.daysLeft === null || account.daysLeft >= 0);
          return (
            <section
              key={account.platform}
              className="sc-card ak-card"
              aria-labelledby={`ak-${account.platform}`}
              data-node-id={`akun.${account.platform}`}
            >
              <div className="ak-card__top">
                <span
                  className="sc-plat"
                  data-p={PLAT[account.platform].p}
                  aria-hidden="true"
                >
                  <Icon icon={PLAT[account.platform].icon} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h2 id={`ak-${account.platform}`} className="sc-card__title">
                    {NAME[account.platform]}
                  </h2>
                  <p className="sc-caption sc-trunc">
                    {account.username ?? "Belum terhubung"}
                  </p>
                </div>
                <span
                  className="sc-status"
                  data-tone={ok ? "ok" : account.connected ? "bad" : "wait"}
                >
                  {ok
                    ? "Terhubung"
                    : account.connected
                      ? "Perlu login ulang"
                      : "Belum terhubung"}
                </span>
              </div>
              {account.connected ? (
                <>
                  <dl className="ak-dl">
                    <dt>Jenis</dt>
                    <dd>{account.accountType}</dd>
                    <dt>Token</dt>
                    <dd style={{ color: ok ? undefined : "var(--sc-red)" }}>
                      {account.tokenExpiresAt
                        ? `${ok ? "s.d." : "Kedaluwarsa"} ${day(account.tokenExpiresAt)}`
                        : "Tanpa kedaluwarsa"}
                    </dd>
                    <dt>Refresh otomatis</dt>
                    <dd>
                      {account.lastError
                        ? `Gagal: ${account.lastError}`
                        : account.tokenExpiresAt
                          ? "7 hari sebelum habis"
                          : "Tidak perlu"}
                    </dd>
                  </dl>
                  <div>
                    <p className="sc-caption" style={{ marginBottom: "6px" }}>
                      Izin yang diberikan
                    </p>
                    <div className="ak-scopes">
                      {account.scopes.map((s) => (
                        <code key={s}>{s}</code>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="sc-caption">
                  Hubungkan lewat login resmi {NAME[account.platform]} untuk
                  mempublikasikan dan membalas komentar.
                </p>
              )}
              <div className="ak-actions">
                {!ok ? (
                  <button
                    type="button"
                    className="sc-btn sc-btn--accent"
                    disabled={busy === account.platform}
                    onClick={() => connect(account)}
                  >
                    <Icon icon="lucide:log-in" aria-hidden="true" />
                    {busy === account.platform
                      ? "Mengalihkan…"
                      : account.connected
                        ? "Hubungkan ulang"
                        : "Hubungkan"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="sc-btn sc-btn--light"
                    disabled={busy === account.platform}
                    onClick={() => refresh(account)}
                  >
                    <Icon icon="lucide:refresh-cw" aria-hidden="true" />
                    {busy === account.platform
                      ? "Memperbarui…"
                      : "Perbarui token"}
                  </button>
                )}
                {account.connected ? (
                  <button
                    type="button"
                    className="sc-btn sc-btn--ghost"
                    disabled={busy === account.platform}
                    onClick={() => disconnect(account)}
                  >
                    Putuskan
                  </button>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>

      <div className="ak-row">
        <section
          className="sc-card"
          aria-labelledby="ak-shopee"
          data-node-id="akun.shopee"
        >
          <div className="sc-card__head">
            <div className="sc-row" style={{ flexWrap: "nowrap" }}>
              <span className="sc-plat" data-p="sp" aria-hidden="true">
                <Icon icon="lucide:shopping-bag" />
              </span>
              <div>
                <h2 id="ak-shopee" className="sc-card__title">
                  Shopee Affiliate Open API
                </h2>
                <p className="sc-caption">
                  AppID dan Secret dari dashboard Shopee Affiliate milikmu.
                </p>
              </div>
            </div>
            <span
              className="sc-status"
              data-tone={
                shopee.state === "verified"
                  ? "ok"
                  : shopee.state === "checking"
                    ? "run"
                    : shopee.state === "invalid"
                      ? "bad"
                      : "wait"
              }
            >
              {
                {
                  verified: "Terverifikasi",
                  checking: "Memeriksa…",
                  invalid: "Tidak valid",
                  draft: "Belum disimpan",
                }[shopee.state]
              }
            </span>
          </div>
          <form className="ak-form" onSubmit={saveShopee} noValidate>
            <label className="sc-field">
              <span className="sc-field__label">AppID</span>
              <input
                className="sc-input"
                inputMode="numeric"
                value={shopee.appId}
                aria-invalid={shopee.state === "invalid"}
                aria-describedby="ak-appid-msg"
                onChange={(event) =>
                  setShopee((s) => ({
                    ...s,
                    appId: event.target.value,
                    state: "draft",
                  }))
                }
              />
              {shopee.state === "invalid" ? (
                <span id="ak-appid-msg" className="sc-field__error">
                  {shopee.error ?? "AppID atau Secret tidak valid."}
                </span>
              ) : (
                <span id="ak-appid-msg" className="sc-field__hint">
                  {savedShopee.appId
                    ? `Tersimpan: ${savedShopee.appId}`
                    : "Contoh: 18311420021"}
                </span>
              )}
            </label>
            <label className="sc-field">
              <span className="sc-field__label">Secret</span>
              <span className="ak-secret">
                <input
                  className="sc-input"
                  type={showSecret ? "text" : "password"}
                  autoComplete="off"
                  value={shopee.secret}
                  placeholder={
                    savedShopee.connected
                      ? "•••••••••••• tersimpan"
                      : "Secret dari dashboard Shopee"
                  }
                  onChange={(event) =>
                    setShopee((s) => ({
                      ...s,
                      secret: event.target.value,
                      state: "draft",
                    }))
                  }
                />
                <button
                  type="button"
                  aria-label={
                    showSecret ? "Sembunyikan secret" : "Tampilkan secret"
                  }
                  aria-pressed={showSecret}
                  onClick={() => setShowSecret((v) => !v)}
                >
                  <Icon
                    icon={showSecret ? "lucide:eye-off" : "lucide:eye"}
                    aria-hidden="true"
                  />
                </button>
              </span>
              <span className="sc-field__hint">
                Isi AppID dan Secret lagi untuk mengganti.
              </span>
            </label>
            <div className="ak-wide sc-lock">
              <Icon icon="lucide:shield" aria-hidden="true" />
              <span>
                Disimpan terenkripsi di server, dipakai untuk menandatangani
                request GraphQL. Secret lama tidak pernah dikirim kembali ke
                browser.
              </span>
            </div>
            <div
              className="ak-wide sc-row"
              style={{ justifyContent: "space-between" }}
            >
              <span className="sc-caption">
                {savedShopee.lastVerifiedAt
                  ? `Terakhir diverifikasi ${day(savedShopee.lastVerifiedAt)}`
                  : "Belum pernah diverifikasi"}
              </span>
              <button
                type="submit"
                className="sc-btn sc-btn--dark"
                disabled={shopee.state === "checking"}
              >
                <Icon icon="lucide:badge-check" aria-hidden="true" />
                Simpan & uji koneksi
              </button>
            </div>
          </form>
        </section>

        <section
          className="sc-card"
          aria-labelledby="ak-notes"
          data-node-id="akun.notifications"
        >
          <div className="sc-card__head">
            <h2 id="ak-notes" className="sc-card__title">
              Notifikasi terbaru
            </h2>
            <span className="sc-count">{notifications.length}</span>
          </div>
          <ul className="ak-notes">
            {notifications.length ? (
              notifications.map((note) => (
                <li
                  key={note.id}
                  className="ak-note"
                  data-tone={
                    /failed|expired|gagal/i.test(note.type) ? "bad" : undefined
                  }
                >
                  <Icon icon="lucide:bell" aria-hidden="true" />
                  <span>
                    <strong>{note.title}.</strong> {note.message}
                  </span>
                </li>
              ))
            ) : (
              <li className="ak-note">
                <Icon icon="lucide:bell" aria-hidden="true" />
                <span>Belum ada notifikasi.</span>
              </li>
            )}
          </ul>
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
