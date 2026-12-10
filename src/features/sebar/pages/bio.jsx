"use client";
/* Ported from design/bio.page.jsx (DesainPakeAI prototype). */
import { Icon } from "../icon";
import "../styles/bio.css";
import { useState } from "react";

const SOCIAL_ICON = {
  instagram: "mdi:instagram",
  threads: "simple-icons:threads",
  facebook: "mdi:facebook",
};
const SOCIAL_URL = {
  instagram: (name) => `https://www.instagram.com/${name.replace(/^@/, "")}`,
  threads: (name) =>
    `https://www.threads.com/${name.startsWith("@") ? name : "@" + name}`,
  facebook: () => null,
};
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export default function Page({ bio, host }) {
  const [query, setQuery] = useState("");
  const q = query
    .trim()
    .replace(/^no\.?\s*/i, "")
    .toLowerCase();
  const items = bio.items.map((item) => ({
    no: item.number,
    name: item.name,
    note: item.caption,
    code: item.code,
    imageUrl: item.imageUrl,
  }));
  const list = items.filter(
    (item) =>
      !q || String(item.no) === q || item.name.toLowerCase().includes(q),
  );

  return (
    <main id="main-content" className="bi-root" data-node-id="bio.page">
      <div className="bi-wrap">
        <header className="bi-profile">
          <span className="bi-avatar" aria-hidden="true">
            {initials(bio.displayName || bio.username)}
          </span>
          <h1>{bio.displayName || bio.username}</h1>
          <p className="bi-handle">
            {host}/@{bio.username}
          </p>
          {bio.bio ? <p className="bi-bio">{bio.bio}</p> : null}
          {bio.socials.some((social) =>
            SOCIAL_URL[social.platform]?.(social.username),
          ) ? (
            <nav
              className="bi-socials"
              aria-label={`Media sosial ${bio.displayName || bio.username}`}
            >
              {bio.socials.map((social) => {
                const url = SOCIAL_URL[social.platform]?.(social.username);
                return url ? (
                  <a
                    key={social.platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${social.platform} ${social.username}`}
                  >
                    <Icon
                      icon={SOCIAL_ICON[social.platform]}
                      aria-hidden="true"
                    />
                  </a>
                ) : null;
              })}
            </nav>
          ) : null}
        </header>

        <p className="bi-disc">
          <Icon
            icon="lucide:info"
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: "2px" }}
          />
          <span>
            <strong>Link affiliate.</strong> Aku dapat komisi kecil kalau kamu
            beli lewat link di bawah, tanpa biaya tambahan untukmu.
          </span>
        </p>

        <label className="bi-search">
          <Icon icon="lucide:search" aria-hidden="true" />
          <span className="bi-sr">Cari nomor atau nama produk</span>
          <input
            type="search"
            inputMode="search"
            placeholder="Cari nomor dari video, mis. 12"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        {!items.length ? (
          <p className="bi-empty" role="status">
            Belum ada produk di halaman ini.
          </p>
        ) : list.length ? (
          <ol className="bi-list" aria-label="Produk rekomendasi">
            {list.map((item) => (
              <li
                key={item.no}
                className="bi-item"
                data-hit={q !== "" && String(item.no) === q ? "true" : "false"}
              >
                <span className="bi-no" aria-label={`Nomor ${item.no}`}>
                  {item.no}
                </span>
                <span className="bi-thumb" aria-hidden="true">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt=""
                      width="64"
                      height="64"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "inherit",
                      }}
                    />
                  ) : (
                    <Icon icon="lucide:image" />
                  )}
                </span>
                <div className="bi-info">
                  <h2 className="bi-name">{item.name}</h2>
                  {item.note ? <p className="bi-note">{item.note}</p> : null}
                  <a
                    className="bi-buy"
                    href={`/go/${item.code}?src=bio`}
                    rel="nofollow sponsored"
                    aria-label={`Beli ${item.name} di Shopee`}
                  >
                    Beli di Shopee
                    <Icon icon="lucide:arrow-up-right" aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="bi-empty" role="status">
            Nomor “{query}” tidak ditemukan. Produk mungkin sudah diganti, coba
            cek video terbaru.
          </p>
        )}

        <footer className="bi-foot">
          <p>Harga dan stok mengikuti Shopee saat kamu membuka link.</p>
          <p>
            Dibuat dengan Sebar Cuan · <a href="/privasi">Privasi</a>
          </p>
        </footer>
      </div>
    </main>
  );
}
