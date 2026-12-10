import { parseQuery, withApiSession } from "@/lib/api";
import { listAuditLogs } from "@/services/audit.service";
import { auditLogsSchema } from "@/validators/misc";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(auditLogsSchema, request);
    return Response.json(await listAuditLogs(session.user.id, input));
  });
}
