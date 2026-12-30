import { ConnectedElement } from "@pukapuk/ui/elements/connected-element";
import { drawQrMatrix, qrFilename, qrMatrix, qrSvg } from "../lib/qr";
import { catalogMessages } from "../messages";

const t = catalogMessages(document.documentElement.lang);

/** Shows and exports the QR code of a path on the current site. */
class QrDialogElement extends ConnectedElement {
  protected connect(signal: AbortSignal): void {
    const url = new URL(this.dataset.path ?? "/", location.origin).href;
    this.find("[data-qr-url]").textContent = url;
    this.find("[data-qr-output]").innerHTML = qrSvg(url);
    for (const button of this.querySelectorAll<HTMLButtonElement>(
      "[data-qr-download]",
    )) {
      const extension = button.dataset.qrDownload === "png" ? "png" : "svg";
      button.addEventListener(
        "click",
        () => void this.download(url, extension),
        { signal },
      );
    }
  }

  private async download(url: string, extension: "png" | "svg"): Promise<void> {
    const status = this.find("[data-status]");
    try {
      const blob =
        extension === "svg"
          ? new Blob([qrSvg(url)], { type: "image/svg+xml;charset=utf-8" })
          : await qrPng(url);
      save(
        blob,
        qrFilename(this.dataset.filename ?? "", extension, this.dataset.id),
      );
      status.textContent = t.qr.downloaded;
    } catch {
      status.textContent = t.qr.failed;
    }
  }
}

function qrPng(url: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  drawQrMatrix(qrMatrix(url), canvas);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error("PNG export failed"));
      } else {
        resolve(blob);
      }
    }, "image/png");
  });
}

function save(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

customElements.define("qr-dialog", QrDialogElement);
