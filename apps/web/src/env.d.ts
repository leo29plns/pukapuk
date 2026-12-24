declare namespace App {
  interface Locals {
    /** The signed-in account; null only on pages open to everyone. */
    user: import("@pukapuk/shared").User | null;
  }
}
