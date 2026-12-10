import { withApiSession } from "@/lib/api";
import { completeUpload } from "@/services/media.service";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    return Response.json(
      { data: await completeUpload(session.user.id, id) },
      { status: 202 },
    );
  });
}
