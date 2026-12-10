import { parseQuery, withApiSession } from "@/lib/api";
import { calendar } from "@/services/content.service";
import { calendarSchema } from "@/validators/content";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(calendarSchema, request);
    return Response.json({ data: await calendar(session.user.id, input) });
  });
}
