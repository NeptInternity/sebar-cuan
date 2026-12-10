import { readJson, throttle, withApiSession } from "@/lib/api";
import {
  deleteShopeeCredentials,
  getShopeeStatus,
  saveShopeeCredentials,
} from "@/services/accounts.service";
import { shopeeCredentialsSchema } from "@/validators/accounts";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await getShopeeStatus(session.user.id) }),
  );
}

export function PUT(request: Request) {
  return withApiSession(request, async (session) => {
    throttle(`shopee-credentials:${session.user.id}`, 10, 60_000);
    const input = shopeeCredentialsSchema.parse(await readJson(request));
    return Response.json({
      data: await saveShopeeCredentials(session.user.id, input),
    });
  });
}

export function DELETE(request: Request) {
  return withApiSession(request, async (session) => {
    await deleteShopeeCredentials(session.user.id);
    return new Response(null, { status: 204 });
  });
}
