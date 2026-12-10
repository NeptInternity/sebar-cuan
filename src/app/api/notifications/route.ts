import { parseQuery, withApiSession } from "@/lib/api";
import { listNotifications } from "@/services/audit.service";
import { notificationsSchema } from "@/validators/misc";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(notificationsSchema, request);
    return Response.json(
      await listNotifications(session.user.id, {
        limit: input.limit,
        unreadOnly: input.unread === "1",
      }),
    );
  });
}
