import { readJson, throttle, withApiSession } from "@/lib/api";
import { searchOutbound } from "@/services/engagement.service";
import { outboundSearchSchema } from "@/validators/engagement";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`outbound:${session.user.id}`, 10, 60_000);
    const input = outboundSearchSchema.parse(await readJson(request));
    return Response.json({
      data: await searchOutbound(session.user.id, input.keyword),
    });
  });
}
