import type { Metadata } from "next";
import KatalogPrototype from "@/features/sebar/pages/katalog";

export const metadata: Metadata = { title: "Katalog" };

export default function Page() {
  return <KatalogPrototype />;
}
