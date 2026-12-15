import { type NextRequest, NextResponse } from "next/server";

const protectedPages = ["/dashboard", "/onboarding", "/businesses"];
const protectedApiRoutes = ["/api/businesses"];

function matchesRoute(pathname: string, routes: string[]) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get("session")?.value);

  if (matchesRoute(pathname, protectedApiRoutes)) {
    return hasSession
      ? NextResponse.next()
      : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isProtectedPage = matchesRoute(pathname, protectedPages);

  if (hasSession) {
    return isProtectedPage
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (isProtectedPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next|_vercel|favicon.ico|.*\\..*).*)",
    "/api/businesses",
    "/api/businesses/:path*",
  ],
};
