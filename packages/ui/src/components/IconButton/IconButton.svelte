<script lang="ts">
import type { HTMLButtonAttributes } from "svelte/elements";

import styles from "./IconButton.module.css";

/** For a Svelte component: the same button as `IconButton.astro`. */
interface Props extends HTMLButtonAttributes {
  /** SVG source, exported on its own by `icons`. */
  icon: string;
  label: string;
  variant?: "raised" | "plain" | "play";
}

const {
  icon,
  label,
  variant = "raised",
  class: className,
  ...attributes
}: Props = $props();
</script>

<button
  type="button"
  aria-label={label}
  {...attributes}
  class={[styles.button, styles[variant], className]}
>
  {@html icon}
</button>
