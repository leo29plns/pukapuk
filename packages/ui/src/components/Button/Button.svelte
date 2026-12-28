<script lang="ts">
import type { HTMLButtonAttributes } from "svelte/elements";

import styles from "./Button.module.css";

/** For a Svelte component: the same button as `Button.astro`. */
interface Props extends HTMLButtonAttributes {
  variant?: "primary" | "secondary" | "danger";
}

const {
  variant = "secondary",
  class: className,
  children,
  ...attributes
}: Props = $props();
</script>

<button
  type="button"
  {...attributes}
  class={[styles.button, styles[variant], className]}
>
  {@render children?.()}
</button>
