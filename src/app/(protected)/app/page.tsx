import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";

// The starter's placeholder page was replaced by the Sebar Cuan dashboard.
export default function AppPage() {
  redirect(siteConfig.homePath);
}
