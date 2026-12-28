import {
  type Preferences,
  preferencesSchema,
} from "@pukapuk/contract/preferences";

import { ConnectedElement } from "../../../shared/elements/connected-element";
import { runViewTransition } from "../../../shared/elements/view-transition";
import { savePreferences } from "../api/save-preferences";
import { themeColor } from "../lib/theme-colors";

/** Applies a display preference as soon as it is chosen, then saves it. */
class PreferenceFormElement extends ConnectedElement {
  protected connect(signal: AbortSignal): void {
    const form = this.find<HTMLFormElement>("form");
    form.addEventListener("change", () => void this.apply(form), { signal });
  }

  private async apply(form: HTMLFormElement): Promise<void> {
    const status = this.find("[data-status]");
    status.textContent = "";
    const data = new FormData(form);
    await runViewTransition(
      () => render(preferencesSchema.parse(Object.fromEntries(data))),
      "theme",
    );
    try {
      await savePreferences(data);
    } catch {
      status.textContent = "Ce choix n’a pas pu être enregistré. Réessayez.";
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
