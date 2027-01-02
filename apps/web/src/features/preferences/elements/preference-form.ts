import {
  type Preferences,
  preferencesSchema,
} from "@pukapuk/contract/preferences";

import { ConnectedElement } from "@pukapuk/ui/elements/connected-element";
import { themeColor } from "@pukapuk/ui/themes";
import { runViewTransition } from "../../../shared/elements/view-transition";
import { savePreferences } from "../api/save-preferences";
import { preferencesMessages } from "../messages";

const t = preferencesMessages(document.documentElement.lang);

/** Applies a display preference as soon as it is chosen, then saves it. */
class PreferenceFormElement extends ConnectedElement {
  protected connect(signal: AbortSignal): void {
    const form = this.find<HTMLFormElement>("form");
    form.addEventListener(
      "change",
      ({ target }) => {
        const isLanguage =
          target instanceof HTMLInputElement && target.name === "language";
        void this.apply(form, isLanguage);
      },
      { signal },
    );
  }

  private async apply(
    form: HTMLFormElement,
    isLanguage: boolean,
  ): Promise<void> {
    const status = this.find("[data-status]");
    status.textContent = "";
    const data = new FormData(form);
    if (!isLanguage) {
      await runViewTransition(
        () => render(preferencesSchema.parse(Object.fromEntries(data))),
        "theme",
      );
    }
    try {
      await savePreferences(data);
      if (isLanguage) {
        // Only the server knows the page in another language.
        location.reload();
      }
    } catch {
      status.textContent = t.failed;
    }
  }
}

function render({ theme, mode }: Preferences): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.mode = mode;
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  )) {
    const scheme = meta.media.includes("dark") ? "dark" : "light";
    meta.content = themeColor(theme, mode, scheme);
  }
}

customElements.define("preference-form", PreferenceFormElement);
