import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { TokenService } from "./token.service";

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: "login",
        ttl: Number(process.env.LOGIN_THROTTLE_TTL_SEC ?? 60) * 1000,
        limit: Number(process.env.LOGIN_THROTTLE_LIMIT ?? 5),
      },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, TokenService],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
