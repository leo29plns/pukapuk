import { AuthenticationModule } from "@nestjs/authentication";
import { Module } from "@nestjs/common";

import { CatalogModule } from "../catalog/catalog.module.js";
import { AppConfig } from "../config/app-config.js";
import { AppConfigModule } from "../config/config.module.js";
import { DatabaseModule } from "../database/database.module.js";
import { IdentityModule } from "../identity/identity.module.js";
import { createAuthenticationOptions } from "../identity/presentation/authentication-options.js";

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    AuthenticationModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfig],
      useFactory: createAuthenticationOptions,
    }),
    IdentityModule,
    CatalogModule,
  ],
})
export class CliModule {}
