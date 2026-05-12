import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { stepLogSchema, type StepLogInput } from "@trimtrack/shared";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { StepsService } from "./steps.service";
import { todayUtc, formatDateOnly } from "../common/date.util";

@Controller("steps")
@UseGuards(AuthGuard)
export class StepsController {
  constructor(private steps: StepsService) {}

  @Get()
  forDate(@CurrentUser() u: AuthUser, @Query("date") date?: string) {
    return this.steps.forDate(u.id, date ?? formatDateOnly(todayUtc()));
  }

  @Get("history")
  history(
    @CurrentUser() u: AuthUser,
    @Query("days") daysParam?: string,
  ) {
    const days = Math.min(Math.max(Number(daysParam) || 7, 1), 365);
    return this.steps.history(u.id, days);
  }

  @Post()
  @UseGuards(CsrfGuard)
  upsert(
    @CurrentUser() u: AuthUser,
    @Body(new ZodValidationPipe(stepLogSchema)) body: StepLogInput,
  ) {
    return this.steps.upsert(u.id, body);
  }
}
