import { Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { DrizzleModule, getDrizzleToken } from "@nestjs/drizzle";
import {
  ClsPluginTransactional,
  TransactionHost,
} from "@nestjs-cls/transactional";
import { TransactionalAdapterDrizzleOrm } from "@nestjs-cls/transactional-adapter-drizzle-orm";
import { ClsModule } from "nestjs-cls";

import { storageConfig } from "../config/storage.config.js";
import { createDatabase, type Database } from "./database.js";
import { DatabaseTransactionHost } from "./transaction-host.js";

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) => ({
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
