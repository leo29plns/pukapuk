import { storeTransitionType } from "../../../shared/elements/view-transition-store";
import {
  isWithinVideoControls,
  type Point,
  sameOriginReferrerPath,
  swipeDirection,
  viewerComesFromAlbum,
} from "./viewer-utils";

const ALBUM_STORAGE_KEY = "pukapuk:viewer-album";

class GalleryViewerElement extends HTMLElement {
  private abort: AbortController | undefined;
  private start: Point | undefined;
  private fromAlbum = false;

  connectedCallback(): void {
    this.abort = new AbortController();
    const signal = this.abort.signal;
    this.fromAlbum = this.detectAlbumOrigin();
    document.addEventListener("keydown", (event) => this.onKeydown(event), {
      signal,
    });
    this.addEventListener(
      "pointerdown",
      (event) => {
        if (
          event.isPrimary &&
          !this.isInteractive(event.target) &&
          !this.isOnVideoControls(event.target, event)
        ) {
          this.start = { x: event.clientX, y: event.clientY };
        }
      },
      { signal },
    );
    this.addEventListener(
      "pointerup",
      (event) => {
        if (
          this.start === undefined ||
          this.isInteractive(event.target) ||
          this.isOnVideoControls(event.target, event)
        ) {
          return;
        }
        const direction = swipeDirection(this.start, {
          x: event.clientX,
          y: event.clientY,
        });
        this.start = undefined;
        if (direction === null) {
          this.dataset.controlsHidden = String(
            this.dataset.controlsHidden !== "true",
          );
        } else {
          this.navigate(direction);
        }
      },
      { signal },
    );
    this.addEventListener(
      "pointercancel",
      () => {
        this.start = undefined;
      },
      { signal },
    );
    this.addEventListener(
      "click",
      (event) => {
        if (!(event.target instanceof Element)) {
          return;
        }
        const back =
          event.target.closest<HTMLAnchorElement>("[data-viewer-back]");
        if (back !== null && this.fromAlbum) {
          event.preventDefault();
          this.clearAlbumOrigin();
          history.back();
          return;
        }
        const link = event.target.closest<HTMLAnchorElement>(
          "[data-viewer-previous], [data-viewer-next], [data-viewer-thumb]",
        );
        if (link === null) {
          return;
        }
        event.preventDefault();
        location.replace(link.href);
      },
      { signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }

  private detectAlbumOrigin(): boolean {
    const albumPath = this.dataset.albumPath;
    if (albumPath === undefined) {
      return false;
    }
    const referrerPath = sameOriginReferrerPath(
      document.referrer,
      location.origin,
    );
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem(ALBUM_STORAGE_KEY);
    } catch {}
    const fromAlbum = viewerComesFromAlbum(albumPath, referrerPath, stored);
    try {
      if (fromAlbum) {
        sessionStorage.setItem(ALBUM_STORAGE_KEY, albumPath);
      } else {
        sessionStorage.removeItem(ALBUM_STORAGE_KEY);
      }
    } catch {}
    return fromAlbum;
  }

  private clearAlbumOrigin(): void {
    try {
      sessionStorage.removeItem(ALBUM_STORAGE_KEY);
    } catch {}
  }

  private isInteractive(target: EventTarget | null): boolean {
    return (
      target instanceof Element &&
      target.closest(
        "a, button, input, textarea, select, dialog, [contenteditable=true], [popover]",
      ) !== null
    );
  }

  private isOnVideoControls(
    target: EventTarget | null,
    event: PointerEvent,
  ): boolean {
    if (!(target instanceof Element)) {
      return false;
    }
    const video = target.closest("video");
    if (video === null) {
      return false;
    }
    return isWithinVideoControls(
      video.getBoundingClientRect().bottom,
      event.clientY,
    );
  }

  private onKeydown(event: KeyboardEvent): void {
    if (document.querySelector("dialog[open]") !== null) {
      return;
    }
    if (event.key === "Escape") {
      this.querySelector<HTMLAnchorElement>("[data-viewer-back]")?.click();
      return;
    }
    if (this.isInteractive(event.target)) {
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.navigate("previous");
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      this.navigate("next");
    }
  }

  private navigate(direction: "previous" | "next"): void {
    const selector =
      direction === "previous"
        ? "[data-viewer-previous]"
        : "[data-viewer-next]";
    const link = this.querySelector<HTMLAnchorElement>(selector);
    if (link === null) {
      return;
    }
    storeTransitionType(link.dataset.transition);
    location.replace(link.href);
  }
}

if (customElements.get("gallery-viewer") === undefined) {
  customElements.define("gallery-viewer", GalleryViewerElement);
}
