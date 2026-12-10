import { ApiError, readJson, withApiSession } from "@/lib/api";
import { rescheduleTarget } from "@/services/content.service";
import { idSchema } from "@/validators/common";
import { rescheduleTargetSchema } from "@/validators/content";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function PATCH(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const input = rescheduleTargetSchema.parse(await readJson(request));
    const content = await rescheduleTarget(
      session.user.id,
      id,
      input.scheduledAt,
    );
    if (!content)
      throw new ApiError(404, "NOT_FOUND", "Jadwal tidak ditemukan.");
    return Response.json({ data: content });
  });
}
