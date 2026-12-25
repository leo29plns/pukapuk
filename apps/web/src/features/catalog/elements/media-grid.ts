import { ConnectedElement } from "../../../shared/elements/connected-element";
import { refreshLiveRegions } from "../../../shared/elements/live-regions";
import { MEDIA_ADDED } from "./events";

const FIRST_REFRESH_DELAY = 1000;
const LONGEST_REFRESH_DELAY = 5000;

/**
 * Handles the selection of tiles, and keeps the mosaic up to date while the
 * server converts new media.
 */
class MediaGridElement extends ConnectedElement {
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected connect(signal: AbortSignal): void {
    document.addEventListener(MEDIA_ADDED, () => void this.refresh(signal), {
      signal,
    });
    signal.addEventListener("abort", () => clearTimeout(this.timer));
    this.scheduleRefresh(signal, FIRST_REFRESH_DELAY);
    if (this.form === null) {
      return;
    }

    document.addEventListener("click", (event) => this.onClick(event), {
      signal,
    });
    this.addEventListener("change", () => this.renderSelection(), { signal });
    this.renderSelection();
  }

  private get form(): HTMLFormElement | null {
    return this.querySelector("[data-selection-form]");
  }

  private onClick(event: Event): void {
    if (!(event.target instanceof Element)) {
      return;
    }
    const toggle = event.target.closest("[data-selection-toggle]");
    if (toggle !== null) {
      event.preventDefault();
      this.toggleSelection(toggle);
    } else if (event.target.closest("[data-selection-all]") !== null) {
      this.toggleAll();
    } else if (event.target.closest("[data-selection-delete]") !== null) {
      event.preventDefault();
      document.querySelector<HTMLDialogElement>("#delete-media")?.showModal();
    }
  }

  private toggleSelection(toggle: Element): void {
    const selecting = this.toggleAttribute("data-selecting");
    toggle.textContent = selecting ? "Terminé" : "Sélectionner";
    if (!selecting) {
      this.form?.reset();
    }
    this.renderSelection();
  }

  private get checkboxes(): HTMLInputElement[] {
    return [
      ...this.querySelectorAll<HTMLInputElement>(
        '[type="checkbox"][name="mediaId"]',
      ),
    ];
  }

  private toggleAll(): void {
    const { checkboxes } = this;
    const checked = !checkboxes.every((checkbox) => checkbox.checked);
    for (const checkbox of checkboxes) {
      checkbox.checked = checked;
    }
    this.renderSelection();
  }

  private renderSelection(): void {
    const { checkboxes } = this;
    const count = checkboxes.filter((checkbox) => checkbox.checked).length;
    const toggleAll = document.querySelector("[data-selection-all]");
    if (toggleAll !== null) {
      toggleAll.textContent =
        count > 0 && count === checkboxes.length
          ? "Tout désélectionner"
          : "Tout sélectionner";
    }
    const label =
      count === 0
        ? "Touchez des photos"
        : `${count} sélectionné${count > 1 ? "s" : ""}`;
    this.find("[data-selection-count]").textContent = label;
    this.find<HTMLButtonElement>("[data-selection-cover]").disabled =
      count !== 1;
    this.find<HTMLButtonElement>("[data-selection-delete]").disabled =
      count === 0;
  }

  private scheduleRefresh(signal: AbortSignal, delay: number): void {
    clearTimeout(this.timer);
    if (this.querySelector('[data-status="processing"]') !== null) {
      this.timer = setTimeout(() => void this.refresh(signal, delay), delay);
    }
  }

  private async refresh(signal: AbortSignal, delay = 0): Promise<void> {
    try {
      await refreshLiveRegions(signal);
      if (this.form !== null) {
        this.renderSelection();
      }
    } catch {
      // The next attempt, or the next visit, shows the current state.
    }
    if (!signal.aborted) {
      this.scheduleRefresh(
        signal,
        Math.min(
          LONGEST_REFRESH_DELAY,
          Math.max(FIRST_REFRESH_DELAY, delay * 1.5),
        ),
      );
    }
  }
}

customElements.define("media-grid", MediaGridElement);
