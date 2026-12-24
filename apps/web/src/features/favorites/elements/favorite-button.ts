import { runViewTransition } from "../../../shared/elements/view-transition";
import { setFavorite } from "../api/set-favorite";

class FavoriteButtonElement extends HTMLElement {
  private abort: AbortController | undefined;

  connectedCallback(): void {
    this.abort = new AbortController();
    const button = this.querySelector<HTMLButtonElement>(
      "[data-favorite-button]",
    );
    const mediaId = this.dataset.mediaId;
    if (button === null || mediaId === undefined) {
      return;
    }
    button.addEventListener(
      "click",
      () => {
        void this.toggle(button, mediaId);
      },
      { signal: this.abort.signal },
    );
  }

  disconnectedCallback(): void {
    this.abort?.abort();
  }

  private render(button: HTMLButtonElement, favorite: boolean): void {
    const text = this.querySelector<HTMLElement>("[data-favorite-text]");
    const icon = this.querySelector<HTMLElement>("[data-favorite-icon]");
    button.setAttribute("aria-pressed", String(favorite));
    button.setAttribute(
      "aria-label",
      favorite ? "Retirer des favoris" : "Ajouter aux favoris",
    );
    if (text !== null) {
      text.textContent = favorite ? "Favori" : "Ajouter";
    }
    icon
      ?.querySelector<HTMLElement>("[data-outline]")
      ?.toggleAttribute("hidden", favorite);
    icon
      ?.querySelector<HTMLElement>("[data-filled]")
      ?.toggleAttribute("hidden", !favorite);
    this.dataset.favorite = String(favorite);
  }

  private update(button: HTMLButtonElement, favorite: boolean): Promise<void> {
    return runViewTransition(() => this.render(button, favorite), "control");
  }

  private async toggle(
    button: HTMLButtonElement,
    mediaId: string,
  ): Promise<void> {
    const previous = button.getAttribute("aria-pressed") === "true";
    const next = !previous;
    const status = this.querySelector<HTMLElement>("[data-favorite-status]");
    if (status !== null) {
      status.textContent = "";
    }
    const updating = this.update(button, next);
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    try {
      await updating;
      const favorite = await setFavorite(mediaId, next);
      await this.update(button, favorite);
      if (status !== null) {
        status.textContent = favorite
          ? "Ajouté aux favoris"
          : "Retiré des favoris";
      }
      this.dispatchEvent(
        new CustomEvent("pukapuk:favorite-change", {
          bubbles: true,
          detail: { mediaId, isFavorite: favorite },
        }),
      );
    } catch {
      await this.update(button, previous);
      if (status !== null) {
        status.textContent = "Impossible de modifier le favori. Réessayez.";
      }
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }
}

if (customElements.get("favorite-button") === undefined) {
  customElements.define("favorite-button", FavoriteButtonElement);
}
