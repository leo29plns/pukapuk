import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module.js";
import { SqliteUsersRepository } from "./sqlite-users.repository.js";
import { UsersService } from "./users.service.js";
import { USERS_REPOSITORY } from "./users-repository.js";

@Module({
  imports: [DatabaseModule],
  providers: [
    UsersService,
    { provide: USERS_REPOSITORY, useClass: SqliteUsersRepository },
  ],
  exports: [UsersService, USERS_REPOSITORY],
})
export class UsersModule {}
