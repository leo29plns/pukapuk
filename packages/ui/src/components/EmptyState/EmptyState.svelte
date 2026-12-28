<script lang="ts">
import type { Snippet } from "svelte";

import Icon from "../Icon/Icon.svelte";
import type { IconName } from "../Icon/icons";
import styles from "./EmptyState.module.css";

interface Props {
  icon: IconName;
  title: string;
  message: string;
  /** The page has no other title. */
  pageTitle?: boolean;
  children?: Snippet;
}

const { icon, title, message, pageTitle = false, children }: Props = $props();
</script>

<div class={styles.root}>
  <Icon name={icon} class={styles.icon} />
  <svelte:element this={pageTitle ? "h1" : "h2"} class={styles.title}>
    {title}
  </svelte:element>
  <p>{message}</p>
  {@render children?.()}
</div>
