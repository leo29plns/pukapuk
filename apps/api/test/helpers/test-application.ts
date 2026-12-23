import { fileURLToPath } from "node:url";

import { type NestNodeApplication, NodeAdapter } from "@nestjs/platform-node";
import { Test } from "@nestjs/testing";
import type { User } from "@pukapuk/shared";
import { AppConfig } from "../../src/config/app-config.js";
import { CreateUser } from "../../src/identity/application/create-user.js";

export interface TestApplication {
  app: NestNodeApplication;
  baseUrl: string;
  users: {
    createUser(username: string, password: string): Promise<User>;
  };
}

export async function createTestApplication(
  filename = ":memory:",
  dataDir = "/data",
  configure?: (app: NestNodeApplication) => Promise<void> | void,
): Promise<TestApplication> {
  process.env.NODE_ENV = "test";
  const { AppModule } = await import("../../src/app.module.js");
  const config = {
    port: 0,
    host: "127.0.0.1",
    dataDir,
    nodeEnv: "test",
    isProduction: false,
    webDistDir: fileURLToPath(new URL("../../../web/dist", import.meta.url)),
    webAllowedHosts: ["127.0.0.1", "localhost"],
    trustProxy: false,
    databaseFilename: filename,
    passwordLogN: 10,
  } as AppConfig;
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(AppConfig)
    .useValue(config)
    .compile();
  const app = moduleRef.createNestApplication<NestNodeApplication>(
    new NodeAdapter(),
  );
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
      createUser: (username, password) =>
        createUser.execute(username, password),
    },
  };
}
