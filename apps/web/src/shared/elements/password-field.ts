import { ConnectedElement } from "./connected-element";

/** Lets people check the password they type. */
class PasswordFieldElement extends ConnectedElement {
  protected connect(signal: AbortSignal): void {
    const input = this.find<HTMLInputElement>("input");
    const toggle = this.find<HTMLButtonElement>("[data-password-toggle]");
    const show = (visible: boolean): void => {
      input.type = visible ? "text" : "password";
      toggle.setAttribute("aria-pressed", String(visible));
    };
    toggle.addEventListener("click", () => show(input.type === "password"), {
      signal,
    });
    // Browsers remember the text fields that a form sends.
    input.form?.addEventListener("submit", () => show(false), { signal });
  }
}

customElements.define("password-field", PasswordFieldElement);
