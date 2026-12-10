import { parseQuery, throttle, withApiSession } from "@/lib/api";
import { searchCatalog } from "@/services/catalog.service";
import { catalogSearchSchema } from "@/validators/catalog";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`catalog:${session.user.id}`, 30, 60_000);
    const input = parseQuery(catalogSearchSchema, request);
    return Response.json(await searchCatalog(session.user.id, input));
  });
}
