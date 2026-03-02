import { Controller, Get, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/user.decorator";
import { UserService } from "./user.service";
import type { UserProfileResponse } from "@x-summarizer/shared";

@Controller("user")
@UseGuards(AuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get("profile")
  async getProfile(
    @CurrentUser() user: { id: string },
  ): Promise<UserProfileResponse> {
    return this.userService.getProfileResponse(user.id);
  }
}
