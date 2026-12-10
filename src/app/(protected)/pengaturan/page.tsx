import type { Metadata } from "next";
import PengaturanPrototype from "@/features/sebar/pages/pengaturan";
import { publicBaseUrl } from "@/lib/config";
import { requireSession } from "@/lib/session";
import { CATALOG_CATEGORIES } from "@/services/catalog.service";
import { getOrCreateProfile, getSettings } from "@/services/profile.service";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function Page() {
  const { user } = await requireSession();
  const [profile, settings] = await Promise.all([
    getOrCreateProfile(user),
    getSettings(user.id),
  ]);
  return (
    <PengaturanPrototype
      profile={profile}
      settings={settings}
      categories={CATALOG_CATEGORIES}
      host={publicBaseUrl().replace(/^https?:\/\//, "")}
    />
  );
}
