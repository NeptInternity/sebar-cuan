import { withApiSession } from "@/lib/api";
import { listSocialAccounts } from "@/services/accounts.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await listSocialAccounts(session.user.id) }),
  );
}
