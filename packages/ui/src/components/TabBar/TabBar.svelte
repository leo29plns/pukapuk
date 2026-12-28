<script lang="ts">
import Icon from "../Icon/Icon.svelte";
import type { IconName } from "../Icon/icons";
import styles from "./TabBar.module.css";

interface Props {
  label: string;
  tabs: readonly { href: string; icon: IconName; label: string }[];
  /** Path of the page shown. */
  current: string;
}

const { label, tabs, current }: Props = $props();
</script>

<nav class={styles.bar} aria-label={label}>
  {#each tabs as tab (tab.href)}
    <a
      class={styles.tab}
      href={tab.href}
      aria-current={current === tab.href ? "page" : undefined}
    >
      <Icon name={tab.icon} />
      {tab.label}
    </a>
  {/each}
</nav>
