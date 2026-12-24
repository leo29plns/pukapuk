import {
  clearStoredTransitionType,
  storedTransitionType,
  storeTransitionType,
} from "./view-transition-store";

document.addEventListener("click", (event) => {
  if (
    !(event instanceof MouseEvent) ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  ) {
    return;
  }
  const link = event.target.closest<HTMLAnchorElement>("a[data-transition]");
  if (
    link === null ||
    link.origin !== window.location.origin ||
    link.hasAttribute("download") ||
    (link.target !== "" && link.target !== "_self")
  ) {
    return;
  }
  storeTransitionType(link.dataset.transition);
});

window.addEventListener("pageswap", (event) => {
  if (event.viewTransition === null) {
    clearStoredTransitionType();
    return;
  }
  const type = storedTransitionType();
  if (type !== null) {
    event.viewTransition.types.add(type);
  }
});

window.addEventListener("pagereveal", (event) => {
  const type = storedTransitionType();
  if (type !== null && event.viewTransition !== null) {
    event.viewTransition.types.add(type);
  }
  clearStoredTransitionType();
});
