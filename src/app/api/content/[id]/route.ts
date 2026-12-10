import { ApiError, readJson, withApiSession } from "@/lib/api";
import {
  deleteContent,
  getContent,
  updateContent,
} from "@/services/content.service";
import { idSchema } from "@/validators/common";
import { updateContentSchema } from "@/validators/content";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

const missing = () => new ApiError(404, "NOT_FOUND", "Konten tidak ditemukan.");

export function GET(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const content = await getContent(
      session.user.id,
      idSchema.parse((await context.params).id),
    );
    if (!content) throw missing();
    return Response.json({ data: content });
  });
}

export function PATCH(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const input = updateContentSchema.parse(await readJson(request));
    const content = await updateContent(session.user.id, id, input);
    if (!content) throw missing();
    return Response.json({ data: content });
  });
}

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    if (!(await deleteContent(session.user.id, id))) throw missing();
    return new Response(null, { status: 204 });
  });
}
