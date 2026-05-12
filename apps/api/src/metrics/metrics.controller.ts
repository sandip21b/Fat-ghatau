import { Controller, Get, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../common/auth.guard";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { MetricsService } from "./metrics.service";

@Controller("metrics")
@UseGuards(AuthGuard)
export class MetricsController {
  constructor(private metrics: MetricsService) {}

  @Get("bmi")
  bmi(@CurrentUser() u: AuthUser) {
    return this.metrics.getBmiForUser(u.id);
  }

  @Get("calorie-target")
  calories(@CurrentUser() u: AuthUser) {
    return this.metrics.getCaloriesForUser(u.id);
  }
}
