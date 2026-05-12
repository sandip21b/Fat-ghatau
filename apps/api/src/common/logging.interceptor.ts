import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, tap } from "rxjs";

const SENSITIVE_PATHS = ["/auth/register", "/auth/login", "/auth/refresh"];

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("HTTP");

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
    const req = ctx.switchToHttp().getRequest();
    const start = Date.now();
    return next.handle().pipe(
      tap(() => {
        const ms = Date.now() - start;
        const path = req.url ?? "";
        // never log bodies on auth routes
        const isSensitive = SENSITIVE_PATHS.some((p) => path.includes(p));
        const status = ctx.switchToHttp().getResponse().statusCode;
        if (isSensitive) {
          this.logger.log(`${req.method} ${path} → ${status} (${ms}ms)`);
        } else {
          this.logger.log(`${req.method} ${path} → ${status} (${ms}ms)`);
        }
      }),
    );
  }
}
