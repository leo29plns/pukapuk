import { preferencesSchema } from "@pukapuk/shared";

import { apiRequest } from "../../../shared/api/client";
import { runViewTransition } from "../../../shared/elements/view-transition";

class PreferenceMenuElement extends HTMLElement {
  private abort: AbortController | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    const form = this.querySelector<HTMLFormElement>("form");
    form?.addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        void this.save(form);
      },
      { signal: this.abort.signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }

  private async save(form: HTMLFormElement): Promise<void> {
    const button = form.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    );
    const status = this.querySelector<HTMLElement>("[data-preferences-status]");
    const data = new FormData(form);
    const parsed = preferencesSchema.safeParse({
      theme: data.get("theme"),
      mode: data.get("mode"),
    });
    if (!parsed.success) {
      if (status !== null) {
        status.textContent = "Préférences invalides.";
      }
      return;
    }
    if (button !== null) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
    }
    try {
      await runViewTransition(async () => {
        const response = await apiRequest(undefined, "/preferences", {
          method: "POST",
          body: data,
        });
        if (!response.ok) {
          throw new Error("Preference request failed");
        }
        document.documentElement.dataset.theme = parsed.data.theme;
        document.documentElement.dataset.mode = parsed.data.mode;
      }, "theme");
      if (status !== null) {
        status.textContent = "Préférences enregistrées.";
      }
    } catch {
      if (status !== null) {
        status.textContent = "Impossible d’enregistrer les préférences.";
      }
    } finally {
      if (button !== null) {
        button.disabled = false;
        button.removeAttribute("aria-busy");
      }
    }
  }
}

if (customElements.get("preference-menu") === undefined) {
  customElements.define("preference-menu", PreferenceMenuElement);
}
