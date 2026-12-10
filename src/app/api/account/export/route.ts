import { throttle, withApiSession } from "@/lib/api";
import { recordAudit } from "@/services/audit.service";
import { exportAccountData } from "@/services/privacy.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`export:${session.user.id}`, 5, 3_600_000);
    const data = await exportAccountData(session.user.id);
    await recordAudit(session.user.id, "privacy.exported", "account", null);
    const day = new Date().toISOString().slice(0, 10);
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="sebar-cuan-data-${day}.json"`,
      },
    });
  });
}
