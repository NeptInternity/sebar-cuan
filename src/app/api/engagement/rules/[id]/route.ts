import { ApiError, readJson, withApiSession } from "@/lib/api";
import { deleteRule, updateRule } from "@/services/engagement.service";
import { idSchema } from "@/validators/common";
import { updateRuleSchema } from "@/validators/engagement";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function PATCH(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const input = updateRuleSchema.parse(await readJson(request));
    const rule = await updateRule(session.user.id, id, input);
    if (!rule) throw new ApiError(404, "NOT_FOUND", "Aturan tidak ditemukan.");
    return Response.json({ data: rule });
  });
}

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    if (!(await deleteRule(session.user.id, id)))
      throw new ApiError(404, "NOT_FOUND", "Aturan tidak ditemukan.");
    return new Response(null, { status: 204 });
  });
}
