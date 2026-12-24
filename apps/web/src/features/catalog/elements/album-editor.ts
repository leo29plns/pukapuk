class AlbumEditorElement extends HTMLElement {
  private abort: AbortController | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    const signal = this.abort.signal;
    const dialog = this.querySelector<HTMLDialogElement>("[data-album-dialog]");
    const open = this.querySelector<HTMLButtonElement>("[data-dialog-open]");
    const close = this.querySelector<HTMLButtonElement>("[data-dialog-close]");
    if (dialog === null || open === null || close === null) {
      return;
    }
    open.hidden = false;
    open.addEventListener("click", () => dialog.showModal(), { signal });
    close.addEventListener("click", () => dialog.close(), { signal });
    dialog.addEventListener(
      "click",
      (event) => {
        if (event.target === dialog) {
          dialog.close();
        }
      },
      { signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }
}

if (customElements.get("album-editor") === undefined) {
  customElements.define("album-editor", AlbumEditorElement);
}
