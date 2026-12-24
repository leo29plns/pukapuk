import type { AddMediaResponse, Media } from "@pukapuk/shared";

import {
  ApiRequestError,
  type ApiUploadTask,
} from "../../../shared/api/client";
import { addMedia, getBrowserAlbum } from "../api/albums-browser";

interface UploadItem {
  file: File;
  root: HTMLLIElement;
  progress: HTMLProgressElement;
  status: HTMLSpanElement;
  retry: HTMLButtonElement;
}

class UploadManagerElement extends HTMLElement {
  private abort: AbortController | undefined;
  private current: ApiUploadTask<AddMediaResponse> | undefined;
  private readonly items = new Map<HTMLButtonElement, UploadItem>();
  private pollTimer: ReturnType<typeof setTimeout> | undefined;
  private wake: (() => void) | undefined;
  private cancelled = false;
  private busy = false;

  connectedCallback(): void {
    this.abort = new AbortController();
    const signal = this.abort.signal;
    const form = this.querySelector<HTMLFormElement>("[data-upload-form]");
    form?.addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        void this.start();
      },
      { signal },
    );
    const input = this.querySelector<HTMLInputElement>("[data-upload-input]");
    const pick = this.querySelector<HTMLButtonElement>("[data-upload-pick]");
    if (input !== null && pick !== null) {
      this.dataset.enhanced = "true";
      pick.hidden = false;
      pick.addEventListener("click", () => input.click(), { signal });
      input.addEventListener(
        "change",
        () => {
          if ((input.files?.length ?? 0) > 0) {
            void this.start();
          }
        },
        { signal },
      );
    }
    this.querySelector<HTMLButtonElement>(
      "[data-upload-cancel]",
    )?.addEventListener("click", () => this.cancelUpload(), { signal });
    this.querySelector<HTMLUListElement>(
      "[data-upload-list]",
    )?.addEventListener(
      "click",
      (event) => {
        if (!(event.target instanceof Element)) {
          return;
        }
        const button = event.target.closest<HTMLButtonElement>(
          "[data-upload-retry]",
        );
        const item = button === null ? undefined : this.items.get(button);
        if (item !== undefined) {
          void this.start(item);
        }
      },
      { signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
    this.cancelUpload();
  }

  private async start(retryItem?: UploadItem): Promise<void> {
    if (this.busy) {
      return;
    }
    const input = this.querySelector<HTMLInputElement>("[data-upload-input]");
    const list = this.querySelector<HTMLUListElement>("[data-upload-list]");
    if (input === null || list === null) {
      return;
    }
    let items: UploadItem[];
    if (retryItem !== undefined) {
      items = [retryItem];
    } else {
      this.items.clear();
      list.replaceChildren();
      items = Array.from(input.files ?? []).map((file) =>
        this.createItem(file, list),
      );
    }
    if (items.length === 0) {
      this.status("Choisissez au moins un fichier.");
      return;
    }

    this.busy = true;
    this.cancelled = false;
    this.setBusy(true);
    const total = items.reduce((sum, item) => sum + item.file.size, 0);
    let completedBytes = 0;
    let completedFiles = 0;
    this.summary(total, completedBytes, completedFiles, items.length);

    for (const item of items) {
      if (this.cancelled) {
        this.setState(item, "cancelled", "Annulé.");
        continue;
      }
      await this.uploadOne(item, (ratio) => {
        this.summary(
          total,
          completedBytes + ratio * item.file.size,
          completedFiles,
          items.length,
        );
      });
      completedBytes += item.file.size;
      completedFiles += 1;
      this.summary(total, completedBytes, completedFiles, items.length);
    }

    this.busy = false;
    this.setBusy(false);
    input.value = "";
    if (this.cancelled) {
      this.status("Envoi annulé. Vous pouvez réessayer.");
    } else {
      this.status("");
      const done = this.querySelector<HTMLAnchorElement>("[data-upload-done]");
      if (done !== null) {
        done.hidden = false;
      }
    }
  }

  private async uploadOne(
    item: UploadItem,
    onProgress: (ratio: number) => void,
  ): Promise<void> {
    const albumId = this.dataset.albumId;
    if (albumId === undefined) {
      throw new Error("Missing album identifier");
    }
    this.setState(item, "uploading", "Envoi…");
    item.progress.value = 0;
    item.retry.hidden = true;
    const task = addMedia(albumId, item.file, (loaded, total) => {
      const ratio = total > 0 ? Math.min(1, loaded / total) : 0;
      item.progress.value = ratio * 100;
      onProgress(ratio);
    });
    this.current = task;
    try {
      const response = await task.promise;
      const result = Array.isArray(response) ? response[0] : response;
      if (result === undefined) {
        throw new Error("Missing upload result");
      }
      item.progress.value = 100;
      onProgress(1);
      if (result.duplicate) {
        this.setState(item, "duplicate", "Doublon ignoré.");
        return;
      }
      this.setState(item, "processing", "Conversion en arrière-plan…");
      item.progress.removeAttribute("value");
      const media = await this.waitForMedia(albumId, result.media.id);
      if (media.status === "ready") {
        item.progress.value = 100;
        this.setState(item, "ready", "Prêt.");
      } else {
        this.setState(item, "failed", "Échec de conversion. Réessayez.");
        item.retry.hidden = false;
      }
    } catch (error) {
      if (
        this.cancelled ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        this.setState(item, "cancelled", "Annulé.");
      } else if (error instanceof ApiRequestError && error.status === 415) {
        this.setState(
          item,
          "failed",
          "Format non pris en charge. Formats acceptés : JPEG, PNG, WebP, HEIC, MP4 et MOV.",
        );
        item.retry.hidden = true;
      } else {
        this.setState(item, "failed", "Échec de l’envoi. Réessayez.");
        item.retry.hidden = false;
      }
    } finally {
      this.current = undefined;
    }
  }

  private async waitForMedia(albumId: string, id: string): Promise<Media> {
    while (!this.cancelled) {
      const album = await getBrowserAlbum(albumId);
      const media = album.media.find((item) => item.id === id);
      if (media === undefined) {
        throw new Error("Uploaded media not found");
      }
      if (media.status !== "processing") {
        return media;
      }
      await new Promise<void>((resolve) => {
        this.wake = resolve;
        this.pollTimer = setTimeout(() => {
          this.wake = undefined;
          resolve();
        }, 500);
      });
    }
    throw new DOMException("Upload aborted", "AbortError");
  }

  private createItem(file: File, list: HTMLUListElement): UploadItem {
    const root = document.createElement("li");
    root.dataset.uploadItem = "";
    root.dataset.state = "pending";
    const name = document.createElement("span");
    name.textContent = file.name;
    const progress = document.createElement("progress");
    progress.max = 100;
    progress.value = 0;
    progress.setAttribute("aria-label", `Progression de ${file.name}`);
    const status = document.createElement("span");
    status.textContent = "En attente.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.dataset.uploadRetry = "";
    retry.textContent = "Réessayer";
    retry.hidden = true;
    root.append(name, progress, status, retry);
    list.append(root);
    const item = { file, root, progress, status, retry };
    this.items.set(retry, item);
    return item;
  }

  private setState(item: UploadItem, state: string, message: string): void {
    item.root.dataset.state = state;
    item.status.textContent = message;
  }

  private setBusy(busy: boolean): void {
    const input = this.querySelector<HTMLInputElement>("[data-upload-input]");
    const pick = this.querySelector<HTMLButtonElement>("[data-upload-pick]");
    const submit = this.querySelector<HTMLButtonElement>(
      '[data-upload-form] button[type="submit"]',
    );
    const cancel = this.querySelector<HTMLButtonElement>(
      "[data-upload-cancel]",
    );
    const summary = this.querySelector<HTMLElement>("[data-upload-summary]");
    const done = this.querySelector<HTMLAnchorElement>("[data-upload-done]");
    if (input !== null) {
      input.disabled = busy;
    }
    if (pick !== null) {
      pick.disabled = busy;
    }
    if (submit !== null) {
      submit.disabled = busy;
    }
    if (cancel !== null) {
      cancel.hidden = !busy;
    }
    if (summary !== null) {
      summary.hidden = !busy && summary.hidden;
    }
    if (done !== null && busy) {
      done.hidden = true;
    }
  }

  private summary(
    total: number,
    loaded: number,
    completed: number,
    count: number,
  ): void {
    const summary = this.querySelector<HTMLElement>("[data-upload-summary]");
    const progress = this.querySelector<HTMLProgressElement>(
      "[data-upload-global]",
    );
    const label = this.querySelector<HTMLElement>("[data-upload-count]");
    if (summary !== null) {
      summary.hidden = false;
    }
    if (progress !== null) {
      progress.value = total > 0 ? (loaded / total) * 100 : 0;
    }
    if (label !== null) {
      label.textContent = `${completed} / ${count} fichier${count > 1 ? "s" : ""} envoyé${completed > 1 ? "s" : ""}`;
    }
  }

  private status(message: string): void {
    const status = this.querySelector<HTMLElement>("[data-upload-status]");
    if (status !== null) {
      status.textContent = message;
    }
  }

  private cancelUpload(): void {
    this.cancelled = true;
    this.current?.cancel();
    if (this.pollTimer !== undefined) {
      clearTimeout(this.pollTimer);
      this.pollTimer = undefined;
    }
    this.wake?.();
    this.wake = undefined;
  }
}

if (customElements.get("upload-manager") === undefined) {
  customElements.define("upload-manager", UploadManagerElement);
}
