import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

// One type family across Indian scripts, so every language looks native.
const latin = Anek_Latin({ subsets: ["latin", "latin-ext"], variable: "--font-anek-latin" });
const devanagari = Anek_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-anek-devanagari",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "CutCheck: check every deduction from your health claim",
    template: "%s | CutCheck",
  },
  description:
    "Your insurer paid less than you claimed. CutCheck compares every deduction with your own policy and shows the proof on the page.",
};

export const viewport: Viewport = { themeColor: "#eef0ec" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The content security policy uses a per-request nonce, which needs dynamic rendering.
  await connection();
  return (
    <html lang="en-IN" className={`${latin.variable} ${devanagari.variable}`}>
      <body>{children}</body>
    </html>
  );
}
