import { Injectable, type OnApplicationShutdown } from "@nestjs/common";

/** Runs conversions one at a time and interrupts them when the application stops. */
@Injectable()
export class MediaProcessingQueue implements OnApplicationShutdown {
  private readonly controller = new AbortController();
  private tail: Promise<void> = Promise.resolve();

  get stopped(): boolean {
    return this.controller.signal.aborted;
  }

  run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const { signal } = this.controller;
    const result = this.tail.then(() => {
      signal.throwIfAborted();
      return operation(signal);
    });
    this.tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  async onApplicationShutdown(): Promise<void> {
    this.controller.abort();
    await this.tail;
  }
}
