export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;
  public readonly details?: Record<string, string[] | undefined>;

  constructor(
    message: string,
    statusCode: number,
    options?: {
      code?: string;
      isOperational?: boolean;
      details?: Record<string, string[] | undefined>;
    },
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = options?.isOperational ?? true;
    this.code = options?.code;
    this.details = options?.details;
    Error.captureStackTrace(this, this.constructor);
  }
}
