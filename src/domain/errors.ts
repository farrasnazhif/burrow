/** Errors carry the HTTP status the real API would return, so the UI handles both the same way. */
export class DomainError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, readonly field?: string) {
    super(message, 400);
  }
}
export class UnauthorizedError extends DomainError {
  constructor(message = "Please log in again.") {
    super(message, 401);
  }
}
export class ForbiddenError extends DomainError {
  constructor(message = "Only the owner can tend this habit.") {
    super(message, 403);
  }
}
export class NotFoundError extends DomainError {
  constructor(message = "Wumbo dug everywhere but couldn't find that.") {
    super(message, 404);
  }
}
export class ConflictError extends DomainError {
  constructor(message: string, readonly field?: string) {
    super(message, 409);
  }
}
export class PayloadTooLargeError extends DomainError {
  constructor(message: string) {
    super(message, 413);
  }
}
