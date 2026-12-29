import { CurrentUser } from "@nestjs/authentication";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { idSchema } from "@pukapuk/contract/common";
import {
  type CreateUserInput,
  createUserInputSchema,
  type ResetPasswordInput,
  resetPasswordInputSchema,
  type User,
} from "@pukapuk/contract/identity";

import { CreateUser } from "../../application/create-user.js";
import { ManageUsers } from "../../application/manage-users.js";
import { AdminGuard } from "./admin.guard.js";

@UseGuards(AdminGuard)
@Controller("api/users")
export class UsersController {
  constructor(
    private readonly manageUsers: ManageUsers,
    private readonly createUser: CreateUser,
  ) {}

  @Get()
  list(): User[] {
    return this.manageUsers.list();
  }

  @Post()
  create(
    @Body({ schema: createUserInputSchema })
    { username, password }: CreateUserInput,
  ): Promise<User> {
    return this.createUser.execute(username, password);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Put(":userId/password")
  async resetPassword(
    @CurrentUser() admin: User,
    @Param("userId", { schema: idSchema }) userId: string,
    @Body({ schema: resetPasswordInputSchema })
    { newPassword }: ResetPasswordInput,
  ): Promise<void> {
    await this.manageUsers.resetPassword(admin, userId, newPassword);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(":userId")
  delete(
    @CurrentUser() admin: User,
    @Param("userId", { schema: idSchema }) userId: string,
  ): void {
    this.manageUsers.delete(admin, userId);
  }
}
