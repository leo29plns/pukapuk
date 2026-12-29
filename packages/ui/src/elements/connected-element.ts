/**
 * Base of the custom elements. Listeners registered with the signal given to
 * `connect` are removed when the element leaves the page.
 */
export abstract class ConnectedElement extends HTMLElement {
  #controller: AbortController | undefined;

  connectedCallback(): void {
    this.#controller = new AbortController();
    this.connect(this.#controller.signal);
  }

  disconnectedCallback(): void {
    this.#controller?.abort();
  }

  protected abstract connect(signal: AbortSignal): void;

  /** Returns a descendant that the server always renders. */
  protected find<T extends Element>(selector: string): T {
    const element = this.querySelector<T>(selector);
    if (element === null) {
      throw new Error(`<${this.localName}> has no ${selector}`);
    }
    return element;
  }
}
