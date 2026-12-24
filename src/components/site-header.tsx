import Link from "next/link";
import type { ReactNode } from "react";

/** The wordmark is a struck-out line on a marker stroke: a cut, checked. */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
      <Link href="/" className="text-xl font-bold tracking-tight">
        Cut<span className="ml-0.5 bg-marker px-1">Check</span>
      </Link>
      {children}
    </header>
  );
}
