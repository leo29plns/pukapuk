import { TransactionHost } from "@nestjs-cls/transactional";
import type { TransactionalAdapterDrizzleOrm } from "@nestjs-cls/transactional-adapter-drizzle-orm";

import type { Database } from "./database.js";

/** Injection token for the synchronous Drizzle transaction host. */
export abstract class DatabaseTransactionHost extends TransactionHost<
  TransactionalAdapterDrizzleOrm<Database>
> {}
