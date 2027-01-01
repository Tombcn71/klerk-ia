import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Spanish is the only language and has no prefix in its address (/precios).
// Internally every page lives under /[lang], so every address is rewritten to /es.
// Old links with /es, /en or /nl in front are sent to the address without it.
// The dashboard is for signed-in users only: without a session cookie you go to the login page.
// The admin looking along with a customer may pass without an account of their own.
// This is only a quick check; every page and API route checks the session itself.
const defaultLocale = "es";

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const first = pathname.split("/")[1];

  // /es/precios -> /precios
  if (first === "es" || first === "en" || first === "nl") {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(first.length + 1) || "/";
    return NextResponse.redirect(url);
  }

  if ((pathname === "/dashboard" || pathname.startsWith("/dashboard/")) && !getSessionCookie(request) && !(request.cookies.has("klerk_admin") && request.cookies.has("klerk_meekijken"))) {
    const login = request.nextUrl.clone();
    login.pathname = "/acceder";
    login.search = "";
    login.searchParams.set("redirect_url", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Not for the API, Next's own files, the short demo links (/d/...), the embedded widget (/embed/...) and files with an extension.
  matcher: ["/((?!api/|_next|d/|embed/|.*\\..*).*)"],
};
