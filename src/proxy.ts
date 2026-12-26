import { type NextRequest, NextResponse } from "next/server";
import { isLocale, LOCALE_COOKIE } from "./i18n/locales";

/** A link such as /?lang=ta opens the page in that language and remembers it. */
function withLanguage(request: NextRequest): NextResponse | null {
  const wanted = request.nextUrl.searchParams.get("lang");
  if (wanted === null) return null;
  const url = request.nextUrl.clone();
  url.searchParams.delete("lang");
  const response = NextResponse.redirect(url);
  if (isLocale(wanted)) {
    response.cookies.set(LOCALE_COOKIE, wanted, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  return response;
}

/** Sets a per-request nonce so that only scripts we ship can run. */
export function proxy(request: NextRequest) {
  const redirect = withLanguage(request);
  if (redirect) return redirect;

  const nonce = btoa(crypto.randomUUID());
  const isDev = process.env.NODE_ENV === "development";

  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    // Highlight boxes are positioned with style attributes.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|samples|speech/|demo|pdfjs|icon.svg).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
