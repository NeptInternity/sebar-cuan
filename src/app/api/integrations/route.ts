import { withApiSession } from "@/lib/api";
import { integrationStatus } from "@/services/accounts.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await integrationStatus(session.user.id) }),
  );
}
