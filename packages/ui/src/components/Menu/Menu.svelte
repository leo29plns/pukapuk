<script lang="ts">
import type { Snippet } from "svelte";

import type { IconName } from "../Icon/icons";
import IconButton from "../IconButton/IconButton.svelte";
import styles from "./Menu.module.css";

interface Props {
  id: string;
  icon: IconName;
  /** Accessible name of the button that opens the menu. */
  label: string;
  children: Snippet;
}

const { id, icon, label, children }: Props = $props();
</script>

<div class={styles.root}>
  <IconButton {icon} {label} class={styles.trigger} popovertarget={id} />
  <div {id} class={styles.panel} popover="auto">
    {@render children()}
  </div>
</div>
