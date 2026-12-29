declare namespace App {
  interface Locals {
    /** The signed-in account; null only on pages open to everyone. */
    user: import("@pukapuk/contract/identity").User | null;
  }
}

declare namespace astroHTML.JSX {
  interface ScriptHTMLAttributes {
    blocking?: "render";
  }
}
