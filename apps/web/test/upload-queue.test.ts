import { describe, expect, it, vi } from "vitest";

import {
  type UploadFailure,
  UploadQueue,
} from "../src/features/catalog/lib/upload-queue";

/** Queue whose requests end when the test says so. */
function controlledQueue() {
  const requests = new Map<
    string,
    PromiseWithResolvers<{ duplicate: boolean }>
  >();
  const cancel = vi.fn();
  const queue = new UploadQueue<string>({
    send: (file, onProgress) => {
      const request = Promise.withResolvers<{ duplicate: boolean }>();
      requests.set(file, request);
      onProgress(0.5);
      return {
        result: request.promise,
        cancel: () => {
          cancel(file);
          request.reject(new Error("aborted"));
        },
      };
    },
    failureOf: (error) => (error as Error).message as UploadFailure,
    onChange: () => undefined,
  });
  const states = () => queue.items.map(({ state }) => state.status);
  return { queue, requests, cancel, states };
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

describe("upload queue", () => {
  it("sends two files at a time, in order", async () => {
    const { queue, requests, states } = controlledQueue();
    queue.add(["a", "b", "c"]);
    expect(states()).toEqual(["sending", "sending", "pending"]);
    expect(queue.items[0]?.state).toEqual({ status: "sending", progress: 0.5 });

    requests.get("a")?.resolve({ duplicate: false });
    await settled();
    expect(states()).toEqual(["added", "sending", "sending"]);

    requests.get("b")?.resolve({ duplicate: true });
    requests.get("c")?.resolve({ duplicate: false });
    await settled();
    expect(states()).toEqual(["added", "duplicate", "added"]);
    expect(queue.busy).toBe(false);
  });

  it("goes on after a failure and retries only that file", async () => {
    const { queue, requests, states } = controlledQueue();
    queue.add(["a", "b"]);
    requests.get("a")?.reject(new Error("unavailable"));
    requests.get("b")?.resolve({ duplicate: false });
    await settled();
    expect(states()).toEqual(["failed", "added"]);

    const [failed] = queue.items;
    if (failed !== undefined) {
      queue.retry(failed);
    }
    requests.get("a")?.resolve({ duplicate: false });
    await settled();
    expect(states()).toEqual(["added", "added"]);
  });

  it("cancels what is being sent and what waits, not what is done", async () => {
    const { queue, requests, cancel, states } = controlledQueue();
    queue.add(["a", "b", "c", "d"]);
    requests.get("a")?.resolve({ duplicate: false });
    await settled();
    queue.cancel();
    await settled();
    expect(states()).toEqual(["added", "cancelled", "cancelled", "cancelled"]);
    expect(cancel.mock.calls).toEqual([["b"], ["c"]]);
    expect(requests.has("d")).toBe(false);
  });
});
