import { deletionStatus } from "@/services/privacy.service";
import { ticketSchema } from "@/validators/misc";

export const runtime = "nodejs";

// Public: Meta and users check a deletion ticket without signing in.
export async function GET(request: Request) {
  const ticket = ticketSchema.safeParse(
    new URL(request.url).searchParams.get("ticket"),
  );
  const status = ticket.success ? await deletionStatus(ticket.data) : null;
  if (!status)
    return Response.json(
      { error: { code: "NOT_FOUND", message: "Tiket tidak ditemukan." } },
      { status: 404 },
    );
  return Response.json(
    { data: status },
    { headers: { "Cache-Control": "no-store" } },
  );
}
