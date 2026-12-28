import { AuthenticationModule } from "@nestjs/authentication";
import { Module } from "@nestjs/common";

import { CatalogModule } from "./catalog/index.js";
import { appConfig } from "./config/app.config.js";
import { configModule } from "./config/config.module.js";
import { DatabaseModule } from "./database/database.module.js";
import { IdentityModule } from "./identity/identity.module.js";
import { createAuthenticationOptions } from "./identity/presentation/http/authentication-options.js";

/** Everything the server and the administration commands have in common. */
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
export class CoreModule {}
