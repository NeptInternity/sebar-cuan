import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MasukPrototype from "@/features/sebar/pages/masuk";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Masuk" };

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (await getSession()) redirect(siteConfig.homePath);
  const { mode } = await searchParams;
  return (
    <MasukPrototype initialMode={mode === "daftar" ? "daftar" : "masuk"} />
  );
}
