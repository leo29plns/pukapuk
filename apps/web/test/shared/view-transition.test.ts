import { afterEach, describe, expect, it, vi } from "vitest";
import {
  rememberTransition,
  takeTransition,
} from "../../src/shared/elements/pending-transition";
import { runViewTransition } from "../../src/shared/elements/view-transition.js";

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

describe("cross-document transition hand-over", () => {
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

  it("hands a transition over once", () => {
    stubSessionStorage();
    expect(takeTransition()).toBeNull();
    rememberTransition({ type: "open", key: "1", from: "/" });
    expect(takeTransition()).toEqual({ type: "open", key: "1", from: "/" });
    expect(takeTransition()).toBeNull();
  });

  it("hands over the shape of the element, unless it is not one", () => {
    stubSessionStorage();
    const pending = { type: "close", key: "1", from: "/" } as const;
    const shape = { radius: "12px", cropped: "/a.webp" };
    rememberTransition({ ...pending, shape });
    expect(takeTransition()?.shape).toEqual(shape);
    rememberTransition({ ...pending, shape: { radius: 1 } as never });
    expect(takeTransition()?.shape).toBeUndefined();
  });

  it("ignores an unexpected stored value", () => {
    const values = stubSessionStorage();
    values.set("pukapuk:transition", "not json");
    expect(takeTransition()).toBeNull();
    values.set(
      "pukapuk:transition",
      '{"type":"unknown","key":null,"from":"/"}',
    );
    expect(takeTransition()).toBeNull();
  });

  it("does without session storage", () => {
    const denied = () => {
      throw new Error("denied");
    };
    vi.stubGlobal("sessionStorage", {
      getItem: denied,
      setItem: denied,
      removeItem: denied,
    });
    expect(() =>
      rememberTransition({ type: "open", key: null, from: "/" }),
    ).not.toThrow();
    expect(takeTransition()).toBeNull();
  });
});
