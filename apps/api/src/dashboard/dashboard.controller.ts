import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../common/auth.guard";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { DashboardService } from "./dashboard.service";

@Controller()
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private dashboard: DashboardService) {}

  @Get("dashboard/today")
  today(@CurrentUser() u: AuthUser) {
    return this.dashboard.today(u.id);
  }

  @Get("history/summary")
  history(@CurrentUser() u: AuthUser, @Query("days") daysParam?: string) {
    const days = Math.min(Math.max(Number(daysParam) || 30, 7), 365);
    return this.dashboard.historySummary(u.id, days);
  }
}
