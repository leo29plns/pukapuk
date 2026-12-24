/** Why a file was not added, which decides what the person can do. */
export type UploadFailure = "too-large" | "unsupported" | "unavailable";

export type UploadState =
  | { status: "pending" | "cancelled" | "added" | "duplicate" }
  | { status: "sending"; progress: number }
  | { status: "failed"; reason: UploadFailure };

export interface UploadItem<File> {
  readonly file: File;
  state: UploadState;
}

export interface UploadTask {
  /** Resolves once the server owns the file. */
  result: Promise<{ duplicate: boolean }>;
  cancel(): void;
}

export interface UploadQueueOptions<File> {
  send(file: File, onProgress: (progress: number) => void): UploadTask;
  failureOf(error: unknown): UploadFailure;
  onChange(item: UploadItem<File>): void;
  concurrency?: number;
}

/** Sends files a few at a time; one failure never stops the others. */
export class UploadQueue<File> {
  readonly items: UploadItem<File>[] = [];
  private readonly tasks = new Map<UploadItem<File>, UploadTask>();

  constructor(private readonly options: UploadQueueOptions<File>) {}

  get busy(): boolean {
    return this.items.some(({ state }) =>
      ["pending", "sending"].includes(state.status),
    );
  }

  add(files: readonly File[]): void {
    for (const file of files) {
      const item: UploadItem<File> = { file, state: { status: "pending" } };
      this.items.push(item);
      this.options.onChange(item);
    }
    this.startNext();
  }

  retry(item: UploadItem<File>): void {
    if (item.state.status === "failed" || item.state.status === "cancelled") {
      this.update(item, { status: "pending" });
      this.startNext();
    }
  }

  cancel(): void {
    for (const item of this.items) {
      if (item.state.status === "pending" || item.state.status === "sending") {
        this.update(item, { status: "cancelled" });
        this.tasks.get(item)?.cancel();
      }
    }
  }

  /** Forgets every file; only meaningful once nothing is being sent. */
  clear(): void {
    this.cancel();
    this.items.length = 0;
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
    this.update(item, { status: "sending", progress: 0 });
    const task = this.options.send(item.file, (progress) => {
      if (item.state.status === "sending") {
        this.update(item, { status: "sending", progress });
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
      this.update(item, state);
    }
  }

  private update(item: UploadItem<File>, state: UploadState): void {
    item.state = state;
    this.options.onChange(item);
  }
}
