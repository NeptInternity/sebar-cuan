import { useMemo, useState } from "react";

export const css = `
.bi-root { --bi-bg:#e9e9e6; --bi-card:#fff; --bi-panel:#f4f4f1; --bi-line:#e4e4df; --bi-ink:#151515; --bi-ink-hover:#2c2c2c; --bi-on-dark:#fff; --bi-muted:#5f5f5a; --bi-orange:#cc4519; --bi-orange-tint:#fde8df; --bi-hatch-a:#e1e1dc; --bi-hatch-b:#f0f0ec; --bi-glass:rgb(255 255 255 / 18%);
  min-height:100vh; padding:24px 12px 40px; background:var(--bi-bg); color:var(--bi-ink); font-family:Geist, ui-sans-serif, system-ui, sans-serif; }
.bi-root *, .bi-root *::before, .bi-root *::after { box-sizing:border-box; }
.bi-root h1, .bi-root h2, .bi-root p, .bi-root ol, .bi-root ul { margin:0; padding:0; list-style:none; }
:where(.bi-root) button, :where(.bi-root) input { font:inherit; color:inherit; }
.bi-wrap { display:flex; max-width:440px; flex-direction:column; gap:14px; margin:0 auto; }
.bi-profile { display:flex; flex-direction:column; align-items:center; gap:10px; padding:24px 20px 20px; border-radius:28px; background:var(--bi-card); text-align:center; }
.bi-avatar { display:grid; place-items:center; width:76px; height:76px; border-radius:50%; background:var(--bi-orange); color:var(--bi-on-dark); font-size:26px; font-weight:600; }
.bi-profile h1 { font-size:20px; font-weight:600; }
.bi-handle { color:var(--bi-muted); font-size:13px; }
.bi-bio { max-width:320px; font-size:14px; line-height:1.5; }
.bi-socials { display:flex; gap:8px; }
.bi-socials a { display:grid; place-items:center; width:40px; height:40px; border-radius:50%; background:var(--bi-panel); color:var(--bi-ink); font-size:18px; }
.bi-disc { display:flex; gap:8px; padding:12px 14px; border-radius:16px; background:var(--bi-orange-tint); font-size:12px; line-height:1.5; }
.bi-search { display:flex; align-items:center; gap:8px; min-height:48px; padding:0 16px; border-radius:999px; background:var(--bi-card); }
.bi-search input { flex:1; min-width:0; border:0; background:transparent; font-size:15px; outline:none; }
.bi-search:focus-within { outline:2px solid var(--bi-ink); outline-offset:2px; }
.bi-list { display:flex; flex-direction:column; gap:10px; }
.bi-item { display:grid; grid-template-columns:auto 72px minmax(0,1fr); gap:12px; align-items:center; padding:10px; border-radius:22px; background:var(--bi-card); }
.bi-item[data-hit="true"] { box-shadow:inset 0 0 0 2px var(--bi-orange); }
.bi-no { display:grid; place-items:center; min-width:36px; height:36px; padding:0 6px; border-radius:12px; background:var(--bi-ink); color:var(--bi-on-dark); font-size:14px; font-weight:600; font-variant-numeric:tabular-nums; }
.bi-thumb { display:grid; place-items:center; width:72px; height:72px; border-radius:16px; background:repeating-linear-gradient(135deg, var(--bi-hatch-a) 0 6px, var(--bi-hatch-b) 6px 12px); color:var(--bi-muted); font-size:20px; }
.bi-info { display:flex; min-width:0; flex-direction:column; gap:6px; }
.bi-name { overflow:hidden; font-size:14px; font-weight:600; line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
.bi-note { color:var(--bi-muted); font-size:12px; line-height:1.4; }
.bi-buy { display:inline-flex; align-self:flex-start; align-items:center; gap:6px; min-height:36px; padding:0 14px; border-radius:999px; background:var(--bi-orange); color:var(--bi-on-dark); font-size:13px; font-weight:500; text-decoration:none; transition:filter 150ms ease; }
.bi-buy:hover { filter:brightness(1.08); }
.bi-buy:focus-visible, .bi-socials a:focus-visible, .bi-foot a:focus-visible { outline:2px solid var(--bi-ink); outline-offset:2px; }
.bi-empty { padding:24px; border-radius:22px; background:var(--bi-card); color:var(--bi-muted); font-size:14px; text-align:center; }
.bi-foot { display:flex; flex-direction:column; align-items:center; gap:6px; margin-top:8px; color:var(--bi-muted); font-size:12px; text-align:center; }
.bi-foot a { color:var(--bi-ink); }
.bi-sr { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
`;

