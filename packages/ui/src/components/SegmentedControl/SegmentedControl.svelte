<script lang="ts">
import styles from "./SegmentedControl.module.css";

interface Props {
  legend: string;
  name: string;
  value: string;
  options: readonly { value: string; label: string }[];
}

const { legend, name, value, options }: Props = $props();
</script>

<fieldset class={styles.root}>
  <legend>{legend}</legend>
  <div class={styles.options}>
    {#each options as option (option.value)}
      <label class={styles.option}>
        <input
          class="visually-hidden"
          type="radio"
          {name}
          value={option.value}
          checked={option.value === value}
        />
        {option.label}
      </label>
    {/each}
  </div>
</fieldset>
