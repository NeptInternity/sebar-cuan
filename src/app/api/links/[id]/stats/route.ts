import { ApiError, parseQuery, withApiSession } from "@/lib/api";
import { linkStats } from "@/services/links.service";
import { idSchema } from "@/validators/common";
import { linkStatsSchema } from "@/validators/links";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const { days } = parseQuery(linkStatsSchema, request);
    const stats = await linkStats(session.user.id, id, days);
    if (!stats) throw new ApiError(404, "NOT_FOUND", "Link tidak ditemukan.");
    return Response.json({ data: stats });
  });
}
