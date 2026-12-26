import { ConnectedElement } from "../../../shared/elements/connected-element";
import { uploadFailure, uploadMedia } from "../api/upload-media";
import {
  type UploadFailure,
  type UploadItem,
  UploadQueue,
  type UploadState,
} from "../lib/upload-queue";
import { MEDIA_ADDED } from "./events";

const failures: Record<UploadFailure, string> = {
  "too-large": "Fichier trop volumineux.",
  unsupported:
    "Format non pris en charge. Choisissez un fichier JPEG, PNG, WebP, HEIC, MP4 ou MOV.",
  unavailable: "L’envoi a échoué. Vérifiez la connexion puis réessayez.",
};

/** Sends the chosen files and shows the progress of each one in a tray. */
class UploadManagerElement extends ConnectedElement {
  private readonly rows = new Map<UploadItem<File>, HTMLElement>();
  private readonly queue = new UploadQueue<File>({
    send: (file, onProgress) =>
      uploadMedia(this.dataset.albumId ?? "", file, onProgress),
    failureOf: uploadFailure,
    onChange: (item) => this.render(item),
  });

  protected connect(signal: AbortSignal): void {
    const input = this.find<HTMLInputElement>("[data-upload-input]");
    input.addEventListener(
      "change",
      () => {
        this.queue.add([...(input.files ?? [])]);
        input.value = "";
      },
      { signal },
    );
    document.addEventListener(
      "click",
      (event) => {
        const opener =
          event.target instanceof Element
            ? event.target.closest("[data-upload-open]")
            : null;
        if (opener !== null) {
          event.preventDefault();
          opener.closest<HTMLElement>("[popover]")?.hidePopover();
          input.click();
        }
      },
      { signal },
    );
    this.find("[data-upload-cancel]").addEventListener(
      "click",
      () => this.queue.cancel(),
      { signal },
    );
    this.find("[data-upload-close]").addEventListener(
      "click",
      () => this.close(),
      { signal },
    );
    window.addEventListener(
      "beforeunload",
      (event) => {
        if (this.queue.busy) {
          event.preventDefault();
        }
      },
      { signal },
    );
    signal.addEventListener("abort", () => this.queue.cancel());
  }

  private render(item: UploadItem<File>): void {
    const row = this.rows.get(item) ?? this.createRow(item);
    const { state } = item;
    row.dataset.state = state.status;
    const part = <T extends HTMLElement>(name: string): T | null =>
      row.querySelector<T>(`[data-upload-${name}]`);
    const label = part("state");
    if (label !== null) {
      label.textContent = describe(state);
    }
    const progress = part<HTMLProgressElement>("progress");
    if (progress !== null && state.status === "sending") {
      progress.value = state.progress;
    }
    const retry = part("retry");
    if (retry !== null) {
      retry.hidden =
        state.status !== "cancelled" &&
        !(state.status === "failed" && state.reason === "unavailable");
    }
    if (state.status === "added") {
      document.dispatchEvent(new CustomEvent(MEDIA_ADDED));
    }
    this.renderSummary();
  }

  private createRow(item: UploadItem<File>): HTMLElement {
    const template = this.find<HTMLTemplateElement>("[data-upload-template]");
    const fragment = document.importNode(template.content, true);
    const row = fragment.querySelector<HTMLElement>("[data-upload-item]");
    if (row === null) {
      throw new Error("The upload template has no item");
    }
    const name = row.querySelector("[data-upload-name]");
    if (name !== null) {
      name.textContent = item.file.name;
    }
    row
      .querySelector("[data-upload-progress]")
      ?.setAttribute("aria-label", `Envoi de ${item.file.name}`);
    row
      .querySelector("[data-upload-retry]")
      ?.addEventListener("click", () => this.queue.retry(item));
    this.find("[data-upload-list]").append(fragment);
    this.rows.set(item, row);
    return row;
  }

  private renderSummary(): void {
    const { items, busy } = this.queue;
    const added = items.filter(({ state }) =>
      ["added", "duplicate"].includes(state.status),
    ).length;
    this.find<HTMLElement>("[data-upload-tray]").hidden = false;
    this.find("[data-upload-summary]").textContent = busy
      ? `Envoi de ${items.length} fichier${items.length > 1 ? "s" : ""}…`
      : `${added} fichier${added > 1 ? "s" : ""} sur ${items.length} dans l’album`;
    const hint = this.find("[data-upload-hint]");
    const advice = busy
      ? "Gardez cette page ouverte pendant l’envoi."
      : added > 0
        ? "Vous pouvez quitter cette page : la suite se fait en arrière-plan."
        : "";
    if (hint.textContent !== advice) {
      hint.textContent = advice;
    }
    this.find<HTMLElement>("[data-upload-cancel]").hidden = !busy;
    this.find<HTMLElement>("[data-upload-close]").hidden = busy;
    if (!busy && items.every(({ state }) => state.status === "added")) {
      this.close();
    }
  }

  private close(): void {
    this.queue.clear();
    this.rows.clear();
    this.find("[data-upload-list]").replaceChildren();
    this.find<HTMLElement>("[data-upload-tray]").hidden = true;
  }
}

function describe(state: UploadState): string {
  switch (state.status) {
    case "pending":
      return "En attente";
    case "sending":
      return state.progress < 1
        ? `${Math.floor(state.progress * 100)} %`
        : "Vérification…";
    case "added":
      return "Envoyé";
    case "duplicate":
      return "Déjà dans l’album";
    case "cancelled":
      return "Annulé";
    case "failed":
      return failures[state.reason];
  }
}

customElements.define("upload-manager", UploadManagerElement);
