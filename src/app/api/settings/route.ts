import { readJson, withApiSession } from "@/lib/api";
import { getSettings, updateSettings } from "@/services/profile.service";
import { updateSettingsSchema } from "@/validators/profile";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await getSettings(session.user.id) }),
  );
}

export function PATCH(request: Request) {
  return withApiSession(request, async (session) => {
    const input = updateSettingsSchema.parse(await readJson(request));
    return Response.json({
      data: await updateSettings(session.user.id, input),
    });
  });
}
