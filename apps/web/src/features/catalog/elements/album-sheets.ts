class AlbumSheetsElement extends HTMLElement {
  private abort: AbortController | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    const signal = this.abort.signal;
    document.addEventListener(
      "click",
      (event) => {
        if (!(event.target instanceof Element)) {
          return;
        }
        const opener = event.target.closest<HTMLElement>("[data-sheet-open]");
        if (opener !== null) {
          const name = opener.dataset.sheetOpen;
          const dialog =
            name === undefined
              ? null
              : this.querySelector<HTMLDialogElement>(`[data-sheet="${name}"]`);
          if (dialog !== null) {
            event.preventDefault();
            opener.closest<HTMLElement>("[popover]")?.hidePopover();
            dialog.showModal();
          }
          return;
        }
        const closer = event.target.closest<HTMLElement>("[data-sheet-close]");
        if (closer !== null) {
          closer.closest<HTMLDialogElement>("dialog")?.close();
        }
      },
      { signal },
    );
    this.addEventListener(
      "click",
      (event) => {
        if (event.target instanceof HTMLDialogElement) {
          event.target.close();
        }
      },
      { signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }
}

if (customElements.get("album-sheets") === undefined) {
  customElements.define("album-sheets", AlbumSheetsElement);
}
