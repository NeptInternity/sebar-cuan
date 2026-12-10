import { throttle, withApiSession } from "@/lib/api";
import { refreshAccount } from "@/services/accounts.service";
import { platformParamSchema } from "@/validators/accounts";

export const runtime = "nodejs";
type Context = { params: Promise<{ platform: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    throttle(`refresh:${session.user.id}`, 10, 60_000);
    const platform = platformParamSchema.parse((await context.params).platform);
    return Response.json({
      data: await refreshAccount(session.user.id, platform),
    });
  });
}
