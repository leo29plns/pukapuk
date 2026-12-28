import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from "@nestjs/common";

import { BinaryRunner } from "./binary-runner.js";

const REQUIRED_BINARIES: readonly [string, string[]][] = [
  ["ffmpeg", ["-version"]],
  ["ffprobe", ["-version"]],
  ["heif-convert", ["--version"]],
];

@Injectable()
export class BinaryCheckService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BinaryCheckService.name);

  constructor(private readonly binaries: BinaryRunner) {}

  async onApplicationBootstrap(): Promise<void> {
    await Promise.all(
      REQUIRED_BINARIES.map(async ([file, args]) => {
        try {
          await this.binaries.run(file, args);
        } catch {
          this.logger.warn(
            `${file} is not available on PATH: HEIC and video processing will fail. Install ffmpeg and libheif (brew install ffmpeg libheif on macOS).`,
          );
        }
      }),
    );
  }
}
