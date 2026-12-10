import { parseQuery, withApiSession } from "@/lib/api";
import { getAnalytics } from "@/services/analytics.service";
import { analyticsSchema } from "@/validators/misc";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(analyticsSchema, request);
    return Response.json({ data: await getAnalytics(session.user.id, input) });
  });
}
