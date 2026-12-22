import { CurrentUser, Public } from "@nestjs/authentication";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  StandardSchemaValidationPipe,
} from "@nestjs/common";
import { seconds, Throttle } from "@nestjs/throttler";
import { type LoginInput, loginInputSchema, type User } from "@pukapuk/shared";

import { AuthService } from "./auth.service.js";

@Controller("api/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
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
    return this.auth.login(input);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post("logout")
  async logout(): Promise<void> {
    await this.auth.logout();
  }

  @Get("me")
  me(@CurrentUser() user: User): User {
    return user;
  }
}
