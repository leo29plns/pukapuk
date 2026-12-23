import { type ChildProcess, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { request as httpRequest } from "node:http";
import {
  createServer as createHttpsServer,
  request as httpsRequest,
} from "node:https";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { createTestDataFactories } from "@pukapuk/test-data";
import sharp from "sharp";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const storageStatePath = join(
  repositoryRoot,
  "apps/e2e/test-results/auth-state.json",
);

async function run(
  command: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  input?: string,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repositoryRoot,
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `${command} exited with ${code ?? signal}: ${stderr.trim()}`,
          ),
        );
      }
    });
    child.stdin.on("error", reject);
    child.stdin.end(input);
  });
}

async function availablePort(host: string): Promise<number> {
  const server = createServer();
  server.listen(0, host);
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Unable to allocate a loopback port");
  }
  const { port } = address;
  server.close();
  await once(server, "close");
  return port;
}

async function stopServer(child: ChildProcess | undefined): Promise<void> {
  if (
    child === undefined ||
    child.exitCode !== null ||
    child.signalCode !== null
  ) {
    return;
  }
  const exited = once(child, "exit");
  child.kill("SIGTERM");
  await exited;
}

async function stopProxy(
  proxy: ReturnType<typeof createHttpsServer> | undefined,
): Promise<void> {
  if (proxy === undefined) {
    return;
  }
  const closed = once(proxy, "close");
  proxy.close();
  proxy.closeAllConnections();
  await closed;
}

async function startProxy(
  appPort: number,
  proxyPort: number,
  dataDir: string,
): Promise<ReturnType<typeof createHttpsServer>> {
  const [key, cert] = await Promise.all([
    readFile(join(dataDir, "key.pem")),
    readFile(join(dataDir, "cert.pem")),
  ]);
  const proxy = createHttpsServer({ key, cert }, (request, response) => {
    const host = request.headers.host ?? `localhost:${proxyPort}`;
    const upstream = httpRequest(
      {
        hostname: "127.0.0.1",
        port: appPort,
        path: request.url ?? "/",
        method: request.method,
        headers: {
          ...request.headers,
          host,
          "x-forwarded-host": host,
          "x-forwarded-proto": "https",
        },
      },
      (upstreamResponse) => {
        response.writeHead(
          upstreamResponse.statusCode ?? 502,
          upstreamResponse.headers,
        );
        upstreamResponse.pipe(response);
      },
    );
    upstream.on("error", () => {
      response.writeHead(502);
      response.end();
    });
    request.pipe(upstream);
  });
  proxy.listen(proxyPort, "127.0.0.1");
  await once(proxy, "listening");
  return proxy;
}

