declare namespace App {
  interface Locals {
    /** The signed-in account; null only on pages open to everyone. */
    user: import("@pukapuk/contract/identity").User | null;
    /** Language of the page, with the region of the browser: `fr`, `en-GB`. */
    locale: string;
  }
}

declare namespace astroHTML.JSX {
  interface ScriptHTMLAttributes {
    blocking?: "render";
  }
}
