import { ApiError, readJson, withApiSession } from "@/lib/api";
import { publishContent } from "@/services/content.service";
import { idSchema } from "@/validators/common";
import { publishContentSchema } from "@/validators/content";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const input = publishContentSchema.parse(await readJson(request));
    const content = await publishContent(session.user.id, id, input);
    if (!content)
      throw new ApiError(404, "NOT_FOUND", "Konten tidak ditemukan.");
    return Response.json({ data: content }, { status: 202 });
  });
}
