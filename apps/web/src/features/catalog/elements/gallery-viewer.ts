import { fetchPage } from "../../../shared/api/client";
import { ConnectedElement } from "../../../shared/elements/connected-element";
import {
  cameFromCollection,
  type Direction,
  type Point,
  swipeDirection,
} from "../lib/navigation";

const ORIGIN_KEY = "pukapuk:viewer-origin";

declare global {
  interface HTMLElementEventMap {
    /** The caption of the medium on screen, once saved. */
    "caption-change": CustomEvent<string | null>;
  }
}

/** Height of the native controls at the bottom of a video, in CSS pixels. */
const VIDEO_CONTROLS_HEIGHT = 56;

/** Part of the screen the details take when they open, under the picture. */
const DETAILS_SHARE = 0.65;

/** How far a neighbor waits outside the screen, as in the stylesheet. */
const NEIGHBOR_OFFSET = "(100% + 1rem)";

/**
 * Adds swipes, keyboard and hidden controls to the viewer. Moving between media
 * slides the pictures, then takes the new controls from the page of the next
 * medium: the interface stays in place, and the server remains the only one to
 * know the markup. The history entry is replaced, so going back always returns
 * to the album.
 */
class GalleryViewerElement extends ConnectedElement {
  private start: Point | undefined;
  private moving = false;
  /** The pages of the neighbors, asked for in advance. */
  private pages = new Map<string, Promise<Document | null>>();
  private signal: AbortSignal | undefined;

