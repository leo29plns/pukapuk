import { AuthenticationModule } from "@nestjs/authentication";
import { Module } from "@nestjs/common";

import { createAuthenticationOptions } from "../auth/authentication-options.js";
import { SqliteSessionStore } from "../auth/sqlite-session.store.js";
import { AppConfig } from "../config/app-config.js";
import { AppConfigModule } from "../config/config.module.js";
import { DatabaseModule } from "../database/database.module.js";
import { UsersModule } from "../users/users.module.js";

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    AuthenticationModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfig],
      useFactory: createAuthenticationOptions,
    }),
    UsersModule,
  ],
  providers: [SqliteSessionStore],
})
export class CliModule {}
