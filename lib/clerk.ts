/**
 * Clerk availability flags.
 *
 * NEXT_PUBLIC_* variables are inlined at build time, so "demo mode" is a
 * build-time decision: build without Clerk keys and the whole app runs on a
 * seeded demo session (lib/session.ts); build with keys for production auth.
 * Make sure keys are present in the environment used for `next build`.
 */
export const CLERK_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

/** True when the app was built with a Clerk publishable key. */
export const CLERK_CLIENT_ENABLED = Boolean(CLERK_PUBLISHABLE_KEY);
