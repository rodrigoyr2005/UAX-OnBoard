/** Error whose message is safe to show to the user (business rule violations). */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string) {
    super(`${entity} not found`);
    this.name = "NotFoundError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "You do not have permission to perform this action") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Returns a user-friendly message for any thrown value without leaking internals. */
export function toUserMessage(error: unknown): string {
  if (error instanceof DomainError || error instanceof ForbiddenError) return error.message;
  return "Something went wrong. Please try again.";
}
