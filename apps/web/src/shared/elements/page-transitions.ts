import {
  isTransitionType,
  type PendingTransition,
  rememberTransition,
  takeTransition,
} from "./pending-transition";

const SHARED_NAME = "shared-media";

document.addEventListener("click", (event) => {
  const link =
    event.target instanceof Element
      ? event.target.closest<HTMLAnchorElement>("a[data-transition]")
      : null;
  const pending = link === null ? null : transitionOf(link);
  if (pending !== null) {
    rememberTransition(pending);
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
  rememberTransition(pending);
  const destination = event.activation?.entry.url ?? null;
  animate(event.viewTransition, pending, destination);
});

window.addEventListener("pagereveal", (event) => {
  const pending = takeTransition();
  if (event.viewTransition !== null && pending !== null) {
    animate(event.viewTransition, pending, pending.from);
  }
});

function transitionOf(link: HTMLAnchorElement): PendingTransition | null {
  const { transition: type, transitionKey: key = null } = link.dataset;
  return isTransitionType(type) ? { type, key, from: location.href } : null;
}

/** The browser's back button moves the picture as the one of the page does. */
function goingBack(): PendingTransition | null {
  const link = document.querySelector<HTMLAnchorElement>(
    'a[data-transition="close"]',
  );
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
): void {
  transition.types.add(type);
  const element = key === null ? undefined : sharedElement(key, otherPage);
  if (element === undefined || !isNearScreen(element)) {
    return;
  }
  element.style.viewTransitionName = SHARED_NAME;
  const release = (): void => {
    element.style.viewTransitionName = "";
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

/** A picture may come from just outside the screen, but not from far away. */
function isNearScreen(element: Element): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > -window.innerHeight && top < 2 * window.innerHeight;
}
