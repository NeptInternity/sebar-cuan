import { readJson, throttle, withApiSession } from "@/lib/api";
import { createUpload } from "@/services/media.service";
import { createUploadSchema } from "@/validators/media";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`upload:${session.user.id}`, 20, 60_000);
    const input = createUploadSchema.parse(await readJson(request));
    return Response.json(
      { data: await createUpload(session.user.id, input) },
      { status: 201 },
    );
  });
}
