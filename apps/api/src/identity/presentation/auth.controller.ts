import { CurrentUser, Public } from "@nestjs/authentication";
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { seconds, Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  type ChangePasswordInput,
  changePasswordInputSchema,
  type LoginInput,
  loginInputSchema,
  type User,
} from "@pukapuk/shared";

import { ValidBody } from "../../http/valid-body.decorator.js";
import { ChangePassword } from "../application/change-password.js";
import { Login } from "../application/login.js";
import { Logout } from "../application/logout.js";

interface LoginRequest {
  ip?: string;
  body?: { username?: unknown };
}

/**
 * The web pages sign in from the server itself, so the address alone would make
 * every visitor share one counter.
 */
const loginTracker = ({ ip, body }: LoginRequest): string =>
  `${ip}|${String(body?.username).trim().toLowerCase().slice(0, 100)}`;

/** The guard that reads the session runs first, so the user is known. */
const userTracker = ({ user }: { user?: User }): string =>
  `password|${user?.id}`;

@Controller("api/auth")
export class AuthController {
  constructor(
    private readonly loginUseCase: Login,
    private readonly logoutUseCase: Logout,
    private readonly changePasswordUseCase: ChangePassword,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({
    default: { limit: 5, ttl: seconds(60), getTracker: loginTracker },
  })
  @HttpCode(HttpStatus.OK)
  @Post("login")
  login(
    @ValidBody(loginInputSchema) { username, password }: LoginInput,
  ): Promise<User> {
    return this.loginUseCase.execute(username, password);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post("logout")
  async logout(): Promise<void> {
    await this.logoutUseCase.execute();
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({
    default: { limit: 5, ttl: seconds(60), getTracker: userTracker },
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  @Put("password")
  async changePassword(
    @CurrentUser() user: User,
    @ValidBody(changePasswordInputSchema) input: ChangePasswordInput,
  ): Promise<void> {
    await this.changePasswordUseCase.execute(user, input);
  }

  @Get("me")
  me(@CurrentUser() user: User): User {
    return user;
  }
}
