<script lang="ts">
import type { Snippet } from "svelte";

import IconButton from "../IconButton/IconButton.svelte";
import styles from "./PageHeader.module.css";

interface Props {
  title: string;
  /** Parent page. Without it, the title sits in the bar and shrinks there. */
  back?: {
    href: string;
    label: string;
    /** Element of this page that the parent page also shows. */
    transitionKey?: string | undefined;
  };
  actions?: Snippet;
  /** Beside the title. */
  titleAction?: Snippet;
  /** Under the title. */
  children?: Snippet;
}

const { title, back, actions, titleAction, children }: Props = $props();
</script>

<div class={styles.bar}>
  {#if back === undefined}
    <h1 class={styles.rootTitle}>{title}</h1>
  {:else}
    <IconButton
      icon="back"
      href={back.href}
      label={back.label}
      data-transition="close"
      data-transition-key={back.transitionKey}
    />
    <span class={styles.compactTitle} aria-hidden="true">{title}</span>
  {/if}
  <div class={styles.actions}>{@render actions?.()}</div>
</div>
{#if back !== undefined}
  <div class={styles.heading}>
    <div class={styles.titleRow}>
      <h1>{title}</h1>
      {@render titleAction?.()}
    </div>
    {@render children?.()}
  </div>
{/if}
