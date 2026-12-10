import type { Metadata } from "next";
import KalenderPrototype from "@/features/sebar/pages/kalender";

export const metadata: Metadata = { title: "Kalender" };

export default function Page() {
  return <KalenderPrototype />;
}
