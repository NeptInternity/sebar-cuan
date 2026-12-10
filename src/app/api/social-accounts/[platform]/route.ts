import { withApiSession } from "@/lib/api";
import { disconnectAccount } from "@/services/accounts.service";
import { platformParamSchema } from "@/validators/accounts";

export const runtime = "nodejs";
type Context = { params: Promise<{ platform: string }> };

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const platform = platformParamSchema.parse((await context.params).platform);
    await disconnectAccount(session.user.id, platform);
    return new Response(null, { status: 204 });
  });
}
