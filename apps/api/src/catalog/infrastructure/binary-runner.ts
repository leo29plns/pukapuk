import { execFile } from "node:child_process";

import { Injectable } from "@nestjs/common";

@Injectable()
export class BinaryRunner {
  run(file: string, args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(
        file,
        args,
        {
          shell: false,
          windowsHide: true,
          encoding: "utf8",
          maxBuffer: 4 * 1024 * 1024,
        },
        (error, stdout, stderr) => {
          if (error !== null) {
            reject(
              new Error(`${file} failed: ${stderr.trim() || error.message}`, {
                cause: error,
              }),
            );
            return;
          }
          resolve(stdout);
        },
      );
    });
  }
}
