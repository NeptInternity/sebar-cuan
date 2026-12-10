import { ApiError, withApiSession } from "@/lib/api";
import { retryTarget } from "@/services/content.service";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const content = await retryTarget(
      session.user.id,
      idSchema.parse((await context.params).id),
    );
    if (!content)
      throw new ApiError(404, "NOT_FOUND", "Jadwal tidak ditemukan.");
    return Response.json({ data: content }, { status: 202 });
  });
}
