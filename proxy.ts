import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Optimistic auth check: only looks for the session cookie, never hits the
 * database (Proxy runs on every request, including prefetches).
 * The real check happens in lib/auth/session.ts when the page renders.
 */
export function proxy(request: NextRequest) {
    if (!getSessionCookie(request)) {
        return NextResponse.redirect(new URL("/sign-in", request.url));
    }
    return NextResponse.next();
}

export const config = {
    // Everything except auth pages, Better Auth's API, the Inngest endpoint
    // (authenticated by its signing key instead), Next internals and static files.
    matcher: [
        "/((?!sign-in|sign-up|api/auth|api/inngest|_next/static|_next/image|favicon.ico|assets/|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
    ],
};
