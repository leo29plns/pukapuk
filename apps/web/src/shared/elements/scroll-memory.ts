const STORAGE_KEY = "pukapuk:scroll";

/**
 * Browsers find the scroll position of a page again when going back, but not
 * the one of an element inside it. Has to run before the first frame.
 */
export function keepScroll(): void {
  const scroller = document.querySelector("[data-keeps-scroll]");
  if (scroller === null) {
    return;
  }
  const [entry] = performance.getEntriesByType("navigation");
  if (
    entry instanceof PerformanceNavigationTiming &&
    entry.type === "back_forward"
  ) {
    scroller.scrollTop = scrollOf(location.pathname);
  }
  window.addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([location.pathname, scroller.scrollTop]),
      );
    } catch {
      // Without storage, the page opens at its top.
    }
  });
}

function scrollOf(path: string): number {
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) ?? "null",
    );
    if (Array.isArray(stored) && stored[0] === path) {
      return Number(stored[1]) || 0;
    }
  } catch {
    // Same as an absent value.
  }
  return 0;
}
