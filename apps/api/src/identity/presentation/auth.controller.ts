import { CurrentUser, Public } from "@nestjs/authentication";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  StandardSchemaValidationPipe,
  UseGuards,
} from "@nestjs/common";
import { seconds, Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { type LoginInput, loginInputSchema, type User } from "@pukapuk/shared";

import { Login } from "../application/login.js";
import { Logout } from "../application/logout.js";

@Controller("api/auth")
export class AuthController {
  constructor(
    private readonly loginUseCase: Login,
    private readonly logoutUseCase: Logout,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: seconds(60) } })
  @HttpCode(HttpStatus.OK)
  @Post("login")
  login(
    @Body({
      schema: loginInputSchema,
      pipes: [new StandardSchemaValidationPipe()],
    })
    input: LoginInput,
  ): Promise<User> {
    return this.loginUseCase.execute(input);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post("logout")
  async logout(): Promise<void> {
    await this.logoutUseCase.execute();
  }

  @Get("me")
  me(@CurrentUser() user: User): User {
    return user;
  }
}
