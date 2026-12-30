<script lang="ts">
import type { ComponentProps } from "svelte";

import Icon from "../Icon/Icon.svelte";
import IconButton from "../IconButton/IconButton.svelte";
import TextField from "../TextField/TextField.svelte";
import styles from "./PasswordField.module.css";

type FieldProps = Omit<
  ComponentProps<typeof TextField>,
  "type" | "multiline" | "action"
>;

const {
  toggleLabel,
  ...field
}: FieldProps & {
  /** Accessible name of the button that shows the password. */
  toggleLabel: string;
} = $props();
</script>

<password-field class={styles.root}>
  <TextField type="password" spellcheck="false" autocapitalize="none" {...field}>
    {#snippet action()}
      <IconButton
        class={[styles.toggle, "needs-script"]}
        label={toggleLabel}
        aria-pressed="false"
        variant="plain"
        data-password-toggle
      >
        <Icon name="show" class={styles.off} />
        <Icon name="hide" class={styles.on} />
      </IconButton>
    {/snippet}
  </TextField>
</password-field>
