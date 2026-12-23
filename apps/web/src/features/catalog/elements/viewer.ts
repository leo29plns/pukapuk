import { type Point, swipeDirection } from "./viewer-utils";

class GalleryViewerElement extends HTMLElement {
  private abort: AbortController | undefined;
  private start: Point | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    const signal = this.abort.signal;
    document.addEventListener("keydown", (event) => this.onKeydown(event), {
      signal,
    });
    this.addEventListener(
      "pointerdown",
      (event) => {
        if (event.isPrimary && !this.isInteractive(event.target)) {
          this.start = { x: event.clientX, y: event.clientY };
        }
      },
      { signal },
    );
    this.addEventListener(
      "pointerup",
      (event) => {
        if (this.start === undefined || this.isInteractive(event.target)) {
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
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }

  private isInteractive(target: EventTarget | null): boolean {
    return (
      target instanceof Element &&
      target.closest(
        "a, button, input, textarea, select, video, dialog, [contenteditable=true], [popover]",
      ) !== null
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
    this.querySelector<HTMLAnchorElement>(selector)?.click();
  }
}

if (customElements.get("gallery-viewer") === undefined) {
  customElements.define("gallery-viewer", GalleryViewerElement);
}
