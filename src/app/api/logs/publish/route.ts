import { parseQuery, withApiSession } from "@/lib/api";
import { listPublishLogs } from "@/services/content.service";
import { publishLogsSchema } from "@/validators/content";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(publishLogsSchema, request);
    return Response.json(await listPublishLogs(session.user.id, input));
  });
}
