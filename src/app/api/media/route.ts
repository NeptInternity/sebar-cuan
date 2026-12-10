import { parseQuery, withApiSession } from "@/lib/api";
import { listMedia } from "@/services/media.service";
import { listMediaSchema } from "@/validators/media";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(listMediaSchema, request);
    return Response.json({ data: await listMedia(session.user.id, input) });
  });
}
