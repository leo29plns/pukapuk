import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module.js";
import { UsersModule } from "../users/users.module.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { SessionAuthProvider } from "./session-auth.provider.js";
import { SqliteSessionStore } from "./sqlite-session.store.js";

@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [AuthController],
  providers: [AuthService, SessionAuthProvider, SqliteSessionStore],
  exports: [AuthService],
})
export class AuthModule {}
