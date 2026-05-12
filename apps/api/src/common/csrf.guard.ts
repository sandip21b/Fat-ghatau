import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";

/**
 * Double-submit cookie CSRF protection.
 * Frontend reads the `csrf_token` cookie (non-httpOnly) and echoes it
 * in the X-CSRF-Token header on every state-changing request.
 *
 * Safe methods (GET/HEAD/OPTIONS) are skipped.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const safeMethods = ["GET", "HEAD", "OPTIONS"];
    if (safeMethods.includes(req.method)) return true;

    const cookie = req.cookies?.["csrf_token"];
    const header = req.headers["x-csrf-token"];

    if (!cookie || !header || cookie !== header) {
      throw new ForbiddenException("Invalid CSRF token");
    }
    return true;
  }
}
