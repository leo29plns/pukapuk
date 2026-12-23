import { Global, Module } from "@nestjs/common";
import { ConfigModule as NestConfigModule } from "@nestjs/config";

import { AppConfig } from "./app-config.js";
import { envSchema } from "./env.schema.js";

@Global()
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: `.env.${process.env.NODE_ENV ?? "development"}`,
      validationSchema: envSchema,
    }),
  ],
  providers: [AppConfig],
  exports: [AppConfig, NestConfigModule],
})
export class AppConfigModule {}
