import { throttle, withApiSession } from "@/lib/api";
import { startConnect } from "@/services/accounts.service";
import { getOrCreateProfile } from "@/services/profile.service";
import { platformParamSchema } from "@/validators/accounts";

export const runtime = "nodejs";
type Context = { params: Promise<{ platform: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    throttle(`connect:${session.user.id}`, 10, 60_000);
    const platform = platformParamSchema.parse((await context.params).platform);
    const profile = await getOrCreateProfile(session.user);
    return Response.json({
      data: await startConnect(session.user.id, platform, profile.username),
    });
  });
}
