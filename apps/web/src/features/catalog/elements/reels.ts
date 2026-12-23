import { adjacentIndex } from "./viewer-utils";

class ReelsViewerElement extends HTMLElement {
  private abort: AbortController | undefined;
  private observer: IntersectionObserver | undefined;
  private activeIndex = -1;
  private soundEnabled = false;

  connectedCallback(): void {
    this.abort = new AbortController();
    const signal = this.abort.signal;
    const viewport = this.viewport();
    const slides = this.slides();
    if (viewport === null || slides.length === 0) {
      return;
    }
    document.addEventListener("keydown", (event) => this.onKeydown(event), {
      signal,
    });
    slides.forEach((slide) => {
      this.bindSlide(slide, signal);
    });
    this.observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (left, right) => right.intersectionRatio - left.intersectionRatio,
          )[0];
        if (visible !== undefined) {
          const index = slides.indexOf(visible.target as HTMLElement);
          if (index >= 0) {
            this.activate(index);
          }
        }
      },
      { root: viewport, threshold: [0.55, 0.75] },
    );
    slides.forEach((slide) => {
      this.observer?.observe(slide);
    });
    const initial = Math.max(
      0,
      slides.findIndex(
        (slide) => slide.dataset.mediaId === this.dataset.initialId,
      ),
    );
    requestAnimationFrame(() => {
      slides[initial]?.scrollIntoView({ block: "start", behavior: "auto" });
      this.activate(initial);
    });
  }

  disconnectedCallback(): void {
    this.abort?.abort();
    this.observer?.disconnect();
    for (const video of this.videos()) {
      video.pause();
    }
  }

  private viewport(): HTMLElement | null {
    return this.querySelector<HTMLElement>("[data-reels-viewport]");
  }

  private slides(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>("[data-reel-slide]")];
  }

  private videos(): HTMLVideoElement[] {
    return [...this.querySelectorAll<HTMLVideoElement>("[data-reel-video]")];
  }

  private bindSlide(slide: HTMLElement, signal: AbortSignal): void {
    const video = slide.querySelector<HTMLVideoElement>("[data-reel-video]");
    const sound = slide.querySelector<HTMLButtonElement>("[data-reel-sound]");
    const play = slide.querySelector<HTMLButtonElement>("[data-reel-play]");
    const progress = slide.querySelector<HTMLInputElement>(
      "[data-reel-progress]",
    );
    if (
      video === null ||
      sound === null ||
      play === null ||
      progress === null
    ) {
      return;
    }
    sound.addEventListener(
      "click",
      () => {
        this.soundEnabled = !this.soundEnabled;
        video.muted = !this.soundEnabled;
        this.updateSoundButton(sound);
      },
      { signal },
    );
    play.addEventListener(
      "click",
      () => {
        if (video.paused) {
          void video.play();
        } else {
          video.pause();
        }
      },
      { signal },
    );
    progress.addEventListener(
      "input",
      () => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = (Number(progress.value) / 1000) * video.duration;
        }
      },
      { signal },
    );
    video.addEventListener(
      "timeupdate",
      () => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          progress.value = String(
            Math.round((video.currentTime / video.duration) * 1000),
          );
          progress.setAttribute(
            "aria-valuetext",
            `${Math.floor(video.currentTime)} secondes`,
          );
        }
      },
      { signal },
    );
    video.addEventListener("play", () => this.updatePlayButton(play, video), {
      signal,
    });
    video.addEventListener("pause", () => this.updatePlayButton(play, video), {
      signal,
    });
    this.updatePlayButton(play, video);
    this.updateSoundButton(sound);
  }

  private activate(index: number): void {
    const videos = this.videos();
    const video = videos[index];
    if (video === undefined) {
      return;
    }
    const changed = this.activeIndex !== index;
    this.activeIndex = index;
    videos.forEach((item, itemIndex) => {
      item.muted = !this.soundEnabled;
      if (itemIndex !== index) {
        item.pause();
      }
      item.preload = Math.abs(itemIndex - index) <= 1 ? "metadata" : "none";
    });
    this.updateSoundButton(
      this.slides()[index]?.querySelector<HTMLButtonElement>(
        "[data-reel-sound]",
      ) ?? null,
    );
    if (changed) {
      const path = this.slides()[index]?.dataset.path;
      if (path !== undefined) {
        history.replaceState(null, "", path);
      }
    }
    void video.play().catch(() => {
      const play =
        this.slides()[index]?.querySelector<HTMLButtonElement>(
          "[data-reel-play]",
        );
      if (play !== null && play !== undefined) {
        this.updatePlayButton(play, video);
      }
      const status = this.querySelector<HTMLElement>("[data-reels-status]");
      if (status !== null) {
        status.textContent =
          "Lecture automatique bloquée. Utilisez le bouton Lecture.";
      }
    });
  }

  private updateSoundButton(button: HTMLButtonElement | null): void {
    if (button === null) {
      return;
    }
    const label = this.soundEnabled ? "Couper le son" : "Activer le son";
    button.setAttribute("aria-pressed", String(this.soundEnabled));
    button.setAttribute("aria-label", label);
    button.textContent = label;
  }

  private updatePlayButton(
    button: HTMLButtonElement,
    video: HTMLVideoElement,
  ): void {
    const label = video.paused ? "Lire la vidéo" : "Mettre en pause";
    button.setAttribute("aria-label", label);
    button.textContent = video.paused ? "Lecture" : "Pause";
  }

  private onKeydown(event: KeyboardEvent): void {
    if (document.querySelector("dialog[open]") !== null) {
      return;
    }
    if (event.key === "Escape") {
      this.querySelector<HTMLAnchorElement>("[data-reels-back]")?.click();
      return;
    }
    if (
      event.target instanceof Element &&
      event.target.closest(
        "input, textarea, select, [contenteditable=true]",
      ) !== null
    ) {
      return;
    }
    const delta =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? -1
          : 0;
    if (delta === 0) {
      return;
    }
    event.preventDefault();
    const next = adjacentIndex(this.activeIndex, this.slides().length, delta);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    this.slides()[next]?.scrollIntoView({
      block: "start",
      behavior: reduced ? "auto" : "smooth",
    });
  }
}

if (customElements.get("reels-viewer") === undefined) {
  customElements.define("reels-viewer", ReelsViewerElement);
}
