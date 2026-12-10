import { ApiError, withApiSession } from "@/lib/api";
import { getMedia } from "@/services/media.service";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const media = await getMedia(
      session.user.id,
      idSchema.parse((await context.params).id),
    );
    if (!media) throw new ApiError(404, "NOT_FOUND", "Video tidak ditemukan.");
    return Response.json({ data: media });
  });
}
