import { AuthenticationModule } from "@nestjs/authentication";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { seconds, ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";

import { AuthModule } from "./auth/auth.module.js";
import { createAuthenticationOptions } from "./auth/authentication-options.js";
import { OriginGuard } from "./auth/origin.guard.js";
import { AppConfig } from "./config/app-config.js";
import { AppConfigModule } from "./config/config.module.js";
import { DatabaseModule } from "./database/database.module.js";
import { GalleryModule } from "./gallery/gallery.module.js";
import { HealthModule } from "./health/health.module.js";
import { LibraryModule } from "./library/library.module.js";
import { UsersModule } from "./users/users.module.js";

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
    GalleryModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
