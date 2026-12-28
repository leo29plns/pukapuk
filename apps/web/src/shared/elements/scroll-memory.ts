const STORAGE_KEY = "pukapuk:scroll";
const LAST_SEEN_KEY = "pukapuk:last-seen";

/**
 * Browsers find the scroll position of a page again when going back, but not
 * the one of an element inside it, nor the one of a page that took this over.
 * Has to run before the first frame.
 */
export function keepScroll(): void {
  const element = document.querySelector("[data-keeps-scroll]");
  if (element === null ? isTakenOver() : isGoingBack()) {
    const top = scrollOf(location.pathname);
    (element ?? window).scrollTo({ top, behavior: "instant" });
  }
  window.addEventListener("pagehide", () => {
    if (element !== null || isTakenOver()) {
      remember(location.pathname, element?.scrollTop ?? window.scrollY);
    }
  });
}

/**
 * From now on, the browser leaves the scroll position of this page alone. It
 * must know before the page is left: Safari on iOS restores the position on its
 * own side, and would move the page again after a script did.
 */
export function takeOverScroll(): void {
  history.scrollRestoration = "manual";
}

/** The browser keeps this with the page in the history. */
function isTakenOver(): boolean {
  return history.scrollRestoration === "manual";
}

function isGoingBack(): boolean {
  const [entry] = performance.getEntriesByType("navigation");
  return (
    entry instanceof PerformanceNavigationTiming &&
    entry.type === "back_forward"
  );
}

function positions(): Record<string, unknown> {
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) ?? "null",
    );
    return typeof stored === "object" && stored !== null ? { ...stored } : {};
  } catch {
    return {};
  }
}

function scrollOf(path: string): number {
  return Number(positions()[path]) || 0;
}

function remember(path: string, top: number): void {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...positions(), [path]: top }),
    );
  } catch {
    // Without storage, the page opens at its top.
  }
}

/** Notes what the page left showed, for the page it was opened from. */
export function rememberLastSeen(path: string, key: string): void {
  try {
    sessionStorage.setItem(LAST_SEEN_KEY, JSON.stringify([path, key]));
  } catch {
    // Without storage, the page opens where it was left.
  }
}

/** Returns what was last seen from this page, once. */
export function takeLastSeen(path: string): string | null {
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(LAST_SEEN_KEY) ?? "null",
    );
    if (
      Array.isArray(stored) &&
      stored[0] === path &&
      typeof stored[1] === "string"
    ) {
      sessionStorage.removeItem(LAST_SEEN_KEY);
      return stored[1];
    }
  } catch {
    // Same as an absent value.
  }
  return null;
}
