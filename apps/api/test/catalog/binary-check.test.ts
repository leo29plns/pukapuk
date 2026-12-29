import { Logger } from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BinaryCheckService } from "../../src/catalog/infrastructure/processing/binary-check.service.js";
import { BinaryRunner } from "../../src/catalog/infrastructure/processing/binary-runner.js";

describe("BinaryCheckService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("warns for every missing binary", async () => {
    const runner = {
      run: () => Promise.reject(new Error("not found")),
    } as unknown as BinaryRunner;
    const warn = vi
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => {});
    const service = new BinaryCheckService(runner);

    await service.onApplicationBootstrap();

    expect(warn).toHaveBeenCalledTimes(3);
    expect(warn.mock.calls.map((call) => String(call[0])).join(" ")).toContain(
      "heif-convert",
    );
  });

  it("stays quiet when every binary is available", async () => {
    const runner = {
      run: () => Promise.resolve("version"),
    } as unknown as BinaryRunner;
    const warn = vi
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => {});
    const service = new BinaryCheckService(runner);

    await service.onApplicationBootstrap();

    expect(warn).not.toHaveBeenCalled();
  });
});
