import { type NextRequest, NextResponse } from "next/server";

const protectedPages = ["/onboarding"];
const protectedApiRoutes = ["/api/businesses"];

function matchesRoute(pathname: string, routes: string[]) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtectedPage = matchesRoute(pathname, protectedPages);
  const isProtectedApiRoute = matchesRoute(pathname, protectedApiRoutes);

  if (!isProtectedPage && !isProtectedApiRoute) {
    return NextResponse.next();
  }

  if (request.cookies.get("session")?.value) {
    return NextResponse.next();
  }

  if (isProtectedApiRoute) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: [
    "/onboarding",
    "/onboarding/:path*",
    "/api/businesses",
    "/api/businesses/:path*",
  ],
};
