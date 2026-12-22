import { Module } from "@nestjs/common";

import { AppConfig } from "../config/app-config.js";
import { Database } from "./database.js";
import { DATABASE_OPTIONS, type DatabaseOptions } from "./database-options.js";

@Module({
  providers: [
    {
      provide: DATABASE_OPTIONS,
      inject: [AppConfig],
      useFactory: (config: AppConfig): DatabaseOptions => ({
        filename: config.databaseFilename,
      }),
    },
    {
      provide: Database,
      inject: [DATABASE_OPTIONS],
      useFactory: (options: DatabaseOptions) => new Database(options),
    },
  ],
  exports: [Database, DATABASE_OPTIONS],
})
export class DatabaseModule {}
