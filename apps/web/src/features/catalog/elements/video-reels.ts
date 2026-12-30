import { ConnectedElement } from "@pukapuk/ui/elements/connected-element";
import { formatDuration } from "../lib/format";
import { catalogMessages } from "../messages";

const t = catalogMessages(document.documentElement.lang);

interface Reel {
  slide: HTMLElement;
  video: HTMLVideoElement;
  sound: HTMLButtonElement;
  progress: HTMLInputElement;
}

/** Plays the video in view, and only that one. */
class VideoReelsElement extends ConnectedElement {
  private reels: Reel[] = [];
  private active = -1;
  private hasSound = false;

  protected connect(signal: AbortSignal): void {
    this.reels = [...this.querySelectorAll<HTMLElement>("[data-reel]")].map(
      readReel,
    );
    for (const reel of this.reels) {
      this.enhance(reel, signal);
    }
    document.addEventListener("keydown", (event) => this.onKey(event), {
      signal,
    });

    const initial = this.reels.findIndex(
      ({ slide }) => slide.dataset.mediaId === this.dataset.initialId,
    );
    this.reels[initial]?.slide.scrollIntoView();
    this.play(initial);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible !== undefined) {
          this.play(
            this.reels.findIndex(({ slide }) => slide === visible.target),
          );
        }
      },
      { root: this.find("[data-reels-viewport]"), threshold: 0.6 },
    );
    for (const { slide } of this.reels) {
      observer.observe(slide);
    }
    signal.addEventListener("abort", () => observer.disconnect());
  }

  private enhance(reel: Reel, signal: AbortSignal): void {
    const { slide, video, sound, progress } = reel;
    video.controls = false;
    slide.addEventListener(
      "click",
      ({ target }) => {
        if (target === slide || target === video) {
          this.togglePlayback(reel);
        }
      },
      { signal },
    );
    video.addEventListener("play", () => delete slide.dataset.paused, {
      signal,
    });
    video.addEventListener("timeupdate", () => renderProgress(reel), {
      signal,
    });
    sound.addEventListener(
      "click",
      () => {
        this.hasSound = !this.hasSound;
        this.renderSound();
      },
      { signal },
    );
    progress.addEventListener(
      "input",
      () => {
        if (Number.isFinite(video.duration)) {
          video.currentTime = (progress.valueAsNumber / 1000) * video.duration;
          renderProgress(reel);
        }
      },
      { signal },
    );
  }

  private play(index: number): void {
    const reel = this.reels[index];
    if (reel === undefined || index === this.active) {
      return;
    }
    this.active = index;
    this.reels.forEach(({ video }, position) => {
      if (position !== index) {
        video.pause();
      }
      video.preload = Math.abs(position - index) <= 1 ? "auto" : "none";
    });
    this.renderSound();
    history.replaceState(null, "", reel.slide.dataset.path);
    const back = this.find<HTMLElement>("[data-reels-back]");
    back.dataset.transitionKey = reel.slide.dataset.mediaId ?? "";
    void this.start(reel);
  }

  private async start({ slide, video }: Reel): Promise<void> {
    try {
      await video.play();
    } catch (error) {
      // Leaving a video before it starts also rejects, but needs no action.
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        slide.dataset.paused = "";
        this.find("[data-status]").textContent = t.reels.tapToPlay;
      }
    }
  }

  private togglePlayback(reel: Reel): void {
    if (reel.video.paused) {
      void this.start(reel);
    } else {
      reel.video.pause();
      reel.slide.dataset.paused = "";
    }
  }

  private renderSound(): void {
    this.reels.forEach(({ video, sound }, index) => {
      video.muted = !this.hasSound || index !== this.active;
      sound.setAttribute("aria-pressed", String(this.hasSound));
    });
  }

  private onKey(event: KeyboardEvent): void {
    if (document.querySelector("dialog[open]") !== null) {
      return;
    }
    if (event.key === "Escape") {
      this.find<HTMLElement>("[data-reels-back]").click();
      return;
    }
    const reel = this.reels[this.active];
    const inControl =
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLButtonElement;
    if (event.key === " " && !inControl && reel !== undefined) {
      event.preventDefault();
      this.togglePlayback(reel);
      return;
    }
    const step =
      event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step !== 0 && !(event.target instanceof HTMLInputElement)) {
      event.preventDefault();
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.reels[this.active + step]?.slide.scrollIntoView({
        behavior: still ? "auto" : "smooth",
      });
    }
  }
}

function readReel(slide: HTMLElement): Reel {
  const video = slide.querySelector("video");
  const sound = slide.querySelector<HTMLButtonElement>("[data-reel-sound]");
  const progress = slide.querySelector<HTMLInputElement>(
    "[data-reel-progress]",
  );
  if (video === null || sound === null || progress === null) {
    throw new Error("Incomplete reel");
  }
  return { slide, video, sound, progress };
}

function renderProgress({ video, progress }: Reel): void {
  const ratio = video.duration > 0 ? video.currentTime / video.duration : 0;
  progress.valueAsNumber = Math.round(ratio * 1000);
  progress.style.setProperty("--played", `${ratio * 100}%`);
  progress.setAttribute(
    "aria-valuetext",
    formatDuration(video.currentTime * 1000),
  );
}

customElements.define("video-reels", VideoReelsElement);
