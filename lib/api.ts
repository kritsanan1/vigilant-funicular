/**
 * Shared helpers for route handlers: JSON envelopes, domain-error → HTTP
 * mapping, and per-actor rate limiting (lib/rate-limit.ts).
 */
import { NextResponse } from "next/server";
import { BadRequestError, ConflictError, DomainError, NotFoundError } from "./domain/errors";
import { checkRateLimit, type RateLimitKind } from "./rate-limit";
import type { Session } from "./session";

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data }, init);
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ ok: false, error: { message, status } }, { status });
}

/** Map a thrown domain error onto the right HTTP response. */
export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof NotFoundError) return jsonError(error.message, 404);
  if (error instanceof ConflictError) return jsonError(error.message, 409);
  if (error instanceof BadRequestError) return jsonError(error.message, 400);
  if (error instanceof DomainError) return jsonError(error.message, 422);
  console.error("[api] unhandled error", error);
  return jsonError("Internal server error", 500);
}

/** Wrap a handler with rate limiting + error mapping. */
export function withApi(
  kind: RateLimitKind,
  handler: () => Promise<NextResponse>,
  session: Pick<Session, "actor">,
): Promise<NextResponse> {
  const limit = checkRateLimit(`${kind}:${session.actor.id}`, kind);
  if (!limit.ok) {
    return Promise.resolve(
      NextResponse.json(
        { ok: false, error: { message: "Rate limit exceeded", status: 429 } },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
      ),
    );
  }
  return handler().catch(toErrorResponse);
}

/** Safely parse a JSON request body, returning null on malformed input. */
export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Expect an object body; throws BadRequestError otherwise. */
export function expectObject(body: unknown): Record<string, unknown> {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new BadRequestError("Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
}
