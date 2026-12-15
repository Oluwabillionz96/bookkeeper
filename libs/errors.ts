export type AppErrorOptions = {
  code?: string;
  status?: number;
  cause?: unknown;
  isOperational?: boolean;
};

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly isOperational: boolean;

  constructor(message: string, options: AppErrorOptions = {}) {
    super(
      message,
      options.cause === undefined ? undefined : { cause: options.cause },
    );
    this.name = new.target.name;
    this.code = options.code ?? "APP_ERROR";
    this.status = options.status ?? 500;
    this.isOperational = options.isOperational ?? true;
    Error.captureStackTrace?.(this, new.target);
  }
}

export class AuthError extends AppError {
  constructor(message = "Authentication required", options: AppErrorOptions = {}) {
    super(message, { code: "AUTH_REQUIRED", status: 401, ...options });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have access to this resource", options: AppErrorOptions = {}) {
    super(message, { code: "FORBIDDEN", status: 403, ...options });
  }
}

export class ValidationError extends AppError {
  readonly fieldErrors: Record<string, string[] | undefined>;

  constructor(
    message = "Invalid request",
    fieldErrors: Record<string, string[] | undefined> = {},
    options: AppErrorOptions = {},
  ) {
    super(message, { code: "VALIDATION_ERROR", status: 400, ...options });
    this.fieldErrors = fieldErrors;
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found", options: AppErrorOptions = {}) {
    super(message, { code: "NOT_FOUND", status: 404, ...options });
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists", options: AppErrorOptions = {}) {
    super(message, { code: "CONFLICT", status: 409, ...options });
  }
}

export type DBErrorOptions = AppErrorOptions & {
  operation?: string;
  constraint?: string;
};

export class DBError extends AppError {
  readonly operation?: string;
  readonly constraint?: string;

  constructor(message = "A database error occurred", options: DBErrorOptions = {}) {
    super(message, { code: "DB_ERROR", status: 500, ...options });
    this.operation = options.operation;
    this.constraint = options.constraint;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

const UNIQUE_CONSTRAINT_CODES = new Set([
  "SQLITE_CONSTRAINT_UNIQUE",
  "SQLITE_CONSTRAINT_PRIMARYKEY",
]);

export function isUniqueConstraintError(error: unknown): boolean {
  let current: unknown = error;

  while (current instanceof Error) {
    const { code, extendedCode, message } = current as Error & {
      code?: string;
      extendedCode?: string;
    };

    if (
      (code !== undefined && UNIQUE_CONSTRAINT_CODES.has(code)) ||
      (extendedCode !== undefined &&
        UNIQUE_CONSTRAINT_CODES.has(extendedCode)) ||
      message.includes("UNIQUE constraint failed")
    ) {
      return true;
    }

    current = current.cause;
  }

  return false;
}

export function toAppError(
  error: unknown,
  fallbackMessage = "Something went wrong",
): AppError {
  if (isAppError(error)) {
    return error;
  }

  return new AppError(fallbackMessage, { cause: error });
}

export function logError(context: string, error: unknown) {
  const appError = toAppError(error);

  console.error(
    `${context}: ${appError.name} [${appError.code}] ${appError.message}`,
    { cause: appError.cause },
  );
}
