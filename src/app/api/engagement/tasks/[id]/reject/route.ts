import { ApiError, withApiSession } from "@/lib/api";
import { rejectTask } from "@/services/engagement.service";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const task = await rejectTask(
      session.user.id,
      idSchema.parse((await context.params).id),
    );
    if (!task) throw new ApiError(404, "NOT_FOUND", "Tugas tidak ditemukan.");
    return Response.json({ data: task });
  });
}
