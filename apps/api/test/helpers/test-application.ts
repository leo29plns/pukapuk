import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { PasswordHasher } from "@nestjs/authentication";
import { type NestNodeApplication, NodeAdapter } from "@nestjs/platform-node";
import { Test } from "@nestjs/testing";
import type { User } from "@pukapuk/contract/identity";
import { appConfig } from "../../src/config/app.config.js";
import { storageConfig } from "../../src/config/storage.config.js";
import { webConfig } from "../../src/config/web.config.js";
import { acceptLargeSelections } from "../../src/http/accept-large-selections.js";
import { protect } from "../../src/http/protect.js";
import { CreateUser } from "../../src/identity/application/create-user.js";

export interface TestApplication {
  app: NestNodeApplication;
  baseUrl: string;
  users: {
    createUser(
      username: string,
      password: string,
      isAdmin?: boolean,
    ): Promise<User>;
  };
}

export async function createTestApplication(
  filename = ":memory:",
  dataDir = join(tmpdir(), "pukapuk-test-data"),
  configure?: (app: NestNodeApplication) => Promise<void> | void,
  maxUploadBytes = 1024 ** 3,
): Promise<TestApplication> {
  process.env.NODE_ENV = "test";
  const { AppModule } = await import("../../src/app.module.js");
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(appConfig.KEY)
    .useValue({
      port: 0,
      host: "127.0.0.1",
      nodeEnv: "test",
      isProduction: false,
    })
    .overrideProvider(storageConfig.KEY)
    .useValue({
      dataDir,
      databaseFilename: filename,
      maxUploadBytes,
      s3: null,
    })
    .overrideProvider(webConfig.KEY)
    .useValue({
      distDir: fileURLToPath(new URL("../../../web/dist", import.meta.url)),
      allowedHosts: ["127.0.0.1", "localhost"],
      trustProxy: false,
    })
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    .compile();
  const app = moduleRef.createNestApplication<NestNodeApplication>(
    new NodeAdapter(),
  );
  protect(app);
  acceptLargeSelections(app);
  await configure?.(app);
  await app.init();
  const server = await app.listen(0, "127.0.0.1");
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The test server did not bind to a TCP port");
  }

  const createUser = app.get(CreateUser);
  return {
    app,
    baseUrl: `http://127.0.0.1:${address.port}`,
    users: {
      createUser: (username, password, isAdmin) =>
        createUser.execute(username, password, isAdmin),
    },
  };
}
