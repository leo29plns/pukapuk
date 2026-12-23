const STORAGE_KEY = "pukapuk:view-transition";
const transitionTypes = new Set([
  "album-open",
  "album-close",
  "media-open",
  "media-previous",
  "media-next",
  "reels-open",
  "reels-close",
]);

function storedType(): string | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    return value !== null && transitionTypes.has(value) ? value : null;
  } catch {
    return null;
  }
}

function clearStoredType(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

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
  const type = link?.dataset.transition;
  if (
    link === null ||
    link === undefined ||
    type === undefined ||
    !transitionTypes.has(type) ||
    link.origin !== window.location.origin ||
    link.hasAttribute("download") ||
    (link.target !== "" && link.target !== "_self")
  ) {
    return;
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, type);
  } catch {}
});

window.addEventListener("pageswap", (event) => {
  if (event.viewTransition === null) {
    clearStoredType();
    return;
  }
  const type = storedType();
  if (type !== null) {
    event.viewTransition.types.add(type);
  }
});

window.addEventListener("pagereveal", (event) => {
  const type = storedType();
  if (type !== null && event.viewTransition !== null) {
    event.viewTransition.types.add(type);
  }
  clearStoredType();
});
