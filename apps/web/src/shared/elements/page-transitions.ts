import {
  isTransitionType,
  type PendingTransition,
  rememberTransition,
  type SharedShape,
  takeTransition,
} from "./pending-transition";
import {
  keepScroll,
  rememberLastSeen,
  takeLastSeen,
  takeOverScroll,
} from "./scroll-memory";

const SHARED_NAME = "shared-media";

keepScroll();
showLastSeen();

// Kept in memory, a page does not run again.
window.addEventListener("pageshow", ({ persisted }) => {
  if (persisted) {
    showLastSeen();
  }
});

// Whatever the way back: this button, the one of the browser or a gesture.
window.addEventListener("pagehide", () => {
  const link = closeLink();
  const key = link?.dataset.transitionKey;
  if (link !== null && key !== undefined) {
    rememberLastSeen(link.pathname, key);
  }
});

document.addEventListener("click", (event) => {
  const link =
    event.target instanceof Element
      ? event.target.closest<HTMLAnchorElement>("a[data-transition]")
      : null;
  const pending = link === null ? null : transitionOf(link);
  if (pending !== null) {
    rememberTransition(pending);
    if (pending.type === "open") {
      takeOverScroll();
    }
  }
  if (
    link?.hasAttribute("data-history-back") &&
    !event.defaultPrevented &&
    !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) &&
    history.length > 1 &&
    cameFrom(link.href)
  ) {
    event.preventDefault();
    history.back();
  }
});

/**
 * Tells whether the previous page shows the same thing as a link. Only the end
 * of the address counts: a photo is both in its album and in the favorites.
 */
function cameFrom(href: string): boolean {
  if (!URL.canParse(document.referrer)) {
    return false;
  }
  const previous = new URL(document.referrer);
  const target = new URL(href);
  return (
    previous.origin === target.origin &&
    previous.pathname.split("/").at(-1) === target.pathname.split("/").at(-1)
  );
}

window.addEventListener("pageswap", (event) => {
  const pending =
    takeTransition() ??
    (event.activation?.navigationType === "traverse" ? goingBack() : null);
  if (event.viewTransition === null || pending === null) {
    return;
  }
  const destination = event.activation?.entry.url ?? null;
  const element = animate(event.viewTransition, pending, destination);
  rememberTransition({ ...pending, shape: element && shapeOf(element) });
});

window.addEventListener("pagereveal", (event) => {
  const pending = takeTransition();
  if (event.viewTransition === null || pending === null) {
    return;
  }
  if (pending.type === "close" && pending.key !== null) {
    bringBack(sharedElement(pending.key, pending.from));
  }
  const element = animate(event.viewTransition, pending, pending.from);
  if (element !== undefined && pending.shape !== undefined) {
    morph(event.viewTransition, pending.shape, element);
  }
});

function transitionOf(link: HTMLAnchorElement): PendingTransition | null {
  const { transition: type, transitionKey: key = null } = link.dataset;
  return isTransitionType(type) ? { type, key, from: location.href } : null;
}

function closeLink(): HTMLAnchorElement | null {
  return document.querySelector('a[data-transition="close"]');
}

/** The browser's back button moves the picture as the one of the page does. */
function goingBack(): PendingTransition | null {
  const link = closeLink();
  return link === null ? null : transitionOf(link);
}

/**
 * Pairs the picture shown on both pages. It only has a name during the change:
 * naming every tile would be slow.
 */
function animate(
  transition: ViewTransition,
  { type, key }: PendingTransition,
  otherPage: string | null,
): HTMLElement | undefined {
  transition.types.add(type);
  const element = key === null ? undefined : sharedElement(key, otherPage);
  if (element === undefined || !isNearScreen(element)) {
    return undefined;
  }
  element.style.viewTransitionName = SHARED_NAME;
  const release = (): void => {
    element.style.viewTransitionName = "";
  };
  transition.finished.then(release, release);
  return element;
}

function shapeOf(element: HTMLElement): SharedShape {
  const picture = element.matches("img")
    ? (element as HTMLImageElement)
    : element.querySelector("img");
  const isCropped =
    picture !== null &&
    !isStill(element) &&
    getComputedStyle(picture).objectFit === "cover";
  return {
    radius: getComputedStyle(element).borderRadius,
    cropped: isCropped ? picture.currentSrc || picture.src : null,
  };
}

/** A map shows more when it grows: its content keeps its size. */
function isStill(element: HTMLElement): boolean {
  return element.hasAttribute("data-transition-still");
}

/** Goes from one shape to the other; the stylesheet does the rest by type. */
function morph(
  transition: ViewTransition,
  from: SharedShape,
  element: HTMLElement,
): void {
  const root = document.documentElement;
  const to = shapeOf(element);
  if (isStill(element)) {
    transition.types.add("still");
  } else if (from.cropped !== null && to.cropped !== null) {
    transition.types.add("cropped");
    root.style.setProperty(
      "--shared-picture",
      `url(${JSON.stringify(from.cropped)})`,
    );
  } else {
    transition.types.add("whole");
  }
  transition.ready.then(
    () => {
      const group = `::view-transition-group(${SHARED_NAME})`;
      const { animationDuration, animationTimingFunction } = getComputedStyle(
        root,
        group,
      );
      root.animate(
        { borderRadius: [from.radius, to.radius] },
        {
          duration: Number.parseFloat(animationDuration) * 1000,
          easing: animationTimingFunction,
          fill: "both",
          pseudoElement: `::view-transition-image-pair(${SHARED_NAME})`,
        },
      );
    },
    () => undefined,
  );
  const release = (): void => {
    root.style.removeProperty("--shared-picture");
  };
  transition.finished.then(release, release);
}

/** Two albums can have the same cover: prefers the link to the other page. */
function sharedElement(
  key: string,
  otherPage: string | null,
): HTMLElement | undefined {
  const candidates = [
    ...document.querySelectorAll<HTMLElement>(
      `[data-transition-target="${CSS.escape(key)}"]`,
    ),
  ];
  return (
    candidates.find((element) => element.closest("a")?.href === otherPage) ??
    candidates[0]
  );
}

/** Opens an album where the viewer left it, before its first frame. */
function showLastSeen(): void {
  const key = takeLastSeen(location.pathname);
  if (key !== null) {
    bringBack(sharedElement(key, null));
  }
}

/**
 * The page left may show another picture than the one it opened with, after a
 * few swipes: the page entered goes to it, as its own scroll position is that
 * of the first one.
 */
function bringBack(element: HTMLElement | undefined): void {
  if (element === undefined) {
    return;
  }
  const { top, bottom, height } = element.getBoundingClientRect();
  const visible = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
  if (visible < height / 2) {
    takeOverScroll();
    element.scrollIntoView({ block: "center", behavior: "instant" });
  }
  // Those waiting for a scroll would appear one by one during the change.
  for (const image of document.querySelectorAll<HTMLImageElement>(
    'img[loading="lazy"]',
  )) {
    if (isNearScreen(image)) {
      image.loading = "eager";
      image.decoding = "sync";
    }
  }
}

/** A picture may come from just outside the screen, but not from far away. */
function isNearScreen(element: Element): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > -window.innerHeight && top < 2 * window.innerHeight;
}
