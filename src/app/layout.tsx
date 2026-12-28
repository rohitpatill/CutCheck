import type { Metadata, Viewport } from "next";
import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Gujarati,
  Anek_Gurmukhi,
  Anek_Kannada,
  Anek_Latin,
  Anek_Malayalam,
  Anek_Odia,
  Anek_Tamil,
  Anek_Telugu,
} from "next/font/google";
import { connection } from "next/server";
import { getLanguage } from "@/i18n/load";
import { LanguageProvider } from "@/i18n/provider";
import "./globals.css";

// One type family across Indian scripts, so every language looks native. The
// browser downloads a script's font only when the page shows that script.
const latin = Anek_Latin({ subsets: ["latin", "latin-ext"], variable: "--font-anek-latin" });
const devanagari = Anek_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-anek-devanagari",
  preload: false,
});
const bangla = Anek_Bangla({
  subsets: ["bengali"],
  variable: "--font-anek-bangla",
  preload: false,
});
const gujarati = Anek_Gujarati({
  subsets: ["gujarati"],
  variable: "--font-anek-gujarati",
  preload: false,
});
const gurmukhi = Anek_Gurmukhi({
  subsets: ["gurmukhi"],
  variable: "--font-anek-gurmukhi",
  preload: false,
});
const kannada = Anek_Kannada({
  subsets: ["kannada"],
  variable: "--font-anek-kannada",
  preload: false,
});
const malayalam = Anek_Malayalam({
  subsets: ["malayalam"],
  variable: "--font-anek-malayalam",
  preload: false,
});
const odia = Anek_Odia({ subsets: ["oriya"], variable: "--font-anek-odia", preload: false });
const tamil = Anek_Tamil({ subsets: ["tamil"], variable: "--font-anek-tamil", preload: false });
const telugu = Anek_Telugu({
  subsets: ["telugu"],
  variable: "--font-anek-telugu",
  preload: false,
});

const fonts = [
  latin,
  devanagari,
  bangla,
  gujarati,
  gurmukhi,
  kannada,
  malayalam,
  odia,
  tamil,
  telugu,
]
  .map((font) => font.variable)
  .join(" ");

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLanguage();
  return {
    title: { default: t("site.title"), template: "%s | CutCheck" },
    description: t("site.description"),
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#eef0ec" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The content security policy uses a per-request nonce, which needs dynamic rendering.
  await connection();
  const { locale, messages } = await getLanguage();
  return (
    <html lang={`${locale}-IN`} className={fonts} data-scroll-behavior="smooth">
      <body>
        <LanguageProvider locale={locale} messages={messages}>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
