<script lang="ts">
import type { HTMLButtonAttributes } from "svelte/elements";

import Icon from "../Icon/Icon.svelte";
import type { IconName } from "../Icon/icons";
import styles from "./MenuItem.module.css";

interface Props extends HTMLButtonAttributes {
  icon: IconName;
  /** Makes it a link. */
  href?: string;
  /** Color of the icon. */
  tint?: "blue" | "green" | "orange" | "red" | "gray";
  danger?: boolean;
}

const {
  icon,
  href,
  type = "button",
  danger = false,
  tint = danger ? "red" : "gray",
  class: className,
  children,
  ...attributes
}: Props = $props();
</script>

<svelte:element
  this={href === undefined ? "button" : "a"}
  {...href === undefined ? { type } : { href }}
  {...attributes}
  class={[styles.item, danger && styles.danger, className]}
>
  <span class={[styles.icon, styles[tint]]}><Icon name={icon} /></span>
  {@render children?.()}
</svelte:element>
