import { ConnectedElement } from "@pukapuk/ui/elements/connected-element";
import { setCover } from "../api/set-cover";
import { catalogMessages } from "../messages";
import { COVER_CHANGED } from "./events";

const t = catalogMessages(document.documentElement.lang);

/** Chooses the cover without leaving the photo. */
class CoverFormElement extends ConnectedElement {
  protected connect(signal: AbortSignal): void {
    this.find("form").addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        void this.save();
      },
      { signal },
    );
  }

  private async save(): Promise<void> {
    const button = this.find<HTMLButtonElement>("button");
    const label = this.find("[data-cover-label]");
    const status = this.find("[data-status]");
    status.textContent = "";
    button.disabled = true;
    try {
      const { albumId = "", mediaId = "" } = this.dataset;
      await setCover(albumId, mediaId);
      label.textContent = t.viewer.currentCover;
      status.textContent = t.viewer.coverChanged;
      document.dispatchEvent(new CustomEvent(COVER_CHANGED));
    } catch {
      button.disabled = false;
      label.textContent = t.viewer.coverRetry;
      status.textContent = t.viewer.coverFailed;
    }
  }
}

customElements.define("cover-form", CoverFormElement);
