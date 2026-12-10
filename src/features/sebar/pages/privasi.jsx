"use client";
/* Ported from design/privasi.page.jsx (DesainPakeAI prototype). */
import "../styles/privasi.css";
import { useState } from "react";
import { api } from "../api";

const DATA = [
  [
    "Akun",
    "Email, nama tampilan, username link-in-bio, zona waktu",
    "Selama akun aktif",
  ],
  [
    "Token platform",
    "Access token Instagram, Facebook Page, Threads (terenkripsi)",
    "Sampai akun diputus atau dihapus",
  ],
  [
    "Kredensial Shopee",
    "AppID dan Secret (Secret terenkripsi, tidak pernah ditampilkan ulang)",
    "Sampai diganti atau dihapus",
  ],
  ["Konten", "Video, caption, jadwal, status publikasi", "Selama akun aktif"],
  [
    "Klik link",
    "Waktu, kode link, subId, negara perkiraan, hash IP",
    "Selama akun aktif",
  ],
  ["Log", "Publish log, audit log, engagement log", "Selama akun aktif"],
];
const SCOPES = { all: "Semua data dan akun", tokens: "Hanya token platform" };
const STATUS = { processing: "Sedang diproses", completed: "Selesai" };
const when = (value) =>
  value
    ? new Date(value).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

