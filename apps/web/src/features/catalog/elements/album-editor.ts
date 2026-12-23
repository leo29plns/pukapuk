class AlbumEditorElement extends HTMLElement {
  private abort: AbortController | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    this.dataset.selectionActive = "false";
    const toggle = this.querySelector<HTMLButtonElement>(
      "[data-selection-toggle]",
    );
    if (toggle !== null) {
      toggle.hidden = false;
      toggle.addEventListener(
        "click",
        () => {
          const active = this.dataset.selectionActive !== "true";
          this.dataset.selectionActive = String(active);
          toggle.setAttribute("aria-pressed", String(active));
          toggle.textContent = active ? "Terminer" : "Sélectionner";
        },
        { signal: this.abort.signal },
      );
    }

    const dialog = this.querySelector<HTMLDialogElement>("[data-album-dialog]");
    const open = this.querySelector<HTMLButtonElement>("[data-dialog-open]");
    const close = this.querySelector<HTMLButtonElement>("[data-dialog-close]");
    if (dialog !== null && open !== null && close !== null) {
      open.hidden = false;
      open.addEventListener("click", () => dialog.showModal(), {
        signal: this.abort.signal,
      });
      close.addEventListener("click", () => dialog.close(), {
        signal: this.abort.signal,
      });
      dialog.addEventListener(
        "click",
        (event) => {
          if (event.target === dialog) {
            dialog.close();
          }
        },
        { signal: this.abort.signal },
      );
    }

    const form = this.querySelector<HTMLFormElement>("[data-media-form]");
    form?.addEventListener(
      "submit",
      (event) => {
        const selected = form.querySelectorAll<HTMLInputElement>(
          'input[name="mediaId"]:checked',
        );
        const status = this.querySelector<HTMLElement>(
          "[data-selection-status]",
        );
        if (selected.length === 0) {
          event.preventDefault();
          if (status !== null) {
            status.textContent = "Sélectionnez au moins un média.";
          }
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
      { signal: this.abort.signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }
}

if (customElements.get("album-editor") === undefined) {
  customElements.define("album-editor", AlbumEditorElement);
}
