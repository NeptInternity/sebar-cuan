"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Icon } from "./icon";
import "./styles/shell.css";

// Ported from design/sebar-shell.layout.jsx (DesainPakeAI prototype).

const NAV = [
  { label: "Beranda", href: "/beranda" },
  { label: "Katalog", href: "/katalog" },
  { label: "Studio Konten", href: "/studio" },
  { label: "Kalender", href: "/kalender" },
  { label: "Engagement", href: "/engagement" },
  { label: "Analitik", href: "/analitik" },
];

const RAIL = [
  { icon: "lucide:link-2", label: "Link affiliate", href: "/link" },
  { icon: "lucide:history", label: "Riwayat & log", href: "/riwayat" },
  { icon: "lucide:plug", label: "Akun terhubung", href: "/akun" },
  { icon: "lucide:settings", label: "Pengaturan", href: "/pengaturan" },
];

export type ShellUser = { name: string; email: string; username: string };

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function SebarShell({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const current = (href: string) => (pathname === href ? "page" : undefined);
  const rail = [
    RAIL[0],
    {
      icon: "lucide:list-ordered",
      label: "Link-in-bio publik",
      href: `/@${user.username}`,
    },
    ...RAIL.slice(1),
  ];

  // The ported prototype pages use plain <a href="/..."> links. Route those
  // through the client router so moving between pages stays instant.
  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const anchor = (event.target as HTMLElement).closest("a");
    const href = anchor?.getAttribute("href");
    if (!anchor || !href?.startsWith("/") || anchor.target === "_blank") return;
    event.preventDefault();
    router.push(href);
  }

  async function signOut() {
    setSigningOut(true);
    const result = await authClient.signOut().catch(() => null);
    if (!result || result.error) {
      setSigningOut(false);
      return;
    }
    router.replace("/masuk");
    router.refresh();
  }

  return (
    <div
      className="sc-shell"
      data-node-id="shell.root"
      onClickCapture={onClickCapture}
    >
      <div className="sc-frame">
        <header className="sc-top" data-node-id="shell.topbar">
          <Link className="sc-pill sc-brand" href="/beranda">
            <span className="sc-brand__mark" aria-hidden="true">
              S
            </span>
            Sebar Cuan
          </Link>
          <nav className="sc-pill sc-nav" aria-label="Navigasi utama">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current(item.href)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="sc-right">
            <div className="sc-pill">
              <Link
                className="sc-icon-btn"
                href="/katalog"
                aria-label="Cari produk"
              >
                <Icon icon="lucide:search" aria-hidden="true" />
              </Link>
              <Link
                className="sc-icon-btn"
                href="/akun"
                aria-label="Notifikasi"
              >
                <Icon icon="lucide:bell" aria-hidden="true" />
              </Link>
              <Link
                className="sc-icon-btn"
                href="/privasi"
                aria-label="Bantuan dan privasi"
              >
                <Icon icon="lucide:circle-help" aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="sc-icon-btn sc-only-phone"
                onClick={signOut}
                disabled={signingOut}
                aria-label="Keluar dari akun"
              >
                <Icon icon="lucide:log-out" aria-hidden="true" />
              </button>
            </div>
            <Link
              className="sc-pill sc-user"
              href="/pengaturan"
              aria-label={`Pengaturan akun ${user.name}`}
              style={{ color: "var(--sc-ink)", textDecoration: "none" }}
            >
              <span className="sc-avatar" aria-hidden="true">
                {initials(user.name)}
              </span>
              <span className="sc-user__text">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </span>
              <Icon icon="lucide:chevron-right" aria-hidden="true" />
            </Link>
          </div>
        </header>
        <div className="sc-body">
          <nav
            className="sc-rail"
            aria-label="Alat cepat"
            data-node-id="shell.rail"
          >
            <div className="sc-rail__group">
              {rail.map((item) => (
                <Link
                  key={item.href}
                  className="sc-icon-btn"
                  href={item.href}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={current(item.href)}
                >
                  <Icon icon={item.icon} aria-hidden="true" />
                </Link>
              ))}
            </div>
            <div className="sc-rail__group">
              <Link
                className="sc-icon-btn"
                href="/privasi"
                aria-label="Privasi & data"
                title="Privasi & data"
              >
                <Icon icon="lucide:shield-check" aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="sc-icon-btn"
                onClick={signOut}
                disabled={signingOut}
                aria-label={signingOut ? "Sedang keluar…" : "Keluar"}
                title="Keluar"
              >
                <Icon icon="lucide:log-out" aria-hidden="true" />
              </button>
            </div>
          </nav>
          <main id="main-content" className="sc-main" data-node-id="shell.main">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
