import { type ChildProcess, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import {
  chmod,
  cp,
  mkdir,
  readdir,
  readFile,
  rm,
  utimes,
  writeFile,
} from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { albumSummarySchema, apiAlbumsPath } from "@pukapuk/contract/catalog";
import { apiLoginPath } from "@pukapuk/contract/identity";
import { createTestDataFactories } from "@pukapuk/test-data";
import sharp from "sharp";

import {
  ADMIN_USERNAME,
  browsers,
  changingUsername,
  type E2EEnvironment,
  environmentPath,
  WEBKIT_RETRIES,
} from "./env.ts";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const resultsDir = fileURLToPath(new URL("./test-results/", import.meta.url));
const dataDir = join(resultsDir, "data");
const appPort = 3187;
const proxyPort = 3188;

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

function startProxy(
  appPort: number,
  proxyPort: number,
  dataDir: string,
): Promise<ReturnType<typeof createHttpsServer>> {
  return readFile(join(dataDir, "key.pem"))
    .then((key) =>
      readFile(join(dataDir, "cert.pem")).then((cert) => ({ key, cert })),
    )
    .then(({ key, cert }) => {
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
      return once(proxy, "listening").then(() => proxy);
    });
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

/** The import gives the album its id, so it is only known from the API. */
async function importedAlbumId(
  apiOrigin: string,
  username: string,
  password: string,
  title: string,
): Promise<string> {
  const login = await fetch(`${apiOrigin}${apiLoginPath()}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: apiOrigin },
    body: JSON.stringify({ username, password }),
  });
  const cookie = login.headers.get("set-cookie")?.split(";", 1)[0] ?? "";
  const albums = await fetch(`${apiOrigin}${apiAlbumsPath()}`, {
    headers: { cookie },
  });
  const album = albumSummarySchema
    .array()
    .parse(await albums.json())
    .find((item) => item.title === title);
  if (album === undefined) {
    throw new Error("The fixture album was not imported");
  }
  return album.id;
}

async function main(): Promise<void> {
  const binaryEnv = { ...process.env };
  try {
    await run("ffmpeg", ["-version"], binaryEnv);
    await run("ffprobe", ["-version"], binaryEnv);
    await run("heif-convert", ["--version"], binaryEnv);
    await run("heif-enc", ["--version"], binaryEnv);
  } catch (error) {
    throw new Error("ffmpeg, ffprobe and libheif must be available on PATH", {
      cause: error,
    });
  }

  await rm(dataDir, { recursive: true, force: true });
  await mkdir(dataDir, { recursive: true });

  const factories = createTestDataFactories();
  const album = factories.album({
    title: "Été",
    mediaCount: 4,
  });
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

  // An album follows the dates: here, the order of the names.
  for (const [day, name] of (await readdir(albumDir)).sort().entries()) {
    const date = new Date(Date.UTC(2026, 0, day + 1));
    await utimes(join(albumDir, name), date, date);
  }

  const uploadFixtureDir = join(dataDir, "upload-fixtures");
  await mkdir(uploadFixtureDir, { recursive: true });
  // Uploads come from a plain ASCII path, unlike the imported album.
  await cp(albumDir, uploadFixtureDir, { recursive: true });
  const heicFixture = join(uploadFixtureDir, "photo.heic");
  const movFixture = join(uploadFixtureDir, "video.mov");
  // Takes a few seconds to convert.
  const slowFixture = join(uploadFixtureDir, "slow.mp4");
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
  await run(
    "ffmpeg",
    [
      ...["-hide_banner", "-loglevel", "error", "-y"],
      ...["-f", "lavfi", "-i", "testsrc2=size=3840x2160:rate=30:duration=8"],
      ...["-c:v", "mpeg4", "-q:v", "5", slowFixture],
    ],
    binaryEnv,
  );

  const cliEnv = {
    ...process.env,
    DATA_DIR: dataDir,
    NODE_ENV: "development",
  };
  const usernames = Object.values(browsers).flatMap((username) => [
    username,
    ...Array.from({ length: WEBKIT_RETRIES + 1 }, (_, attempt) =>
      changingUsername(username, attempt),
    ),
  ]);
  const puka = join(repositoryRoot, "apps/api/bin/puka.js");
  for (const username of usernames) {
    await run(
      process.execPath,
      [puka, "user:create", username],
      cliEnv,
      `${password}\n`,
    );
  }
  await run(
    process.execPath,
    [puka, "user:create", ADMIN_USERNAME, "--admin"],
    cliEnv,
    `${password}\n`,
  );
  await run(process.execPath, [puka, "library:import"], cliEnv);

  const apiOrigin = `http://127.0.0.1:${appPort}`;
  let output = "";
  const capture = (chunk: Buffer) => {
    output = `${output}${chunk.toString()}`.slice(-8000);
    if (process.env.PUKAPUK_E2E_DEBUG === "true") {
      process.stderr.write(chunk);
    }
  };
  const server = spawn(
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

  let proxy: ReturnType<typeof createHttpsServer> | undefined;
  const shutdown = async (): Promise<void> => {
    await stopProxy(proxy);
    await stopServer(server);
    await rm(dataDir, { recursive: true, force: true });
  };
  try {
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
    proxy = await startProxy(appPort, proxyPort, dataDir);

    const environment: E2EEnvironment = {
      baseURL: `https://localhost:${proxyPort}`,
      password,
      albumId: await importedAlbumId(
        apiOrigin,
        browsers["Desktop Chromium"],
        password,
        album.title,
      ),
      albumTitle: album.title,
      fixtureDir: uploadFixtureDir,
      heicFixture,
      movFixture,
      slowFixture,
    };
    await writeFile(environmentPath, JSON.stringify(environment), {
      mode: 0o600,
    });
    console.log(`E2E server ready on ${environment.baseURL}`);
  } catch (error) {
    await shutdown();
    throw error;
  }

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => {
      void shutdown().finally(() => process.exit(0));
    });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
