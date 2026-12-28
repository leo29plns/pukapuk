import { Module } from "@nestjs/common";
import { seconds, ThrottlerModule } from "@nestjs/throttler";

import { DatabaseModule } from "../database/database.module.js";
import { ChangePassword } from "./application/change-password.js";
import { CreateUser } from "./application/create-user.js";
import { Login } from "./application/login.js";
import { Logout } from "./application/logout.js";
import { ManageUsers } from "./application/manage-users.js";
import { SetAdmin } from "./application/set-admin.js";
import { SetPassword } from "./application/set-password.js";
import { VerifyCredentials } from "./application/verify-credentials.js";
import { SessionRepository } from "./domain/ports/session-repository.js";
import { UsersRepository } from "./domain/ports/users-repository.js";
import { DrizzleSessionStore } from "./infrastructure/drizzle-session.store.js";
import { DrizzleUsersRepository } from "./infrastructure/drizzle-users.repository.js";
import { AdminGuard } from "./presentation/http/admin.guard.js";
import { AuthController } from "./presentation/http/auth.controller.js";
import { SessionAuthProvider } from "./presentation/http/session-auth.provider.js";
import { UsersController } from "./presentation/http/users.controller.js";

@Module({
  imports: [
    DatabaseModule,
    ThrottlerModule.forRoot({
      throttlers: [{ name: "default", limit: 100, ttl: seconds(60) }],
      setHeaders: true,
    }),
  ],
  controllers: [AuthController, UsersController],
  providers: [
    ChangePassword,
    CreateUser,
    AdminGuard,
    ManageUsers,
    SetAdmin,
    SetPassword,
    VerifyCredentials,
    Login,
    Logout,
    DrizzleSessionStore,
    SessionAuthProvider,
    { provide: UsersRepository, useClass: DrizzleUsersRepository },
    { provide: SessionRepository, useExisting: DrizzleSessionStore },
  ],
  exports: [CreateUser, VerifyCredentials, UsersRepository, SessionRepository],
})
export class IdentityModule {}
