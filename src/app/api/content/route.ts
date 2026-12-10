import { parseQuery, readJson, withApiSession } from "@/lib/api";
import { createContent, listContent } from "@/services/content.service";
import { createContentSchema, listContentSchema } from "@/validators/content";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(listContentSchema, request);
    return Response.json(await listContent(session.user.id, input));
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createContentSchema.parse(await readJson(request));
    const result = await createContent(session.user.id, input);
    return Response.json(
      { data: result.content, meta: { replayed: result.replayed } },
      { status: result.replayed ? 200 : 201 },
    );
  });
}
