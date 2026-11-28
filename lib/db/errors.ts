export class DomainError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(message: string, code: string, statusCode: number) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class MissingDatabaseUrlError extends DomainError {
  constructor() {
    super("DATABASE_URL is not configured.", "MISSING_DATABASE_URL", 500);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = "You must be signed in as a batchmate to do that.") {
    super(message, "UNAUTHORIZED", 401);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "You do not have permission to perform this action.") {
    super(message, "FORBIDDEN", 403);
  }
}

export class AllowlistDeniedError extends DomainError {
  constructor(message = "This email is not on the 2025 CSE batch allowlist.") {
    super(message, "ALLOWLIST_DENIED", 403);
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, "VALIDATION_ERROR", 400);
  }
}

export class RateLimitError extends DomainError {
  constructor(message = "Daily limit reached. Please try again tomorrow.") {
    super(message, "RATE_LIMIT", 429);
  }
}

export class NotFoundError extends DomainError {
  constructor(message = "Requested record was not found.") {
    super(message, "NOT_FOUND", 404);
  }
}