async function waitForHealth(
  child: ChildProcess,
  baseURL: string,
  logs: () => string,
): Promise<void> {
  const deadline = Date.now() + 30_000;
  let lastError: unknown;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`Production server exited: ${logs()}`);
    }
    try {
      const response = await fetch(new URL("/api/health", baseURL));
      if (response.ok) {
        return;
      }
      lastError = new Error(`Health status ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await delay(100);
  }
  throw new Error(`Production server did not start: ${String(lastError)}`);
}

async function createStorageState(
  baseURL: string,
  username: string,
  password: string,
): Promise<void> {
  const { status, setCookie } = await new Promise<{
    status: number;
    setCookie: string | null;
  }>((resolve, reject) => {
    const request = httpsRequest(
      new URL("/api/auth/login", baseURL),
      {
        method: "POST",
        headers: { "content-type": "application/json", origin: baseURL },
        rejectUnauthorized: false,
      },
      (response) => {
        response.resume();
        response.once("end", () => {
          resolve({
            status: response.statusCode ?? 0,
            setCookie: response.headers["set-cookie"]?.[0] ?? null,
          });
        });
      },
    );
    request.once("error", reject);
    request.end(JSON.stringify({ username, password }));
  });
  if (status < 200 || status >= 300) {
    throw new Error(`Unable to create the E2E session: ${status}`);
  }
  const pair = setCookie?.split(";", 1)[0] ?? "";
  const separator = pair.indexOf("=");
  if (separator <= 0) {
    throw new Error("The E2E session cookie is missing");
  }
  const state = {
    cookies: [
      {
        name: pair.slice(0, separator),
        value: pair.slice(separator + 1),
        domain: new URL(baseURL).hostname,
        path: "/",
        expires: -1,
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
      },
    ],
    origins: [],
  };
  await mkdir(dirname(storageStatePath), { recursive: true });
  await writeFile(storageStatePath, JSON.stringify(state), { mode: 0o600 });
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  const dataDir = await mkdtemp(join(tmpdir(), "pukapuk-e2e-"));
  let server: ChildProcess | undefined;
  let proxy: ReturnType<typeof createHttpsServer> | undefined;
  try {
    const binaryEnv = { ...process.env };
    try {
      await run("ffmpeg", ["-version"], binaryEnv);
      await run("ffprobe", ["-version"], binaryEnv);
      await run("heif-convert", ["--version"], binaryEnv);
      await run("heif-enc", ["--version"], binaryEnv);
    } catch (error) {
      throw new Error("ffmpeg and ffprobe must be available on PATH", {
        cause: error,
      });
    }

    const factories = createTestDataFactories();
    const album = factories.album({
      title: "Été",
      slug: "ete",
      mediaCount: 4,
    });
    const user = factories.user({ username: "alice" });
    const landscape = factories.photo({
      albumId: album.id,
      width: 640,
      height: 480,
    });
    const portrait = factories.photo({
      albumId: album.id,
      width: 480,
      height: 640,
    });
    const video = factories.video({
      albumId: album.id,
      width: 320,
      height: 240,
      durationMs: 2000,
    });
    const password = randomUUID();
    const albumDir = join(dataDir, "library", album.title);
    await mkdir(albumDir, { recursive: true });
    await Promise.all([
      sharp({
        create: {
          width: landscape.width,
          height: landscape.height,
          channels: 3,
          background: { r: 0, g: 122, b: 255 },
        },
      })
        .jpeg()
        .toFile(join(albumDir, "01-photo.jpg")),
      sharp({
        create: {
          width: portrait.width,
          height: portrait.height,
          channels: 3,
          background: { r: 255, g: 204, b: 0 },
        },
      })
        .jpeg()
        .toFile(join(albumDir, "03-photo.jpg")),
    ]);

    const seconds = String(video.durationMs / 1000);
    const size = `${video.width}x${video.height}`;
    for (const [index, color] of ["0x007aff", "0xffcc00"].entries()) {
      await run(
        "ffmpeg",
        [
          "-hide_banner",
          "-loglevel",
          "error",
          "-f",
          "lavfi",
          "-i",
          `color=c=${color}:s=${size}:d=${seconds}:r=12`,
          "-f",
          "lavfi",
          "-i",
          `sine=frequency=440:duration=${seconds}`,
          "-c:v",
          "libx264",
          "-pix_fmt",
          "yuv420p",
          "-c:a",
          "aac",
          "-shortest",
          "-movflags",
          "+faststart",
          join(albumDir, `0${index === 0 ? 2 : 4}-video.mp4`),
        ],
        binaryEnv,
      );
    }

    const uploadFixtureDir = join(dataDir, "upload-fixtures");
    await mkdir(uploadFixtureDir, { recursive: true });
    const heicFixture = join(uploadFixtureDir, "photo.heic");
    const movFixture = join(uploadFixtureDir, "video.mov");
    await run(
      "heif-enc",
      ["-o", heicFixture, join(albumDir, "01-photo.jpg")],
      binaryEnv,
    );
    await run(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        join(albumDir, "02-video.mp4"),
        "-c",
        "copy",
        "-movflags",
        "+faststart",
        movFixture,
      ],
      binaryEnv,
    );

    const cliEnv = {
      ...process.env,
      DATA_DIR: dataDir,
      NODE_ENV: "development",
    };
    await run(
      process.execPath,
      [
        join(
          repositoryRoot,
          "apps/api/dist/identity/presentation/user-create.cli.js",
        ),
        user.username,
      ],
      cliEnv,
      `${password}\n`,
    );
    await run(
      process.execPath,
      [
        join(
          repositoryRoot,
          "apps/api/dist/catalog/presentation/library-import.cli.js",
        ),
      ],
      cliEnv,
    );

    const appPort = await availablePort("127.0.0.1");
    const apiOrigin = `http://127.0.0.1:${appPort}`;
    let output = "";
    const capture = (chunk: Buffer) => {
      output = `${output}${chunk.toString()}`.slice(-8000);
      if (process.env.PUKAPUK_E2E_DEBUG === "true") {
        process.stderr.write(chunk);
      }
    };
    server = spawn(
      process.execPath,
      [join(repositoryRoot, "apps/api/dist/main.js")],
      {
        cwd: repositoryRoot,
        env: {
          ...process.env,
          NODE_ENV: "production",
          HOST: "127.0.0.1",
          PORT: String(appPort),
          DATA_DIR: dataDir,
          API_ORIGIN: apiOrigin,
          TRUST_PROXY: "true",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    server.stdout?.on("data", capture);
    server.stderr?.on("data", capture);
    await waitForHealth(server, apiOrigin, () => output);

    const keyPath = join(dataDir, "key.pem");
    await run(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        keyPath,
        "-out",
        join(dataDir, "cert.pem"),
        "-days",
        "1",
        "-subj",
        "/CN=localhost",
        "-addext",
        "subjectAltName=DNS:localhost,IP:127.0.0.1",
      ],
      binaryEnv,
    );
    await chmod(keyPath, 0o600);
    const proxyPort = await availablePort("127.0.0.1");
    proxy = await startProxy(appPort, proxyPort, dataDir);
    const baseURL = `https://localhost:${proxyPort}`;
    await createStorageState(baseURL, user.username, password);

    Object.assign(process.env, {
      PUKAPUK_E2E_BASE_URL: baseURL,
      PUKAPUK_E2E_USERNAME: user.username,
      PUKAPUK_E2E_PASSWORD: password,
      PUKAPUK_E2E_ALBUM_SLUG: album.slug,
      PUKAPUK_E2E_ALBUM_TITLE: album.title,
      PUKAPUK_E2E_FIXTURE_DIR: albumDir,
      PUKAPUK_E2E_HEIC_FIXTURE: heicFixture,
      PUKAPUK_E2E_MOV_FIXTURE: movFixture,
    });

    return async () => {
      await stopProxy(proxy);
      await stopServer(server);
      await rm(dataDir, { recursive: true, force: true });
      await rm(storageStatePath, { force: true });
    };
  } catch (error) {
    await stopProxy(proxy);
    await stopServer(server);
    await rm(dataDir, { recursive: true, force: true });
    await rm(storageStatePath, { force: true });
    throw error;
  }
}