export default function Page({ signedIn, status: initialStatus }) {
  const [scope, setScope] = useState("all");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [lookup, setLookup] = useState(initialStatus?.ticket ?? "");
  const [status, setStatus] = useState(initialStatus);

  const submit = async (event) => {
    event.preventDefault();
    if (confirm !== "HAPUS") {
      setError("Ketik HAPUS (huruf besar) untuk mengonfirmasi.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const { data } = await api("/api/privacy/deletion", {
        method: "POST",
        body: { scope, confirm },
      });
      setTicket(data);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };
  const check = async (event) => {
    event.preventDefault();
    try {
      setStatus(
        (
          await api(
            `/api/privacy/status?ticket=${encodeURIComponent(lookup.trim())}`,
          )
        ).data,
      );
      setError("");
    } catch (err) {
      setStatus(null);
      setError(err.message);
    }
  };

  return (
    <div className="pv-root" data-node-id="privasi.page">
      <div className="pv-frame">
        <header className="pv-top">
          <a className="pv-brand" href="/beranda">
            <span className="pv-mark" aria-hidden="true">
              S
            </span>
            Sebar Cuan
          </a>
          {signedIn && !ticket ? (
            <a className="pv-btn pv-btn--light" href="/beranda">
              Kembali ke aplikasi
            </a>
          ) : (
            <a className="pv-btn pv-btn--light" href="/masuk">
              Masuk
            </a>
          )}
        </header>

        <div className="pv-head" id="main-content">
          <h1>Kebijakan privasi & penghapusan data</h1>
          <p>
            Berlaku sejak 1 Desember 2026. Halaman ini menjelaskan data apa yang
            kami simpan, untuk apa, berapa lama, dan cara menghapusnya. Sebar
            Cuan tidak berafiliasi dengan Shopee maupun Meta.
          </p>
        </div>

        <div className="pv-layout">
          <nav className="pv-toc" aria-label="Isi kebijakan">
            {[
              ["pv-data", "Data yang disimpan"],
              ["pv-guna", "Penggunaan data"],
              ["pv-bagi", "Pihak ketiga"],
              ["pv-aman", "Keamanan"],
              ["pv-hak", "Hak kamu"],
              ["pv-hapus", "Penghapusan data"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(event) => {
                  event.preventDefault();
                  document
                    .getElementById(id)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                {label}
              </a>
            ))}
          </nav>

          <article className="pv-doc">
            <section
              id="pv-data"
              className="pv-sec"
              aria-labelledby="pv-data-t"
            >
              <h2 id="pv-data-t">Data yang disimpan</h2>
              <table className="pv-table">
                <thead>
                  <tr>
                    <th scope="col">Jenis</th>
                    <th scope="col">Isi</th>
                    <th scope="col">Retensi</th>
                  </tr>
                </thead>
                <tbody>
                  {DATA.map(([a, b, c]) => (
                    <tr key={a}>
                      <td style={{ fontWeight: 500 }}>{a}</td>
                      <td>{b}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{c}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section
              id="pv-guna"
              className="pv-sec"
              aria-labelledby="pv-guna-t"
            >
              <h2 id="pv-guna-t">Penggunaan data</h2>
              <ul>
                <li>
                  Mempublikasikan dan menjadwalkan konten ke akun yang kamu
                  hubungkan sendiri.
                </li>
                <li>
                  Membalas komentar di postingan milikmu sesuai aturan yang kamu
                  buat.
                </li>
                <li>
                  Menghitung klik, dan mencocokkan order serta komisi dari
                  laporan Shopee melalui subId.
                </li>
              </ul>
              <p>
                Kami tidak menjual data dan tidak memakai data komentar
                pengikutmu untuk iklan.
              </p>
            </section>
            <section
              id="pv-bagi"
              className="pv-sec"
              aria-labelledby="pv-bagi-t"
            >
              <h2 id="pv-bagi-t">Pihak ketiga</h2>
              <p>
                Data dikirim hanya ke API resmi yang diperlukan: Meta Graph API
                (Instagram & Facebook), Threads API, dan Shopee Affiliate Open
                API, serta penyedia penyimpanan dan pemrosesan video kami.
              </p>
            </section>
            <section
              id="pv-aman"
              className="pv-sec"
              aria-labelledby="pv-aman-t"
            >
              <h2 id="pv-aman-t">Keamanan</h2>
              <p>
                Token dan secret dienkripsi saat disimpan, IP pengunjung
                disimpan sebagai hash, dan setiap webhook diverifikasi dengan
                signature.
              </p>
            </section>
            <section id="pv-hak" className="pv-sec" aria-labelledby="pv-hak-t">
              <h2 id="pv-hak-t">Hak kamu</h2>
              <p>
                Kamu bisa mengekspor data dari menu Pengaturan, memutus akun
                platform kapan saja, dan meminta penghapusan seluruh data lewat
                formulir di halaman ini.
              </p>
            </section>
            <section
              id="pv-hapus"
              className="pv-sec"
              aria-labelledby="pv-hapus-t"
            >
              <h2 id="pv-hapus-t">Penghapusan data</h2>
              <p>
                Penghapusan diproses saat kamu mengonfirmasi: token platform
                dicabut, jadwal dibatalkan, dan untuk penghapusan akun seluruh
                data serta video ikut dihapus. Permintaan dari Meta (data
                deletion callback) diproses dengan alur yang sama. Setiap
                permintaan mendapat kode status yang bisa dicek di halaman ini
                tanpa masuk.
              </p>
            </section>
          </article>

          <aside className="pv-card" aria-labelledby="pv-form-t">
            <h2 id="pv-form-t">Ajukan penghapusan data</h2>
            {ticket ? (
              <div className="pv-done" role="status">
                {ticket.scope === "all"
                  ? "Akun dan seluruh data sudah dihapus."
                  : "Semua token platform sudah dicabut."}
                <br />
                Simpan kode status: <code>{ticket.ticket}</code>
                {ticket.scope === "tokens" ? (
                  <button
                    type="button"
                    className="pv-btn pv-btn--light"
                    style={{ width: "100%", marginTop: "12px" }}
                    onClick={() => {
                      setTicket(null);
                      setConfirm("");
                    }}
                  >
                    Ajukan permintaan lain
                  </button>
                ) : null}
              </div>
            ) : signedIn ? (
              <form
                onSubmit={submit}
                noValidate
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <label className="pv-field">
                  Yang dihapus
                  <select
                    className="pv-input"
                    value={scope}
                    onChange={(event) => setScope(event.target.value)}
                  >
                    {Object.entries(SCOPES).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="pv-field">
                  Ketik <strong>HAPUS</strong> untuk konfirmasi
                  <input
                    className="pv-input"
                    value={confirm}
                    autoComplete="off"
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby="pv-err"
                    onChange={(event) => setConfirm(event.target.value)}
                  />
                </label>
                <p className="pv-hint">
                  Penghapusan{" "}
                  {scope === "all" ? "akun dan seluruh data" : "token platform"}{" "}
                  langsung diproses dan tidak bisa dibatalkan.
                </p>
                {error ? (
                  <p id="pv-err" className="pv-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="pv-btn" disabled={busy}>
                  {busy ? "Memproses…" : "Hapus sekarang"}
                </button>
              </form>
            ) : (
              <p className="pv-hint">
                <a href="/masuk">Masuk</a> dulu untuk menghapus data akunmu.
              </p>
            )}
            <form
              onSubmit={check}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                marginTop: "20px",
              }}
            >
              <label className="pv-field">
                Cek status penghapusan
                <input
                  className="pv-input"
                  value={lookup}
                  placeholder="DEL-XXXXXXXXXX"
                  pattern="DEL-[A-Z0-9]{10}"
                  required
                  onChange={(event) =>
                    setLookup(event.target.value.toUpperCase())
                  }
                />
              </label>
              <button type="submit" className="pv-btn pv-btn--light">
                Cek status
              </button>
              {status ? (
                <p className="pv-hint" role="status">
                  <code>{status.ticket}</code> ·{" "}
                  {SCOPES[status.scope] ?? status.scope} ·{" "}
                  {STATUS[status.status] ?? status.status} · diajukan{" "}
                  {when(status.createdAt)}
                  {status.completedAt
                    ? `, selesai ${when(status.completedAt)}`
                    : ""}
                </p>
              ) : null}
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
