import type { Metadata } from "next";
import AkunPrototype from "@/features/sebar/pages/akun";
import { integrationsMode } from "@/lib/config";
import { requireSession } from "@/lib/session";
import {
  getShopeeStatus,
  listSocialAccounts,
} from "@/services/accounts.service";
import { listNotifications } from "@/services/audit.service";

export const metadata: Metadata = { title: "Akun terhubung" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { user } = await requireSession();
  const [accounts, shopee, notifications, query] = await Promise.all([
    listSocialAccounts(user.id),
    getShopeeStatus(user.id),
    listNotifications(user.id, { limit: 5, unreadOnly: false }),
    searchParams,
  ]);
  // Set by the OAuth callback route after Meta sends the browser back.
  const flash = query.connected
    ? `Akun ${query.connected} terhubung · token disimpan terenkripsi`
    : query.error
      ? `Gagal menghubungkan akun (${query.error}). Coba lagi.`
      : "";
  return (
    <AkunPrototype
      accounts={accounts}
      shopee={shopee}
      notifications={notifications.data}
      mode={integrationsMode()}
      flash={flash}
    />
  );
}
