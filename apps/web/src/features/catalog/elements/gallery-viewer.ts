import { ConnectedElement } from "../../../shared/elements/connected-element";
import {
  isTransitionType,
  rememberTransition,
} from "../../../shared/elements/pending-transition";
import {
  cameFromCollection,
  type Point,
  swipeDirection,
} from "../lib/navigation";

const ORIGIN_KEY = "pukapuk:viewer-origin";

/** Height of the native controls at the bottom of a video, in CSS pixels. */
const VIDEO_CONTROLS_HEIGHT = 56;

/**
 * Adds swipes, keyboard and hidden controls to the viewer. Moving between media
 * replaces the history entry, so going back always returns to the album.
 */
class GalleryViewerElement extends ConnectedElement {
  private start: Point | undefined;

  protected connect(signal: AbortSignal): void {
    const stage = this.find<HTMLElement>("[data-viewer-stage]");
    const canGoBack = this.rememberOrigin();

    stage.addEventListener("pointerdown", (event) => this.press(event), {
      signal,
    });
    stage.addEventListener("pointermove", (event) => this.drag(stage, event), {
      signal,
    });
    stage.addEventListener("pointerup", (event) => this.release(stage, event), {
      signal,
    });
    stage.addEventListener("pointercancel", () => this.reset(stage), {
      signal,
    });
    this.addEventListener(
      "click",
      (event) => {
        if (isPlainClick(event) && event.target instanceof Element) {
          this.follow(event, event.target, canGoBack);
        }
      },
      { signal },
    );
    document.addEventListener("keydown", (event) => this.onKey(event), {
      signal,
    });
    this.centerFilmstrip();
  }

  private centerFilmstrip(): void {
    const strip = this.find<HTMLElement>("[data-viewer-strip]");
    const current = strip.querySelector<HTMLElement>("[aria-current]");
    if (current !== null) {
      strip.scrollLeft =
        current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
    }
  }

  private rememberOrigin(): boolean {
    const path = this.dataset.collectionPath ?? "/";
    try {
      if (cameFromCollection(path, document.referrer, location.origin)) {
        sessionStorage.setItem(ORIGIN_KEY, path);
        return true;
      }
      const isNeighbor = document.referrer.startsWith(
        `${location.origin}${path}/`,
      );
      if (isNeighbor && sessionStorage.getItem(ORIGIN_KEY) === path) {
        return true;
      }
      sessionStorage.removeItem(ORIGIN_KEY);
    } catch {
      // Without storage, the back button is a plain link to the album.
    }
    return false;
  }

  private follow(event: Event, target: Element, canGoBack: boolean): void {
    if (target.closest("[data-viewer-back]") !== null && canGoBack) {
      event.preventDefault();
      history.back();
      return;
    }
    const link = target.closest<HTMLAnchorElement>("[data-viewer-link]");
    if (link !== null) {
      event.preventDefault();
      this.open(link);
    }
  }

  private open(link: HTMLAnchorElement): void {
    const type = link.dataset.transition;
    if (isTransitionType(type)) {
      rememberTransition({ type, key: null, from: location.href });
    }
    location.replace(link.href);
  }

  private press(event: PointerEvent): void {
    const zoomed = (window.visualViewport?.scale ?? 1) > 1;
    if (event.isPrimary && !zoomed && !isOnVideoControls(event)) {
      this.start = { x: event.clientX, y: event.clientY };
    }
  }

  private drag(stage: HTMLElement, event: PointerEvent): void {
    if (this.start === undefined || event.pointerType === "mouse") {
      return;
    }
    const direction = swipeDirection(
      this.start,
      { x: event.clientX, y: event.clientY },
      10,
    );
    if (direction !== null) {
      stage.style.setProperty("--settle", "0s");
      const offset = event.clientX - this.start.x;
      const resistance = this.link(direction) === null ? 0.25 : 1;
      stage.style.setProperty("--drag", `${offset * resistance}px`);
    }
  }

  private release(stage: HTMLElement, event: PointerEvent): void {
    if (this.start === undefined) {
      return;
    }
    const end = { x: event.clientX, y: event.clientY };
    const direction = swipeDirection(this.start, end);
    const isTap = Math.hypot(end.x - this.start.x, end.y - this.start.y) < 10;
    const link = direction === null ? null : this.link(direction);
    this.start = undefined;
    if (link !== null) {
      this.open(link);
      return;
    }
    this.reset(stage);
    if (isTap) {
      this.toggleAttribute("data-immersive");
    }
  }

  private reset(stage: HTMLElement): void {
    this.start = undefined;
    stage.style.removeProperty("--settle");
    stage.style.removeProperty("--drag");
  }

  private onKey(event: KeyboardEvent): void {
    const inVideo = event.target instanceof HTMLVideoElement;
    if (document.querySelector("dialog[open]") !== null || inVideo) {
      return;
    }
    if (event.key === "Escape") {
      this.find<HTMLElement>("[data-viewer-back]").click();
    } else if (event.key === "ArrowLeft") {
      this.link("previous")?.click();
    } else if (event.key === "ArrowRight") {
      this.link("next")?.click();
    }
  }

  private link(direction: "previous" | "next"): HTMLAnchorElement | null {
    return this.querySelector(`[data-transition="${direction}"]`);
  }
}

function isPlainClick(event: MouseEvent): boolean {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

function isOnVideoControls(event: PointerEvent): boolean {
  return (
    event.target instanceof HTMLVideoElement &&
    event.clientY >
      event.target.getBoundingClientRect().bottom - VIDEO_CONTROLS_HEIGHT
  );
}

customElements.define("gallery-viewer", GalleryViewerElement);
