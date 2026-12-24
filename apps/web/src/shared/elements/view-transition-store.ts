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

export function storeTransitionType(type: string | undefined): void {
  if (type === undefined || !transitionTypes.has(type)) {
    return;
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, type);
  } catch {}
}

export function storedTransitionType(): string | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    return value !== null && transitionTypes.has(value) ? value : null;
  } catch {
    return null;
  }
}

export function clearStoredTransitionType(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}
