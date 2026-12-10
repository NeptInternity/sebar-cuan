import { readJson, throttle, withApiSession } from "@/lib/api";
import { generateCaptions } from "@/services/captions.service";
import { generateCaptionsSchema } from "@/validators/captions";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`captions:${session.user.id}`, 20, 60_000);
    const input = generateCaptionsSchema.parse(await readJson(request));
    return Response.json({
      data: await generateCaptions(session.user.id, input),
    });
  });
}
