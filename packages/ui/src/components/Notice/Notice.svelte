<script lang="ts">
import type { Snippet } from "svelte";

import styles from "./Notice.module.css";

interface Props {
  tone?: "danger" | "success";
  children: Snippet;
}

const { tone = "danger", children }: Props = $props();
</script>

<p
  class={[styles.notice, styles[tone]]}
  role={tone === "danger" ? "alert" : "status"}
>
  {@render children()}
</p>
