import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";
import { profileSchema, type ProfileInput } from "@trimtrack/shared";
import { AuthGuard } from "../common/auth.guard";
import { CsrfGuard } from "../common/csrf.guard";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { CurrentUser, AuthUser } from "../common/current-user.decorator";
import { ProfileService } from "./profile.service";

@Controller("profile")
@UseGuards(AuthGuard)
export class ProfileController {
  constructor(private profile: ProfileService) {}

  @Get()
  get(@CurrentUser() u: AuthUser) {
    return this.profile.get(u.id);
  }

  @Put()
  @UseGuards(CsrfGuard)
  upsert(
    @CurrentUser() u: AuthUser,
    @Body(new ZodValidationPipe(profileSchema)) body: ProfileInput,
  ) {
    return this.profile.upsert(u.id, body);
  }
}
