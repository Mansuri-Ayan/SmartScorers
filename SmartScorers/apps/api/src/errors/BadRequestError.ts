import { AppError } from "./AppError.js";

export class BadRequestError extends AppError {
  constructor(
    message = "Bad request",
    code = "BAD_REQUEST",
    details?: Record<string, string[] | undefined>,
  ) {
    super(message, 400, { code, details });
  }
}
