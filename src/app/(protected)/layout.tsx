import { SebarShell } from "@/features/sebar/shell";
import { requireSession } from "@/lib/session";
import { getOrCreateProfile } from "@/services/profile.service";

export const runtime = "nodejs";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireSession();
  const profile = await getOrCreateProfile(user);
  return (
    <SebarShell
      user={{ name: user.name, email: user.email, username: profile.username }}
    >
      {children}
    </SebarShell>
  );
}
