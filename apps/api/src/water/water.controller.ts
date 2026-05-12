import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { waterLogSchema, type WaterLogInput } from "@trimtrack/shared";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { WaterService } from "./water.service";
import { todayUtc, formatDateOnly } from "../common/date.util";

@Controller("water")
@UseGuards(AuthGuard)
export class WaterController {
  constructor(private water: WaterService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query("date") date?: string) {
    return this.water.list(u.id, date ?? formatDateOnly(todayUtc()));
  }

  @Get("total")
  async total(@CurrentUser() u: AuthUser, @Query("date") date?: string) {
    const d = date ?? formatDateOnly(todayUtc());
    return { date: d, totalMl: await this.water.dailyTotal(u.id, d) };
  }

  @Post()
  @UseGuards(CsrfGuard)
  create(
    @CurrentUser() u: AuthUser,
    @Body(new ZodValidationPipe(waterLogSchema)) body: WaterLogInput,
  ) {
    return this.water.create(u.id, body);
  }

  @Delete(":id")
  @UseGuards(CsrfGuard)
  @HttpCode(204)
  async remove(@CurrentUser() u: AuthUser, @Param("id") id: string) {
    await this.water.remove(u.id, id);
  }
}
