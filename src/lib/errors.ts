export class ApplicationError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export class BadRequestError extends ApplicationError {
  constructor(message: string, details?: unknown) {
    super(400, message, details);
  }
}

export class UnauthorizedError extends ApplicationError {
  constructor(message = "Authentication required") {
    super(401, message);
  }
}

export class ForbiddenError extends ApplicationError {
  constructor(message = "Forbidden") {
    super(403, message);
  }
}

export class NotFoundError extends ApplicationError {
  constructor(message: string) {
    super(404, message);
  }
}

export class ConflictError extends ApplicationError {
  constructor(message: string) {
    super(409, message);
  }
}

export class ValidationError extends ApplicationError {
  constructor(message: string, details?: unknown) {
    super(422, message, details);
  }
}
