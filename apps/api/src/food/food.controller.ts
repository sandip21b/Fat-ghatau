import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  foodEntrySchema,
  foodScanSchema,
  type FoodEntryInput,
  type FoodScanInput,
} from "@trimtrack/shared";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { FoodService } from "./food.service";
import { todayUtc, formatDateOnly } from "../common/date.util";

@Controller("food")
@UseGuards(AuthGuard)
export class FoodController {
  constructor(private food: FoodService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query("date") date?: string) {
    return this.food.list(u.id, date ?? formatDateOnly(todayUtc()));
  }

  @Get("totals")
  totals(@CurrentUser() u: AuthUser, @Query("date") date?: string) {
    return this.food.dailyTotals(u.id, date ?? formatDateOnly(todayUtc()));
  }

  @Post()
  @UseGuards(CsrfGuard)
  create(
    @CurrentUser() u: AuthUser,
    @Body(new ZodValidationPipe(foodEntrySchema)) body: FoodEntryInput,
  ) {
    return this.food.create(u.id, body);
  }

  @Patch(":id")
  @UseGuards(CsrfGuard)
  update(
    @CurrentUser() u: AuthUser,
    @Param("id") id: string,
    @Body() body: Partial<FoodEntryInput>,
  ) {
    return this.food.update(u.id, id, body);
  }

  @Delete(":id")
  @UseGuards(CsrfGuard)
  @HttpCode(204)
  async remove(@CurrentUser() u: AuthUser, @Param("id") id: string) {
    await this.food.remove(u.id, id);
  }

  @Post("scan")
  @UseGuards(CsrfGuard)
  scan(@Body(new ZodValidationPipe(foodScanSchema)) body: FoodScanInput) {
    return this.food.scanMock(body.barcode);
  }
}
