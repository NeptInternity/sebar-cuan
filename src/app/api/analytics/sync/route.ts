import { throttle, withApiSession } from "@/lib/api";
import { requestSync } from "@/services/analytics.service";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`sync:${session.user.id}`, 3, 60_000);
    return Response.json(
      { data: await requestSync(session.user.id) },
      { status: 202 },
    );
  });
}
