import { withApiSession } from "@/lib/api";
import { quotas } from "@/services/content.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await quotas(session.user.id) }),
  );
}
