import { readJson, withApiSession } from "@/lib/api";
import { markNotificationsRead } from "@/services/audit.service";
import { markReadSchema } from "@/validators/misc";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = markReadSchema.parse(await readJson(request));
    return Response.json({
      data: {
        updated: await markNotificationsRead(session.user.id, input.ids),
      },
    });
  });
}
