import { execFile } from "node:child_process";

import { Injectable } from "@nestjs/common";

/** Runs a program without a shell and rejects with what it wrote on stderr. */
@Injectable()
export class BinaryRunner {
  run(file: string, args: string[], signal?: AbortSignal): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(
        file,
        args,
        { maxBuffer: 4 * 1024 * 1024, ...(signal && { signal }) },
        (error, stdout, stderr) => {
          if (error === null) {
            resolve(stdout);
            return;
          }
          reject(
            new Error(`${file} failed: ${stderr.trim() || error.message}`, {
              cause: error,
            }),
          );
        },
      );
    });
  }
}
