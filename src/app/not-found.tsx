import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main-content" className="mx-auto max-w-lg px-6 py-24">
      <p className="mb-3 font-mono text-sm text-primary">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Halaman tidak ditemukan
      </h1>
      <p className="my-4 text-muted-foreground">
        Alamat ini tidak ada atau sudah dipindahkan.
      </p>
      <Button asChild>
        <Link href="/">Kembali ke awal</Link>
      </Button>
    </main>
  );
}
