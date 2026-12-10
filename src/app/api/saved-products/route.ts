import { parseQuery, readJson, withApiSession } from "@/lib/api";
import { listSavedProducts, saveProduct } from "@/services/catalog.service";
import { listSavedSchema, saveProductSchema } from "@/validators/catalog";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const input = parseQuery(listSavedSchema, request);
    return Response.json({
      data: await listSavedProducts(session.user.id, input),
    });
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = saveProductSchema.parse(await readJson(request));
    const result = await saveProduct(session.user.id, input);
    return Response.json(
      { data: result.item },
      { status: result.created ? 201 : 200 },
    );
  });
}
