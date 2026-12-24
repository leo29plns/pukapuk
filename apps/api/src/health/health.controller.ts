import { Public } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";
import { sql } from "drizzle-orm";

import { DatabaseTransactionHost } from "../database/transaction-host.js";

@Controller("api/health")
export class HealthController {
  constructor(private readonly txHost: DatabaseTransactionHost) {}

  /** Answers 500 when the database cannot be read. */
  @Public()
  @Get()
  health(): { status: string } {
    this.txHost.tx.run(sql`select 1 from users limit 1`);
    return { status: "ok" };
  }
}
