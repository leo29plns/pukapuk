<script lang="ts">
import type { Snippet } from "svelte";
import type {
  HTMLInputAttributes,
  HTMLTextareaAttributes,
} from "svelte/elements";

import styles from "./TextField.module.css";

type Attributes = Omit<
  HTMLInputAttributes & HTMLTextareaAttributes,
  "class" | "children"
>;

interface Props extends Attributes {
  label: string;
  /** Only used once per page, as it also identifies the field. */
  name: string;
  type?: "text" | "password";
  /** Takes several lines, and grows with them. */
  multiline?: boolean;
  value?: string;
  /** At the end of the field. */
  action?: Snippet;
}

const {
  label,
  name,
  type = "text",
  multiline = false,
  value,
  required = true,
  action,
  ...attributes
}: Props = $props();
const id = $derived(`field-${name}`);
</script>

<div class={styles.field}>
  <label for={id}>{label}</label>
  <div class={styles.control}>
    {#if multiline}
      <textarea
        {id}
        class={[styles.input, styles.multiline]}
        {name}
        rows="2"
        {required}
        {...attributes}
        value={value ?? ""}
      ></textarea>
    {:else}
      <input {id} class={styles.input} {type} {name} {value} {required} {...attributes} />
    {/if}
    {@render action?.()}
  </div>
</div>