  protected connect(signal: AbortSignal): void {
    this.signal = signal;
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
    const scroller = this.find<HTMLElement>("[data-viewer-scroller]");
    scroller.addEventListener("scroll", () => this.renderDetailsState(), {
      signal,
      passive: true,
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
    this.addEventListener(
      "caption-change",
      (event) => {
        this.find("[data-viewer-note]").textContent = event.detail ?? "";
      },
      { signal },
    );
    this.renderDetailsState();
    this.centerFilmstrip("instant");
    this.prepareNeighbors();
  }

  private centerFilmstrip(behavior: ScrollBehavior): void {
    const strip = this.find<HTMLElement>("[data-viewer-strip]");
    const current = strip.querySelector<HTMLElement>("[aria-current]");
    if (current !== null) {
      strip.scrollTo({
        left:
          current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2,
        behavior,
      });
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

  private get showsDetails(): boolean {
    return this.find("[data-viewer-scroller]").scrollTop > 40;
  }

  private renderDetailsState(): void {
    const shown = this.showsDetails;
    this.toggleAttribute("data-details", shown);
    this.find("[data-viewer-info]").setAttribute(
      "aria-expanded",
      String(shown),
    );
  }

  /** Scrolls to the details under the picture, or back to it. */
  private toggleDetails(shown = !this.showsDetails): void {
    const scroller = this.find<HTMLElement>("[data-viewer-scroller]");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.removeAttribute("data-immersive");
    scroller.scrollTo({
      top: shown ? scroller.clientHeight * DETAILS_SHARE : 0,
      behavior: still ? "instant" : "smooth",
    });
  }

  private follow(event: Event, target: Element, canGoBack: boolean): void {
    if (target.closest("[data-viewer-info], [data-viewer-note]") !== null) {
      this.toggleDetails();
      return;
    }
    if (target.closest("[data-viewer-back]") !== null && canGoBack) {
      event.preventDefault();
      history.back();
      return;
    }
    const link = target.closest<HTMLAnchorElement>("[data-viewer-link]");
    if (link !== null) {
      event.preventDefault();
      void this.open(link);
    }
  }

  /** Slides to a neighbor; a thumbnail further away is shown at once. */
  private async open(link: HTMLAnchorElement): Promise<void> {
    if (this.moving) {
      return;
    }
    this.moving = true;
    const { href } = link;
    const direction = link.dataset.viewerLink;
    const [page] = await Promise.all([
      this.page(href),
      direction === "previous" || direction === "next"
        ? this.slide(direction)
        : undefined,
    ]);
    if (this.signal?.aborted) {
      return;
    }
    const viewer = page?.querySelector("gallery-viewer") ?? null;
    if (page === null || viewer === null) {
      // Signed out, deleted or offline: the browser shows what happened.
      location.replace(href);
      return;
    }
    this.show(viewer);
    history.replaceState(history.state, "", href);
    document.title = page.title;
    this.moving = false;
    this.prepareNeighbors();
  }

  private async slide(direction: Direction): Promise<void> {
    const stage = this.find<HTMLElement>("[data-viewer-stage]");
    stage.style.removeProperty("--settle");
    stage.style.setProperty(
      "--drag",
      `calc(${direction === "next" ? "-1 * " : ""}${NEIGHBOR_OFFSET})`,
    );
    const track = this.find<HTMLElement>("[data-viewer-track]");
    await Promise.allSettled(
      track.getAnimations().map(({ finished }) => finished),
    );
  }

  private page(href: string): Promise<Document | null> {
    const known = this.pages.get(href);
    if (known !== undefined) {
      return known;
    }
    const page = fetchPage(href, this.signal ?? AbortSignal.abort()).then(
      (html) => new DOMParser().parseFromString(html, "text/html"),
      () => null,
    );
    this.pages.set(href, page);
    return page;
  }

  private prepareNeighbors(): void {
    this.pages.clear();
    for (const direction of ["previous", "next"] as const) {
      const link = this.link(direction);
      if (link !== null) {
        void this.page(link.href);
      }
    }
  }

  /** Takes the medium and the controls of another viewer. */
  private show(viewer: Element): void {
    const focused = this.contains(document.activeElement)
      ? document.activeElement?.getAttribute("aria-label")
      : undefined;
    const stage = this.find<HTMLElement>("[data-viewer-stage]");
    const track = viewer.querySelector("[data-viewer-track]");
    if (track !== null) {
      this.find("[data-viewer-track]").replaceWith(track);
    }
    this.reset(stage);
    for (const part of this.querySelectorAll<HTMLElement>(
      "[data-viewer-part]",
    )) {
      const fresh = viewer.querySelector(
        `[data-viewer-part="${part.dataset.viewerPart}"]`,
      );
      if (fresh !== null) {
        part.replaceWith(fresh);
      }
    }
    this.updateFilmstrip(viewer);
    this.find("[data-viewer-status]").textContent =
      this.find("[data-transition-target]").getAttribute("alt") ??
      this.find("[data-transition-target]").getAttribute("aria-label");
    if (focused) {
      this.querySelector<HTMLElement>(
        `[aria-label="${CSS.escape(focused)}"]`,
      )?.focus({ preventScroll: true });
    }
  }

  /** Keeps the thumbnails already there, then rolls to the new one. */
  private updateFilmstrip(viewer: Element): void {
    const strip = this.find<HTMLElement>("[data-viewer-strip]");
    const links = new Map(
      [...strip.querySelectorAll("a")].map((link) => [
        link.getAttribute("href"),
        link,
      ]),
    );
    const anchor = strip.querySelector<HTMLElement>("[aria-current]");
    const left = (anchor?.offsetLeft ?? 0) - strip.scrollLeft;
    const fresh = [
      ...viewer.querySelectorAll<HTMLAnchorElement>("[data-viewer-strip] a"),
    ];
    strip.replaceChildren(
      ...fresh.map((link) => {
        const existing = links.get(link.getAttribute("href"));
        existing?.toggleAttribute("aria-current", false);
        if (link.hasAttribute("aria-current")) {
          existing?.setAttribute("aria-current", "true");
        }
        return existing ?? link;
      }),
    );
    if (anchor?.isConnected) {
      strip.scrollLeft = anchor.offsetLeft - left;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.centerFilmstrip(still ? "instant" : "smooth");
  }

  private press(event: PointerEvent): void {
    const zoomed = (window.visualViewport?.scale ?? 1) > 1;
    if (
      event.isPrimary &&
      !this.moving &&
      !zoomed &&
      !isOnVideoControls(event)
    ) {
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
      void this.open(link);
      return;
    }
    this.reset(stage);
    if (isTap && this.showsDetails) {
      this.toggleDetails(false);
    } else if (isTap) {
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
    if (event.target instanceof HTMLTextAreaElement) {
      // The arrows move in the text; leaving the field saves it.
      if (event.key === "Escape") {
        event.target.blur();
      }
      return;
    }
    if (event.key === "Escape") {
      this.find<HTMLElement>("[data-viewer-back]").click();
    } else if (event.key === "ArrowLeft") {
      this.link("previous")?.click();
    } else if (event.key === "ArrowRight") {
      this.link("next")?.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.toggleDetails(event.key === "ArrowDown");
    }
  }

  private link(direction: Direction): HTMLAnchorElement | null {
    return this.querySelector(`[data-viewer-link="${direction}"]`);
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
