import { withApiSession } from "@/lib/api";
import { getDashboard } from "@/services/analytics.service";
import { getOrCreateProfile } from "@/services/profile.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    await getOrCreateProfile(session.user);
    return Response.json({ data: await getDashboard(session.user.id) });
  });
}
