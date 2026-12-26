/** Why a file was not added, which decides what the person can do. */
export type UploadFailure = "too-large" | "unsupported" | "unavailable";

export type UploadState =
  | { status: "pending" | "cancelled" | "added" | "duplicate" }
  | { status: "sending"; progress: number }
  | { status: "failed"; reason: UploadFailure };

export class UploadItem<File> {
  state = $state.raw<UploadState>({ status: "pending" });

  constructor(readonly file: File) {}

  get active(): boolean {
    return this.state.status === "pending" || this.state.status === "sending";
  }
}

export interface UploadTask {
  /** Resolves once the server owns the file. */
  result: Promise<{ duplicate: boolean }>;
  cancel(): void;
}

export interface UploadQueueOptions<File> {
  send(file: File, onProgress: (progress: number) => void): UploadTask;
  failureOf(error: unknown): UploadFailure;
  onAdded?(): void;
  concurrency?: number;
}

/**
 * Sends files a few at a time; one failure never stops the others. The interface
 * follows the state of each file.
 */
export class UploadQueue<File> {
  items = $state.raw<readonly UploadItem<File>[]>([]);
  private readonly tasks = new Map<UploadItem<File>, UploadTask>();

  constructor(private readonly options: UploadQueueOptions<File>) {}

  get busy(): boolean {
    return this.items.some(({ active }) => active);
  }

  /** Whether every file is in the album, so that there is nothing left to say. */
  get complete(): boolean {
    return this.items.every(({ state }) => state.status === "added");
  }

  add(files: readonly File[]): void {
    const kept = this.complete ? [] : this.items;
    this.items = [...kept, ...files.map((file) => new UploadItem(file))];
    this.startNext();
  }

  retry(item: UploadItem<File>): void {
    if (item.state.status === "failed" || item.state.status === "cancelled") {
      item.state = { status: "pending" };
      this.startNext();
    }
  }

  cancel(): void {
    for (const item of this.items) {
      if (item.active) {
        item.state = { status: "cancelled" };
        this.tasks.get(item)?.cancel();
      }
    }
  }

  /** Forgets every file; only meaningful once nothing is being sent. */
  clear(): void {
    this.cancel();
    this.items = [];
  }

  private startNext(): void {
    while (this.tasks.size < (this.options.concurrency ?? 2)) {
      const item = this.items.find(({ state }) => state.status === "pending");
      if (item === undefined) {
        return;
      }
      void this.send(item);
    }
  }

  private async send(item: UploadItem<File>): Promise<void> {
    item.state = { status: "sending", progress: 0 };
    const task = this.options.send(item.file, (progress) => {
      if (item.state.status === "sending") {
        item.state = { status: "sending", progress };
      }
    });
    this.tasks.set(item, task);
    try {
      const { duplicate } = await task.result;
      this.settle(item, { status: duplicate ? "duplicate" : "added" });
    } catch (error) {
      this.settle(item, {
        status: "failed",
        reason: this.options.failureOf(error),
      });
    } finally {
      this.tasks.delete(item);
      this.startNext();
    }
  }

  /** A cancelled file stays cancelled, whatever its request ends with. */
  private settle(item: UploadItem<File>, state: UploadState): void {
    if (item.state.status !== "cancelled") {
      item.state = state;
      if (state.status === "added") {
        this.options.onAdded?.();
      }
    }
  }
}
