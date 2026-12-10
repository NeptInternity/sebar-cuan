import type { Metadata } from "next";
import BerandaPrototype from "@/features/sebar/pages/beranda";
import { requireSession } from "@/lib/session";
import { getDashboard } from "@/services/analytics.service";
import { engagementStats } from "@/services/engagement.service";
import { getOrCreateProfile } from "@/services/profile.service";

export const metadata: Metadata = { title: "Beranda" };

export default async function Page() {
  const { user } = await requireSession();
  const profile = await getOrCreateProfile(user);
  const [dashboard, engagement] = await Promise.all([
    getDashboard(user.id),
    engagementStats(user.id),
  ]);
  return (
    <BerandaPrototype
      userName={user.name}
      username={profile.username}
      dashboard={dashboard}
      replies={engagement.limits.commentReply}
    />
  );
}
