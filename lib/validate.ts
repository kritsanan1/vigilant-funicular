/**
 * Small coercion helpers for JSON request bodies in route handlers.
 * Each helper throws BadRequestError (mapped to HTTP 400 by lib/api.ts)
 * when the value has the wrong shape, so routes stay declarative.
 */
import { BadRequestError } from "./domain/errors";

type Body = Record<string, unknown>;

export function requiredString(body: Body, key: string): string {
  const value = body[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new BadRequestError(`"${key}" is required`);
  }
  return value.trim();
}

export function optionalString(body: Body, key: string): string | undefined {
  const value = body[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") throw new BadRequestError(`"${key}" must be a string`);
  return value.trim() || undefined;
}

export function requiredNumber(body: Body, key: string): number {
  const value = body[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new BadRequestError(`"${key}" must be a number`);
  }
  return value;
}

export function optionalNumber(body: Body, key: string): number | undefined {
  const value = body[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new BadRequestError(`"${key}" must be a number`);
  }
  return value;
}

export function optionalBoolean(body: Body, key: string): boolean | undefined {
  const value = body[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "boolean") throw new BadRequestError(`"${key}" must be a boolean`);
  return value;
}

export function requiredEnum<T extends string>(
  body: Body,
  key: string,
  values: readonly T[],
): T {
  const value = body[key];
  if (typeof value !== "string" || !values.includes(value as T)) {
    throw new BadRequestError(`"${key}" must be one of: ${values.join(", ")}`);
  }
  return value as T;
}

export function optionalEnum<T extends string>(
  body: Body,
  key: string,
  values: readonly T[],
): T | undefined {
  const value = body[key];
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string" || !values.includes(value as T)) {
    throw new BadRequestError(`"${key}" must be one of: ${values.join(", ")}`);
  }
  return value as T;
}

export function stringArray(body: Body, key: string): string[] {
  const value = body[key];
  if (value === undefined || value === null || value === "") return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new BadRequestError(`"${key}" must be an array of strings`);
  }
  return value as string[];
}

export function optionalRecordArray(body: Body, key: string): Record<string, unknown>[] {
  const value = body[key];
  if (value === undefined || value === null || value === "") return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "object" || item === null || Array.isArray(item))) {
    throw new BadRequestError(`"${key}" must be an array of objects`);
  }
  return value as Record<string, unknown>[];
}
