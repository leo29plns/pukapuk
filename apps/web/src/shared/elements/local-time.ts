/** Writes its date in the time zone of the reader, which the server ignores. */
class LocalTimeElement extends HTMLElement {
  connectedCallback(): void {
    const time = this.querySelector("time");
    if (time !== null) {
      time.textContent = new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "long",
        ...(this.hasAttribute("data-hour") ? { timeStyle: "short" } : {}),
      }).format(new Date(time.dateTime));
    }
  }
}

customElements.define("local-time", LocalTimeElement);
