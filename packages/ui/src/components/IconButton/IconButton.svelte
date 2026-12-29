<script lang="ts">
import type { HTMLButtonAttributes } from "svelte/elements";

import Icon from "../Icon/Icon.svelte";
import type { IconName } from "../Icon/icons";
import styles from "./IconButton.module.css";

interface Props extends HTMLButtonAttributes {
  icon?: IconName;
  label: string;
  /** Makes it a link. */
  href?: string;
  download?: string;
  /** Flat inside a panel, colored to start a video. */
  variant?: "raised" | "plain" | "play";
}

const {
  icon,
  label,
  href,
  type = "button",
  variant = "raised",
  class: className,
  children,
  ...attributes
}: Props = $props();
</script>

<svelte:element
  this={href === undefined ? "button" : "a"}
  aria-label={label}
  {...href === undefined ? { type } : { href }}
  {...attributes}
  class={[styles.button, styles[variant], className]}
>
  {#if icon !== undefined}<Icon name={icon} />{/if}{@render children?.()}
</svelte:element>
