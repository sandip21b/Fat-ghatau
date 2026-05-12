import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";

/**
 * Structural check for Prisma's known request errors so we don't have to
 * rely on `instanceof Prisma.PrismaClientKnownRequestError` (which couples
 * the filter to the generated client at type-check time).
 */
function isPrismaKnownError(
  e: unknown,
): e is { name: string; code: string; message: string } {
  return (
    typeof e === "object" &&
    e !== null &&
    "code" in e &&
    typeof (e as { code: unknown }).code === "string" &&
    "name" in e &&
    (e as { name: unknown }).name === "PrismaClientKnownRequestError"
  );
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("ExceptionFilter");

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: { message: string; [k: string]: unknown } = {
      message: "Internal server error",
    };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const r = exception.getResponse();
      body =
        typeof r === "string"
          ? { message: r }
          : (r as { message: string; [k: string]: unknown });
    } else if (isPrismaKnownError(exception)) {
      if (exception.code === "P2002") {
        status = HttpStatus.CONFLICT;
        body = { message: "Resource already exists" };
      } else if (exception.code === "P2025") {
        status = HttpStatus.NOT_FOUND;
        body = { message: "Resource not found" };
      } else {
        status = HttpStatus.BAD_REQUEST;
        body = { message: "Database error" };
      }
    }

    if (status >= 500) {
      // Don't log request bodies — they may contain passwords.
      const stack =
        exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`${req.method} ${req.url} → ${status}`, stack);
    }
    res.status(status).json(body);
  }
}
