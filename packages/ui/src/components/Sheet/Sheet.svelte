<script lang="ts">
import type { HTMLDialogAttributes } from "svelte/elements";

import IconButton from "../IconButton/IconButton.svelte";
import styles from "./Sheet.module.css";

interface Props extends Omit<HTMLDialogAttributes, "class"> {
  /** Referenced by the `data-opens` attribute of its openers. */
  id: string;
  title: string;
  /** Accessible name of the button that closes it. */
  closeLabel: string;
}

const { id, title, closeLabel, children, ...attributes }: Props = $props();
</script>

<dialog {id} class={styles.sheet} aria-labelledby={`${id}-title`} {...attributes}>
  <form method="dialog" class={styles.header}>
    <h2 id={`${id}-title`}>{title}</h2>
    <IconButton
      type="submit"
      icon="close"
      label={closeLabel}
      variant="plain"
      formnovalidate
    />
  </form>
  {@render children?.()}
</dialog>
