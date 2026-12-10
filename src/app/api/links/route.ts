import { parseQuery, readJson, throttle, withApiSession } from "@/lib/api";
import { createLink, listLinks } from "@/services/links.service";
import { createLinkSchema, listLinksSchema } from "@/validators/links";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(listLinksSchema, request);
    return Response.json(await listLinks(session.user.id, input));
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`links:${session.user.id}`, 30, 60_000);
    const input = createLinkSchema.parse(await readJson(request));
    return Response.json(
      { data: await createLink(session.user.id, input) },
      { status: 201 },
    );
  });
}
