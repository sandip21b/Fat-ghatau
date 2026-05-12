import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { weightEntrySchema, type WeightEntryInput } from "@trimtrack/shared";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { WeightService } from "./weight.service";

@Controller("weight")
@UseGuards(AuthGuard)
export class WeightController {
  constructor(private weight: WeightService) {}

  @Get("history")
  history(@CurrentUser() u: AuthUser, @Query("days") daysParam?: string) {
    const days = Math.min(Math.max(Number(daysParam) || 30, 1), 365);
    return this.weight.history(u.id, days);
  }

  @Post()
  @UseGuards(CsrfGuard)
  create(
    @CurrentUser() u: AuthUser,
    @Body(new ZodValidationPipe(weightEntrySchema)) body: WeightEntryInput,
  ) {
    return this.weight.create(u.id, body);
  }
}
