import { clerkMiddleware } from "@clerk/nextjs/server";
import { CLERK_CLIENT_ENABLED } from "./lib/clerk";

/**
 * Next.js 16 proxy (formerly middleware).
 *
 * In demo mode (no Clerk keys) there is no auth work to do, so we export a
 * pass-through to keep the whole app browsable without credentials.
 */
const passthrough = () => {};

export default CLERK_CLIENT_ENABLED ? clerkMiddleware() : passthrough;

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
