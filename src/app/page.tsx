import { redirect } from "next/navigation";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/session";

export default async function Home() {
  redirect((await getSession()) ? siteConfig.homePath : "/masuk");
}
