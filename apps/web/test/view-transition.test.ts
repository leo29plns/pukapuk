import { afterEach, describe, expect, it, vi } from "vitest";

import { runViewTransition } from "../src/shared/elements/view-transition.js";
import {
  clearStoredTransitionType,
  storedTransitionType,
  storeTransitionType,
} from "../src/shared/elements/view-transition-store.js";

describe("same-document view transitions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("updates directly when reduced motion is requested", async () => {
    const callback = vi.fn();
    vi.stubGlobal("document", {});
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: true }),
    });
    await runViewTransition(callback, "control");
    expect(callback).toHaveBeenCalledOnce();
  });

  it("uses the native API and adds the requested type", async () => {
    const callback = vi.fn();
    const types = new Set<string>();
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      return { types, updateCallbackDone: Promise.resolve() };
    });
    vi.stubGlobal("document", { startViewTransition });
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
    });
    await runViewTransition(callback, "theme");
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledOnce();
    expect(types).toContain("theme");
  });
});

describe("cross-document transition type store", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubSessionStorage() {
    const values = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    });
    return values;
  }

  it("stores known types only", () => {
    const values = stubSessionStorage();
    storeTransitionType("media-next");
    storeTransitionType("unknown-type");
    storeTransitionType(undefined);
    expect(storedTransitionType()).toBe("media-next");
    expect(values.size).toBe(1);
  });

  it("reads and clears the stored type", () => {
    stubSessionStorage();
    expect(storedTransitionType()).toBeNull();
    storeTransitionType("media-previous");
    expect(storedTransitionType()).toBe("media-previous");
    clearStoredTransitionType();
    expect(storedTransitionType()).toBeNull();
  });

  it("ignores unavailable session storage", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    });
    expect(storedTransitionType()).toBeNull();
    expect(() => storeTransitionType("media-next")).not.toThrow();
    expect(() => clearStoredTransitionType()).not.toThrow();
  });
});
