import { ConnectedElement } from "@pukapuk/ui/elements/connected-element";
import { setCaption } from "../api/set-caption";
import { catalogMessages } from "../messages";

const t = catalogMessages(document.documentElement.lang);

/** Saves the caption as soon as the field is left, without a button. */
class CaptionFormElement extends ConnectedElement {
  /** Last text sent, so that leaving the page does not send it again. */
  private sent = "";

  protected connect(signal: AbortSignal): void {
    const field = this.field;
    this.sent = field.defaultValue;
    field.addEventListener("change", () => void this.save(), { signal });
    window.addEventListener("pagehide", () => void this.save(), { signal });
    this.find("form").addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        void this.save();
      },
      { signal },
    );
  }

  private get field(): HTMLTextAreaElement {
    return this.find("textarea");
  }

  private async save(): Promise<void> {
    const text = this.field.value;
    if (text === this.sent) {
      return;
    }
    this.sent = text;
    const status = this.find("[data-status]");
    status.textContent = t.viewer.captionSaving;
    try {
      const caption = await setCaption(this.dataset.mediaId ?? "", {
        caption: text,
      });
      if (this.sent !== text) {
        return;
      }
      status.textContent =
        caption === null ? t.viewer.captionRemoved : t.viewer.captionSaved;
      this.dispatchEvent(
        new CustomEvent("caption-change", { bubbles: true, detail: caption }),
      );
    } catch {
      if (this.sent === text) {
        // Leaving the field once more tries again.
        this.sent = this.field.defaultValue;
        status.textContent = t.viewer.captionFailed;
      }
    }
  }
}

customElements.define("caption-form", CaptionFormElement);
