import type { Metadata } from "next";
import PrivasiPrototype from "@/features/sebar/pages/privasi";
import { getSession } from "@/lib/session";
import { deletionStatus } from "@/services/privacy.service";
import { ticketSchema } from "@/validators/misc";

export const metadata: Metadata = { title: "Privasi & penghapusan data" };
export const runtime = "nodejs";

// Public page. A ?status=DEL-… link (from the deletion reply or Meta's
// callback) shows that ticket's state without signing in.
export default async function PrivasiPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [session, { status }] = await Promise.all([getSession(), searchParams]);
  const ticket = ticketSchema.safeParse(status);
  const found = ticket.success ? await deletionStatus(ticket.data) : null;
  return <PrivasiPrototype signedIn={Boolean(session)} status={found} />;
}
