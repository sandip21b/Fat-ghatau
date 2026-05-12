import { Injectable, UnauthorizedException } from "@nestjs/common";
import * as jwt from "jsonwebtoken";
import * as crypto from "crypto";
import { PrismaService } from "../prisma/prisma.service";

const ACCESS_TTL_MIN = Number(process.env.ACCESS_TOKEN_TTL_MIN ?? 15);
const REFRESH_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 30);

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

@Injectable()
export class TokenService {
  constructor(private prisma: PrismaService) {}

  signAccessToken(userId: string, email: string): string {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) throw new Error("ACCESS_TOKEN_SECRET not set");
    return jwt.sign({ sub: userId, email }, secret, {
      expiresIn: `${ACCESS_TTL_MIN}m`,
    });
  }

  /**
   * Issues a new refresh token. If `family` is provided, this is a rotation
   * within the same family; otherwise a brand-new family is created.
   * Returns { raw, expiresAt } — caller is responsible for setting the cookie.
   */
  async issueRefreshToken(
    userId: string,
    opts: { userAgent?: string; ip?: string; family?: string } = {},
  ): Promise<{ raw: string; expiresAt: Date; family: string }> {
    const raw = crypto.randomBytes(48).toString("base64url");
    const family = opts.family ?? crypto.randomUUID();
    const expiresAt = new Date(
      Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
    );
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(raw),
        family,
        expiresAt,
        userAgent: opts.userAgent?.slice(0, 200),
        ip: opts.ip?.slice(0, 64),
      },
    });
    return { raw, expiresAt, family };
  }

  /**
   * Verify a refresh token and rotate it.
   * If the token is unknown but a token in the same family was used,
   * we revoke the entire family (theft detection).
   */
  async rotateRefreshToken(
    rawToken: string,
    opts: { userAgent?: string; ip?: string } = {},
  ): Promise<{
    userId: string;
    email: string;
    accessToken: string;
    newRefresh: { raw: string; expiresAt: Date };
  }> {
    const tokenHash = hashToken(rawToken);
    const row = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!row) {
      // Token doesn't exist — possible replay of revoked token; nothing to do.
      throw new UnauthorizedException("Invalid refresh token");
    }

    if (row.revokedAt) {
      // Theft detection: revoke the entire family
      await this.prisma.refreshToken.updateMany({
        where: { family: row.family, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException("Refresh token reused — session revoked");
    }

    if (row.expiresAt < new Date()) {
      throw new UnauthorizedException("Refresh token expired");
    }

    // Mark current refresh token as revoked, issue new one in same family
    await this.prisma.refreshToken.update({
      where: { id: row.id },
      data: { revokedAt: new Date() },
    });

    const newRefresh = await this.issueRefreshToken(row.userId, {
      ...opts,
      family: row.family,
    });
    const accessToken = this.signAccessToken(row.userId, row.user.email);

    return {
      userId: row.userId,
      email: row.user.email,
      accessToken,
      newRefresh: { raw: newRefresh.raw, expiresAt: newRefresh.expiresAt },
    };
  }

  async revokeRefreshToken(rawToken: string) {
    const tokenHash = hashToken(rawToken);
    await this.prisma.refreshToken
      .update({
        where: { tokenHash },
        data: { revokedAt: new Date() },
      })
      .catch(() => undefined);
  }
}
