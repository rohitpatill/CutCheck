"use client";

import { SiteHeader } from "@/components/site-header";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">This page stopped working</h1>
        <p className="mt-3 text-ink-soft">Your documents are not stored, so nothing was saved.</p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 h-12 rounded-md bg-ink px-6 font-semibold text-sheet"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
