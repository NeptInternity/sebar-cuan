"use client";
/* Ported from design/masuk.page.jsx (DesainPakeAI prototype).
   The prototype used a magic link; the PRD asks for email + password via
   Better Auth, so the form signs in or registers for real. */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { siteConfig } from "@/config/site";
import { Icon } from "../icon";
import "../styles/masuk.css";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Page({ initialMode = "masuk" }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState({ field: "", message: "" });
  const [busy, setBusy] = useState(false);
  const daftar = mode === "daftar";

  const switchMode = (next) => {
    setMode(next);
    setError({ field: "", message: "" });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (daftar && !name.trim())
      return setError({ field: "name", message: "Isi nama kamu." });
    if (!EMAIL.test(email.trim()))
      return setError({
        field: "email",
        message: "Masukkan alamat email yang valid.",
      });
    if (password.length < 8)
      return setError({
        field: "password",
        message: "Password minimal 8 karakter.",
      });
    if (daftar && !agree)
      return setError({
        field: "agree",
        message: "Setujui syarat dan kebijakan privasi untuk mendaftar.",
      });
    setError({ field: "", message: "" });
    setBusy(true);
    try {
      const credentials = { email: email.trim(), password };
      const result = daftar
        ? await authClient.signUp.email({ ...credentials, name: name.trim() })
        : await authClient.signIn.email(credentials);
      if (result.error) {
        setError({
          field: "form",
          message: daftar
            ? "Akun belum bisa dibuat. Mungkin email ini sudah terdaftar, coba masuk."
            : "Email atau password salah. Periksa lagi lalu coba ulang.",
        });
        return;
      }
      router.replace(siteConfig.homePath);
      router.refresh();
    } catch {
      setError({
        field: "form",
        message: "Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setBusy(false);
    }
  };

  const invalid = (field) => (error.field === field ? "true" : "false");

  return (
    <div className="ms-root" data-node-id="masuk.page">
      <section className="ms-hero" aria-label="Tentang Sebar Cuan">
        <div className="ms-brand">
          <span className="ms-mark" aria-hidden="true">
            S
          </span>
          Sebar Cuan
        </div>
        <div>
          <h1>Satu tempat untuk konten affiliate yang rapi dan terukur.</h1>
          <p>
            Cari produk, buat video vertikal, jadwalkan ke Instagram, Facebook,
            dan Threads, lalu lihat klik sampai komisi.
          </p>
        </div>
        <ul className="ms-points">
          <li>
            <Icon icon="lucide:link" aria-hidden="true" />
            Link pelacak per platform dengan subId
          </li>
          <li>
            <Icon icon="lucide:calendar-clock" aria-hidden="true" />
            Publikasi terjadwal lewat API resmi
          </li>
          <li>
            <Icon icon="lucide:badge-check" aria-hidden="true" />
            Disclosure affiliate otomatis di setiap konten
          </li>
        </ul>
      </section>

      <main id="main-content" className="ms-side">
        <form
          className="ms-form"
          onSubmit={submit}
          noValidate
          aria-labelledby="ms-title"
          aria-busy={busy}
        >
          <div>
            <h1 id="ms-title" className="ms-title">
              {daftar ? "Buat akun kreator" : "Masuk ke akunmu"}
            </h1>
            <p className="ms-sub" style={{ marginTop: "4px" }}>
              {daftar
                ? "Daftar dengan email dan password."
                : "Masuk dengan email dan password yang kamu daftarkan."}
            </p>
          </div>
          <div
            className="ms-tabs"
            role="tablist"
            aria-label="Masuk atau daftar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!daftar}
              onClick={() => switchMode("masuk")}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={daftar}
              onClick={() => switchMode("daftar")}
            >
              Daftar
            </button>
          </div>
          {daftar ? (
            <label className="ms-field">
              Nama
              <input
                className="ms-input"
                name="name"
                autoComplete="name"
                value={name}
                maxLength={100}
                placeholder="Nama kamu"
                aria-invalid={invalid("name")}
                aria-describedby="ms-error"
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          ) : null}
          <label className="ms-field">
            Email
            <input
              className="ms-input"
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              maxLength={254}
              placeholder="nama@email.com"
              aria-invalid={invalid("email")}
              aria-describedby="ms-error"
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="ms-field">
            Password
            <input
              className="ms-input"
              type="password"
              name="password"
              autoComplete={daftar ? "new-password" : "current-password"}
              value={password}
              maxLength={128}
              placeholder={daftar ? "Minimal 8 karakter" : "Password kamu"}
              aria-invalid={invalid("password")}
              aria-describedby="ms-error"
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {daftar ? (
            <label className="ms-check">
              <input
                type="checkbox"
                checked={agree}
                onChange={(event) => setAgree(event.target.checked)}
              />
              <span>
                Saya setuju dengan syarat layanan dan{" "}
                <Link className="ms-link" href="/privasi">
                  kebijakan privasi
                </Link>
                , termasuk kewajiban mencantumkan disclosure affiliate.
              </span>
            </label>
          ) : null}
          {error.message ? (
            <p id="ms-error" className="ms-error" role="alert">
              {error.message}
            </p>
          ) : null}
          <button type="submit" className="ms-btn" disabled={busy}>
            {busy ? "Memproses…" : daftar ? "Daftar" : "Masuk"}
          </button>
          <p className="ms-note">
            Sebar Cuan adalah alat independen dan tidak berafiliasi dengan
            Shopee maupun Meta.
          </p>
        </form>
      </main>
    </div>
  );
}
