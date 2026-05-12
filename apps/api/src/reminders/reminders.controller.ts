import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { reminderSchema, type ReminderInput } from "@trimtrack/shared";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { RemindersService } from "./reminders.service";

@Controller("reminders")
@UseGuards(AuthGuard)
export class RemindersController {
  constructor(private reminders: RemindersService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.reminders.list(u.id);
  }

  @Post()
  @UseGuards(CsrfGuard)
  create(
    @CurrentUser() u: AuthUser,
    @Body(new ZodValidationPipe(reminderSchema)) body: ReminderInput,
  ) {
    return this.reminders.create(u.id, body);
  }

  @Patch(":id")
  @UseGuards(CsrfGuard)
  update(
    @CurrentUser() u: AuthUser,
    @Param("id") id: string,
    @Body() body: Partial<ReminderInput>,
  ) {
    return this.reminders.update(u.id, id, body);
  }

  @Delete(":id")
  @UseGuards(CsrfGuard)
  @HttpCode(204)
  async remove(@CurrentUser() u: AuthUser, @Param("id") id: string) {
    await this.reminders.remove(u.id, id);
  }
}
