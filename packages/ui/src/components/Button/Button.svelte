<script lang="ts">
import type { HTMLButtonAttributes } from "svelte/elements";

import styles from "./Button.module.css";

interface Props extends HTMLButtonAttributes {
  /** Makes it a link. */
  href?: string;
  variant?: "primary" | "secondary" | "danger";
}

const {
  href,
  variant = "secondary",
  type = "button",
  class: className,
  children,
  ...attributes
}: Props = $props();
</script>

<svelte:element
  this={href === undefined ? "button" : "a"}
  {...href === undefined ? { type } : { href }}
  {...attributes}
  class={[styles.button, styles[variant], className]}
>
  {@render children?.()}
</svelte:element>
