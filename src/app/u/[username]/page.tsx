import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BioPrototype from "@/features/sebar/pages/bio";
import { publicBaseUrl } from "@/lib/config";
import { getPublicBio } from "@/services/profile.service";

// Public link-in-bio page, served at /@username through a rewrite in next.config.ts.
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Link-in-bio" };

export default async function BioPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const bio = await getPublicBio((await params).username);
  if (!bio) notFound();
  return (
    <BioPrototype
      bio={bio}
      host={publicBaseUrl().replace(/^https?:\/\//, "")}
    />
  );
}
