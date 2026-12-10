import { readJson, withApiSession } from "@/lib/api";
import { bioUrl } from "@/lib/config";
import { getOrCreateProfile, updateProfile } from "@/services/profile.service";
import { updateProfileSchema } from "@/validators/profile";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const profile = await getOrCreateProfile(session.user);
    return Response.json({
      data: {
        ...profile,
        bioUrl: bioUrl(profile.username),
        email: session.user.email,
      },
    });
  });
}

export function PATCH(request: Request) {
  return withApiSession(request, async (session) => {
    const input = updateProfileSchema.parse(await readJson(request));
    await getOrCreateProfile(session.user);
    return Response.json({ data: await updateProfile(session.user.id, input) });
  });
}
