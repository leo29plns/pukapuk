import { describe, expect, it } from "vitest";

import { MediaProcessingQueue } from "../../src/catalog/application/processing/media-processing-queue.js";

describe("MediaProcessingQueue", () => {
  it("runs one operation at a time and continues after a failure", async () => {
    const queue = new MediaProcessingQueue();
    const events: string[] = [];
    let releaseGate: () => void = () => {
      throw new Error("The gate is not initialized");
    };
    const gate = new Promise<void>((resolve) => {
      releaseGate = resolve;
    });

    const first = queue.run(async () => {
      events.push("first:start");
      await gate;
      events.push("first:end");
    });
    const second = queue.run(async () => {
      events.push("second:start");
    });
    await Promise.resolve();
    expect(events).toEqual(["first:start"]);
    releaseGate();
    await Promise.all([first, second]);
    expect(events).toEqual(["first:start", "first:end", "second:start"]);

    await expect(
      queue.run(() => Promise.reject(new Error("failed"))),
    ).rejects.toThrow("failed");
    await expect(queue.run(() => Promise.resolve("ready"))).resolves.toBe(
      "ready",
    );
  });
});
