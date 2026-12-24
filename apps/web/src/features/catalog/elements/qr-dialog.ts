import { downloadBlob, drawQrMatrix, qrFilename, qrMatrix, qrSvg } from "./qr";

class QrDialogElement extends HTMLElement {
  private abort: AbortController | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    const triggerId = this.dataset.triggerId;
    const trigger =
      triggerId === undefined
        ? this.querySelector<HTMLButtonElement>("[data-qr-open]")
        : document.getElementById(triggerId);
    const dialog = this.querySelector<HTMLDialogElement>("[data-qr-dialog]");
    const close = this.querySelector<HTMLButtonElement>("[data-qr-close]");
    if (
      !(trigger instanceof HTMLButtonElement) ||
      dialog === null ||
      close === null
    ) {
      return;
    }
    trigger.addEventListener(
      "click",
      () => {
        trigger.closest<HTMLElement>("[popover]")?.hidePopover();
        this.show(dialog);
      },
      { signal: this.abort.signal },
    );
    close.addEventListener("click", () => dialog.close(), {
      signal: this.abort.signal,
    });
    for (const button of this.querySelectorAll<HTMLButtonElement>(
      "[data-qr-download]",
    )) {
      button.addEventListener(
        "click",
        () => {
          void this.download(button, dialog);
        },
        { signal: this.abort.signal },
      );
    }
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }

  private url(): string {
    const path = this.dataset.path;
    if (path === undefined) {
      throw new Error("Missing QR path");
    }
    return new URL(path, window.location.origin).href;
  }

  private show(dialog: HTMLDialogElement): void {
    const url = this.url();
    const output = this.querySelector<HTMLElement>("[data-qr-output]");
    const urlLabel = this.querySelector<HTMLElement>("[data-qr-url]");
    if (output !== null) {
      output.innerHTML = qrSvg(url);
    }
    if (urlLabel !== null) {
      urlLabel.textContent = url;
    }
    dialog.showModal();
  }

  private async download(
    button: HTMLButtonElement,
    dialog: HTMLDialogElement,
  ): Promise<void> {
    const extension = button.dataset.qrDownload;
    const status = this.querySelector<HTMLElement>("[data-qr-status]");
    if (extension !== "svg" && extension !== "png") {
      return;
    }
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    try {
      const url = this.url();
      const base = this.dataset.filename ?? "pukapuk";
      if (extension === "svg") {
        downloadBlob(
          new Blob([qrSvg(url)], { type: "image/svg+xml;charset=utf-8" }),
          qrFilename(base, "svg", this.dataset.fallbackId),
        );
      } else {
        const canvas = document.createElement("canvas");
        drawQrMatrix(qrMatrix(url), canvas);
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((result) => {
            if (result === null) {
              reject(new Error("PNG export failed"));
            } else {
              resolve(result);
            }
          }, "image/png");
        });
        downloadBlob(blob, qrFilename(base, "png", this.dataset.fallbackId));
      }
      if (status !== null) {
        status.textContent = `QR ${extension.toUpperCase()} téléchargé.`;
      }
    } catch {
      if (status !== null) {
        status.textContent = "Le téléchargement a échoué. Réessayez.";
      }
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
      dialog.focus();
    }
  }
}

if (customElements.get("qr-dialog") === undefined) {
  customElements.define("qr-dialog", QrDialogElement);
}
