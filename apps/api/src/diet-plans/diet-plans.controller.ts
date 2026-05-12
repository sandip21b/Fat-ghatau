import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { dietPlanSchema, type DietPlanInput } from "@trimtrack/shared";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { DietPlansService } from "./diet-plans.service";

@Controller("diet-plans")
@UseGuards(AuthGuard)
export class DietPlansController {
  constructor(private plans: DietPlansService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.plans.list(u.id);
  }

  @Get("active")
  active(@CurrentUser() u: AuthUser) {
    return this.plans.active(u.id);
  }

  @Post()
  @UseGuards(CsrfGuard)
  create(
    @CurrentUser() u: AuthUser,
    @Body(new ZodValidationPipe(dietPlanSchema)) body: DietPlanInput,
  ) {
    return this.plans.create(u.id, body);
  }

  @Post(":id/activate")
  @UseGuards(CsrfGuard)
  activate(@CurrentUser() u: AuthUser, @Param("id") id: string) {
    return this.plans.activate(u.id, id);
  }

  @Delete("active")
  @UseGuards(CsrfGuard)
  @HttpCode(204)
  async deactivate(@CurrentUser() u: AuthUser) {
    await this.plans.deactivate(u.id);
  }
}
