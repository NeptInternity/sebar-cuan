import { withApiSession } from "@/lib/api";
import { engagementStats } from "@/services/engagement.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await engagementStats(session.user.id) }),
  );
}
