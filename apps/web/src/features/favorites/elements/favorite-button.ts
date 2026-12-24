import { ConnectedElement } from "../../../shared/elements/connected-element";
import { runViewTransition } from "../../../shared/elements/view-transition";
import { setFavorite } from "../api/set-favorite";

/** Toggles a favorite at once and reverts it if the server refuses. */
class FavoriteButtonElement extends ConnectedElement {
  private saving = false;

  protected connect(signal: AbortSignal): void {
    this.button.addEventListener("click", () => void this.toggle(), { signal });
  }

  private get button(): HTMLButtonElement {
    return this.find("button");
  }

  private async toggle(): Promise<void> {
    if (this.saving) {
      return;
    }
    this.saving = true;
    const status = this.find("[data-status]");
    const previous = this.button.getAttribute("aria-pressed") === "true";
    try {
      await this.render(!previous);
      const favorite = await setFavorite(this.dataset.mediaId ?? "", !previous);
      status.textContent = favorite
        ? "Ajouté aux favoris."
        : "Retiré des favoris.";
    } catch {
      await this.render(previous);
      status.textContent = "Le favori n’a pas pu être modifié. Réessayez.";
    } finally {
      this.saving = false;
    }
  }

  private render(favorite: boolean): Promise<void> {
    return runViewTransition(() => {
      this.button.setAttribute("aria-pressed", String(favorite));
    }, "control");
  }
}

customElements.define("favorite-button", FavoriteButtonElement);
