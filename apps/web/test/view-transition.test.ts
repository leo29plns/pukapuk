import { afterEach, describe, expect, it, vi } from "vitest";

import { runViewTransition } from "../src/shared/elements/view-transition.js";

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
