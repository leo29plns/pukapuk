class MediaGridElement extends HTMLElement {
  private abort: AbortController | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    if (this.dataset.selectable !== "true") {
      return;
    }
    this.dataset.selectionActive = "false";
    const signal = this.abort.signal;
    const toggle = this.querySelector<HTMLButtonElement>(
      "[data-selection-toggle]",
    );
    const cancel = this.querySelector<HTMLButtonElement>(
      "[data-selection-cancel]",
    );
    const deleteForm = this.querySelector<HTMLFormElement>(
      "[data-selection-form]",
    );
    if (toggle !== null) {
      toggle.hidden = false;
    }
    const coverForm = this.querySelector<HTMLFormElement>(
      "form[id^='grid-cover-']",
    );
    toggle?.addEventListener("click", () => this.setActive(true), { signal });
    cancel?.addEventListener("click", () => this.setActive(false), { signal });
    deleteForm?.addEventListener(
      "submit",
      (event) => {
        const selected = this.querySelectorAll<HTMLInputElement>(
          'input[name="mediaId"]:checked',
        );
        if (selected.length === 0) {
          event.preventDefault();
          this.status("Sélectionnez au moins un média.");
          return;
        }
        if (
          !window.confirm(
            `Retirer ${selected.length} média${selected.length > 1 ? "s" : ""} de cet album ?`,
          )
        ) {
          event.preventDefault();
        }
      },
      { signal },
    );
    coverForm?.addEventListener(
      "submit",
      (event) => {
        const selected = this.querySelectorAll<HTMLInputElement>(
          'input[name="coverMediaId"]:checked',
        );
        if (selected.length === 0) {
          event.preventDefault();
          this.status("Choisissez une couverture.");
        }
      },
      { signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }

  private setActive(active: boolean): void {
    this.dataset.selectionActive = String(active);
    const toggle = this.querySelector<HTMLButtonElement>(
      "[data-selection-toggle]",
    );
    toggle?.setAttribute("aria-pressed", String(active));
    if (toggle !== null) {
      toggle.textContent = active ? "Terminer" : "Sélectionner";
    }
    if (!active) {
      for (const input of this.querySelectorAll<HTMLInputElement>(
        "[data-selection-checkbox], [data-cover-checkbox]",
      )) {
        input.checked = false;
      }
      this.status("");
    }
  }

  private status(message: string): void {
    const status = this.querySelector<HTMLElement>("[data-selection-status]");
    if (status !== null) {
      status.textContent = message;
    }
  }
}

if (customElements.get("media-grid") === undefined) {
  customElements.define("media-grid", MediaGridElement);
}
