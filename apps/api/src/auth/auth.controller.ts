import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";
import * as crypto from "crypto";
import { loginSchema, registerSchema } from "@trimtrack/shared";
import { AuthService } from "./auth.service";
import { TokenService } from "./token.service";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";

const ACCESS_TTL_MIN = Number(process.env.ACCESS_TOKEN_TTL_MIN ?? 15);
const REFRESH_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30);
const SECURE_COOKIES = process.env.COOKIE_SECURE === "true";

function setAuthCookies(
  res: Response,
  opts: { accessToken: string; refreshToken: string; refreshExpiresAt: Date },
) {
  const baseOpts = {
    httpOnly: true,
    secure: SECURE_COOKIES,
    sameSite: "lax" as const,
    path: "/",
  };
  res.cookie("access_token", opts.accessToken, {
    ...baseOpts,
    maxAge: ACCESS_TTL_MIN * 60 * 1000,
  });
  res.cookie("refresh_token", opts.refreshToken, {
    ...baseOpts,
    path: "/api/v1/auth", // refresh cookie only sent to auth endpoints
    expires: opts.refreshExpiresAt,
  });
  // CSRF token — readable by JS, sent back in X-CSRF-Token header
  const csrf = crypto.randomBytes(32).toString("base64url");
  res.cookie("csrf_token", csrf, {
    httpOnly: false,
    secure: SECURE_COOKIES,
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookies(res: Response) {
  res.clearCookie("access_token", { path: "/" });
  res.clearCookie("refresh_token", { path: "/api/v1/auth" });
  res.clearCookie("csrf_token", { path: "/" });
}

@Controller("auth")
export class AuthController {
  constructor(
    private auth: AuthService,
    private tokens: TokenService,
  ) {}

  @Post("register")
  @HttpCode(201)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UsePipes(new ZodValidationPipe(registerSchema))
  async register(
    @Body() body: { email: string; password: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.auth.register(body.email, body.password);
    const refresh = await this.tokens.issueRefreshToken(user.id, {
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });
    const access = this.tokens.signAccessToken(user.id, user.email);
    setAuthCookies(res, {
      accessToken: access,
      refreshToken: refresh.raw,
      refreshExpiresAt: refresh.expiresAt,
    });
    return { user: { id: user.id, email: user.email } };
  }

  @Post("login")
  @HttpCode(200)
  @Throttle({ login: { limit: 5, ttl: 60_000 } })
  @UsePipes(new ZodValidationPipe(loginSchema))
  async login(
    @Body() body: { email: string; password: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.auth.login(body.email, body.password);
    const refresh = await this.tokens.issueRefreshToken(user.id, {
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });
    const access = this.tokens.signAccessToken(user.id, user.email);
    setAuthCookies(res, {
      accessToken: access,
      refreshToken: refresh.raw,
      refreshExpiresAt: refresh.expiresAt,
    });
    return { user };
  }

  @Post("refresh")
  @HttpCode(200)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const raw = req.cookies?.["refresh_token"];
    if (!raw) throw new UnauthorizedException("Missing refresh token");
    const result = await this.tokens.rotateRefreshToken(raw, {
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });
    setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.newRefresh.raw,
      refreshExpiresAt: result.newRefresh.expiresAt,
    });
    return { user: { id: result.userId, email: result.email } };
  }

  @Post("logout")
  @HttpCode(204)
  @UseGuards(CsrfGuard)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const raw = req.cookies?.["refresh_token"];
    if (raw) await this.tokens.revokeRefreshToken(raw);
    clearAuthCookies(res);
    return;
  }

  @Get("me")
  @UseGuards(AuthGuard)
  async me(@CurrentUser() user: AuthUser) {
    return this.auth.getCurrentUser(user.id);
  }
}