const ITEMS = [
  {
    no: 16,
    name: "Set pisau dapur 6 pcs stainless",
    note: "Tajam lama, gagang anti licin",
    code: "pd16bi",
  },
  {
    no: 15,
    name: "Lampu tidur sensor gerak isi ulang",
    note: "Nyala otomatis waktu lewat",
    code: "lt15bi",
  },
  {
    no: 14,
    name: "Rak sepatu lipat 5 susun",
    note: "Bisa dilipat, hemat tempat",
    code: "rs14bi",
  },
  {
    no: 13,
    name: "Tumbler stainless 900 ml",
    note: "Dingin sampai 12 jam",
    code: "tb13bi",
  },
  {
    no: 12,
    name: "Rice cooker mini 0,8 L anti lengket",
    note: "Masak nasi 15 menit, pas berdua",
    code: "rc12bi",
  },
  {
    no: 11,
    name: "Kotak makan 3 sekat microwave-safe",
    note: "Bekal kantor, tidak bocor",
    code: "km11bi",
  },
];

export default function Page() {
  const [query, setQuery] = useState("");
  const [going, setGoing] = useState("");
  const q = query
    .trim()
    .replace(/^no\.?\s*/i, "")
    .toLowerCase();
  const list = useMemo(
    () =>
      ITEMS.filter(
        (item) =>
          !q || String(item.no) === q || item.name.toLowerCase().includes(q),
      ),
    [q],
  );

  return (
    <main className="bi-root" data-node-id="bio.page">
      <div className="bi-wrap">
        <header className="bi-profile">
          <span className="bi-avatar" aria-hidden="true">
            RR
          </span>
          <h1>Rina Rahma</h1>
          <p className="bi-handle">sebarcuan.id/@rinaracik</p>
          <p className="bi-bio">
            Racikan rumah tangga hemat & barang dapur yang beneran aku pakai 🍳
          </p>
          <nav className="bi-socials" aria-label="Media sosial Rina">
            <a href="#/bio" aria-label="Instagram @rinaracik">
              <iconify-icon
                icon="mdi:instagram"
                aria-hidden="true"
              ></iconify-icon>
            </a>
            <a href="#/bio" aria-label="Threads @rinaracik">
              <iconify-icon
                icon="simple-icons:threads"
                aria-hidden="true"
              ></iconify-icon>
            </a>
            <a href="#/bio" aria-label="Facebook Racik Rumah Rina">
              <iconify-icon
                icon="mdi:facebook"
                aria-hidden="true"
              ></iconify-icon>
            </a>
          </nav>
        </header>

        <p className="bi-disc">
          <iconify-icon
            icon="lucide:info"
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: "2px" }}
          ></iconify-icon>
          <span>
            <strong>Link affiliate.</strong> Aku dapat komisi kecil kalau kamu
            beli lewat link di bawah, tanpa biaya tambahan untukmu.
          </span>
        </p>

        <label className="bi-search">
          <iconify-icon icon="lucide:search" aria-hidden="true"></iconify-icon>
          <span className="bi-sr">Cari nomor atau nama produk</span>
          <input
            type="search"
            inputMode="search"
            placeholder="Cari nomor dari video, mis. 12"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        {list.length ? (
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
                  <iconify-icon icon="lucide:image"></iconify-icon>
                </span>
                <div className="bi-info">
                  <h2 className="bi-name">{item.name}</h2>
                  <p className="bi-note">{item.note}</p>
                  <a
                    className="bi-buy"
                    href="#/bio"
                    onClick={(event) => {
                      event.preventDefault();
                      setGoing(item.code);
                    }}
                    aria-label={`Beli ${item.name} di Shopee`}
                  >
                    Beli di Shopee
                    <iconify-icon
                      icon="lucide:arrow-up-right"
                      aria-hidden="true"
                    ></iconify-icon>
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

        {going ? (
          <p
            className="bi-disc"
            role="status"
            style={{ background: "var(--bi-card)" }}
          >
            <iconify-icon
              icon="lucide:external-link"
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: "2px" }}
            ></iconify-icon>
            <span>
              Mengarahkan lewat <strong>sebarcuan.id/go/{going}</strong> ke
              halaman produk Shopee (demo, tidak membuka tab baru).
            </span>
          </p>
        ) : null}

        <footer className="bi-foot">
          <p>Harga dan stok mengikuti Shopee saat kamu membuka link.</p>
          <p>
            Dibuat dengan Sebar Cuan · <a href="#/privasi">Privasi</a>
          </p>
        </footer>
      </div>
    </main>
  );
}
