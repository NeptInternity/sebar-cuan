import { ApiError, readJson, withApiSession } from "@/lib/api";
import { getLink, updateLink } from "@/services/links.service";
import { idSchema } from "@/validators/common";
import { updateLinkSchema } from "@/validators/links";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const link = await getLink(
      session.user.id,
      idSchema.parse((await context.params).id),
    );
    if (!link) throw new ApiError(404, "NOT_FOUND", "Link tidak ditemukan.");
    return Response.json({ data: link });
  });
}

export function PATCH(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const input = updateLinkSchema.parse(await readJson(request));
    const link = await updateLink(session.user.id, id, input);
    if (!link) throw new ApiError(404, "NOT_FOUND", "Link tidak ditemukan.");
    return Response.json({ data: link });
  });
}
