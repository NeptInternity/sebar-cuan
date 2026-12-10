import { parseQuery, withApiSession } from "@/lib/api";
import { listTasks } from "@/services/engagement.service";
import { listTasksSchema } from "@/validators/engagement";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(listTasksSchema, request);
    return Response.json(await listTasks(session.user.id, input));
  });
}
