import Link from "next/link";
import type { ReactNode } from "react";
import { LanguagePicker } from "./language-picker";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
      <Link href="/" className="mr-auto text-xl font-bold tracking-tight" translate="no">
        Cut<span className="ml-0.5 bg-marker px-1">Check</span>
      </Link>
      {children}
      <LanguagePicker />
    </header>
  );
}
