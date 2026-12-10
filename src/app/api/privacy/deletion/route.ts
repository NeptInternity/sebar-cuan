import { readJson, withApiSession } from "@/lib/api";
import { requestDeletion } from "@/services/privacy.service";
import { deletionSchema } from "@/validators/misc";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = deletionSchema.parse(await readJson(request));
    const result = await requestDeletion(session.user.id, input.scope);
    const response = Response.json({ data: result });
    // The account and its sessions are gone; drop the browser cookie as well.
    if (input.scope === "all")
      for (const name of [
        "better-auth.session_token",
        "__Secure-better-auth.session_token",
      ])
        response.headers.append(
          "Set-Cookie",
          `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`,
        );
    return response;
  });
}
