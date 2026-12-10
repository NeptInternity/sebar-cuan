import { readJson, throttle, withApiSession } from "@/lib/api";
import { createRender } from "@/services/media.service";
import { createRenderSchema } from "@/validators/media";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`render:${session.user.id}`, 10, 60_000);
    const input = createRenderSchema.parse(await readJson(request));
    return Response.json(
      { data: await createRender(session.user.id, input) },
      { status: 202 },
    );
  });
}
