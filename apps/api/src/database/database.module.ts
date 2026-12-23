import { Module } from "@nestjs/common";
import { DrizzleModule, getDrizzleToken } from "@nestjs/drizzle";
import {
  ClsPluginTransactional,
  TransactionHost,
} from "@nestjs-cls/transactional";
import { TransactionalAdapterDrizzleOrm } from "@nestjs-cls/transactional-adapter-drizzle-orm";
import { ClsModule } from "nestjs-cls";

import { AppConfig } from "../config/app-config.js";
import { AppConfigModule } from "../config/config.module.js";
import { createDatabase, type Database } from "./database.js";
import { DatabaseTransactionHost } from "./transaction-host.js";

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        db: createDatabase({ filename: config.databaseFilename }),
      }),
    }),
    ClsModule.forRoot({
      global: true,
      plugins: [
        new ClsPluginTransactional({
          imports: [DrizzleModule],
          adapter: new TransactionalAdapterDrizzleOrm<Database>({
            drizzleInstanceToken: getDrizzleToken(),
          }),
        }),
      ],
    }),
  ],
  providers: [
    { provide: DatabaseTransactionHost, useExisting: TransactionHost },
  ],
  exports: [DrizzleModule, ClsModule, DatabaseTransactionHost],
})
export class DatabaseModule {}
