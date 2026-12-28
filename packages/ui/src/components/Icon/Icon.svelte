<script lang="ts">
import styles from "./Icon.module.css";
import { type IconName, icons } from "./icons";

interface Props {
  name: IconName;
  class?: string | undefined;
}

const { name, class: className }: Props = $props();
const content = $derived(
  icons[name].replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, ""),
);
const filled = $derived(name === "star-filled" || name === "play");
</script>

<svg
  class={[styles.icon, filled ? styles.filled : styles.outline, className]}
  viewBox="0 0 24 24"
  aria-hidden="true"
>
  {@html content}
</svg>
