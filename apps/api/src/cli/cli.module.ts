import { AuthenticationModule } from "@nestjs/authentication";
import { Module } from "@nestjs/common";

import { CatalogModule } from "../catalog/catalog.module.js";
import { appConfig } from "../config/app.config.js";
import { configModule } from "../config/config.module.js";
import { DatabaseModule } from "../database/database.module.js";
import { IdentityModule } from "../identity/identity.module.js";
import { createAuthenticationOptions } from "../identity/presentation/authentication-options.js";

@Module({
  imports: [
    configModule,
    DatabaseModule,
    AuthenticationModule.forRootAsync({
      inject: [appConfig.KEY],
      useFactory: createAuthenticationOptions,
    }),
    IdentityModule,
    CatalogModule,
  ],
})
export class CliModule {}
