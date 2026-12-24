import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">This page does not exist</h1>
        <Link href="/" className="mt-6 inline-block font-semibold underline underline-offset-4">
          Go to the start page
        </Link>
      </div>
    </main>
  );
}
