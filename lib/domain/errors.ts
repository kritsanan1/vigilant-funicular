/**
 * Domain-level errors thrown by the repository layer.
 * lib/api.ts maps these onto HTTP responses so route handlers stay declarative.
 */
export class DomainError extends Error {}

export class NotFoundError extends DomainError {}

export class ConflictError extends DomainError {}

export class BadRequestError extends DomainError {}

export class UnauthorizedError extends DomainError {}
