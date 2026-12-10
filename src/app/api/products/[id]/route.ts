import { ApiError, withApiSession } from "@/lib/api";
import { getProduct } from "@/services/catalog.service";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const product = await getProduct(
      session.user.id,
      idSchema.parse((await context.params).id),
    );
    if (!product)
      throw new ApiError(404, "NOT_FOUND", "Produk tidak ditemukan.");
    return Response.json({ data: product });
  });
}
