import { AuthenticationModule } from "@nestjs/authentication";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { CatalogModule } from "./catalog/catalog.module.js";
import { AppConfig } from "./config/app-config.js";
import { AppConfigModule } from "./config/config.module.js";
import { DatabaseModule } from "./database/database.module.js";
import { FavoritesModule } from "./favorites/favorites.module.js";
import { HealthModule } from "./health/health.module.js";
import { IdentityModule } from "./identity/identity.module.js";
import { createAuthenticationOptions } from "./identity/presentation/authentication-options.js";
import { OriginGuard } from "./identity/presentation/origin.guard.js";
import { WebModule } from "./web/web.module.js";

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
    FavoritesModule,
    WebModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: OriginGuard }],
})
export class AppModule {}
