import { ApiError, readJson, withApiSession } from "@/lib/api";
import {
  removeSavedProduct,
  updateSavedProduct,
} from "@/services/catalog.service";
import { updateSavedProductSchema } from "@/validators/catalog";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function PATCH(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const input = updateSavedProductSchema.parse(await readJson(request));
    const item = await updateSavedProduct(session.user.id, id, input);
    if (!item)
      throw new ApiError(404, "NOT_FOUND", "Produk tersimpan tidak ditemukan.");
    return Response.json({ data: item });
  });
}

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    if (!(await removeSavedProduct(session.user.id, id)))
      throw new ApiError(404, "NOT_FOUND", "Produk tersimpan tidak ditemukan.");
    return new Response(null, { status: 204 });
  });
}
