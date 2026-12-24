import {
  isTransitionType,
  type PendingTransition,
  rememberTransition,
  takeTransition,
} from "./pending-transition";

const SHARED_NAME = "shared-media";

let clicked: HTMLElement | undefined;

document.addEventListener("click", (event) => {
  const link =
    event.target instanceof Element
      ? event.target.closest<HTMLAnchorElement>("a[data-transition]")
      : null;
  const type = link?.dataset.transition;
  if (link !== null && isTransitionType(type)) {
    clicked = link;
    rememberTransition({ type, key: link.dataset.transitionKey ?? null });
  }
});

window.addEventListener("pageswap", (event) => {
  const pending = takeTransition() ?? leavingHero();
  if (event.viewTransition === null || pending === null) {
    return;
  }
  rememberTransition(pending);
  event.viewTransition.types.add(pending.type);
  nameSharedElement(pending.key, event.viewTransition);
});

window.addEventListener("pagereveal", (event) => {
  const pending = takeTransition();
  if (event.viewTransition !== null && pending !== null) {
    event.viewTransition.types.add(pending.type);
    nameSharedElement(pending.key, event.viewTransition);
  }
});

/** Leaving a page through the history shrinks its main media back in place. */
function leavingHero(): PendingTransition | null {
  const hero = document.querySelector<HTMLElement>("[data-transition-hero]");
  return hero === null
    ? null
    : { type: "close", key: hero.dataset.transitionKey ?? null };
}

/** The name is only set during the change: naming every tile would be slow. */
function nameSharedElement(
  key: string | null,
  transition: ViewTransition,
): void {
  if (key === null) {
    return;
  }
  const element =
    clicked?.dataset.transitionKey === key
      ? clicked
      : document.querySelector<HTMLElement>(
          `[data-transition-key="${CSS.escape(key)}"]`,
        );
  if (element === null || !isOnScreen(element)) {
    return;
  }
  element.style.viewTransitionName = SHARED_NAME;
  const release = (): void => {
    element.style.viewTransitionName = "";
  };
  transition.finished.then(release, release);
}

function isOnScreen(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight;
}
