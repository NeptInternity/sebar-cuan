import { ApiError, readJson, withApiSession } from "@/lib/api";
import { approveTask } from "@/services/engagement.service";
import { idSchema } from "@/validators/common";
import { approveTaskSchema } from "@/validators/engagement";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const input = approveTaskSchema.parse(await readJson(request));
    const task = await approveTask(session.user.id, id, input.reply);
    if (!task) throw new ApiError(404, "NOT_FOUND", "Tugas tidak ditemukan.");
    return Response.json({ data: task }, { status: 202 });
  });
}
