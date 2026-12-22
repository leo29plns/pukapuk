import { AuthenticationModule } from "@nestjs/authentication";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { seconds, ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";

import { AlbumsModule } from "./albums/albums.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { createAuthenticationOptions } from "./auth/authentication-options.js";
import { OriginGuard } from "./auth/origin.guard.js";
import { AppConfig } from "./config/app-config.js";
import { AppConfigModule } from "./config/config.module.js";
import { DatabaseModule } from "./database/database.module.js";
import { FavoritesModule } from "./favorites/favorites.module.js";
import { HealthModule } from "./health/health.module.js";
import { LibraryModule } from "./library/library.module.js";
import { MediaModule } from "./media/media.module.js";
import { UsersModule } from "./users/users.module.js";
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
    ThrottlerModule.forRoot({
      throttlers: [{ name: "default", limit: 100, ttl: seconds(60) }],
      setHeaders: true,
    }),
    UsersModule,
    AuthModule,
    LibraryModule,
    AlbumsModule,
    MediaModule,
    FavoritesModule,
    WebModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
