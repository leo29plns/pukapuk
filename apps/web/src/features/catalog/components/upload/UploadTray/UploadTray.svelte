<script lang="ts">
import Button from "@pukapuk/ui/Button.svelte";
import IconButton from "@pukapuk/ui/IconButton.svelte";

import { uploadFailure, uploadMedia } from "../../../api/upload-media";
import { MEDIA_ADDED } from "../../../elements/events";
import {
  UploadQueue,
  type UploadState,
} from "../../../lib/upload-queue.svelte";
import { catalogMessages } from "../../../messages";
import styles from "./UploadTray.module.css";

interface Props {
  albumId: string;
  locale: string;
}

const { albumId, locale }: Props = $props();
const t = $derived(catalogMessages(locale));
const percent = $derived(new Intl.NumberFormat(locale, { style: "percent" }));

const queue = new UploadQueue<File>({
  send: (file, onProgress) => uploadMedia(albumId, file, onProgress),
  failureOf: uploadFailure,
  onAdded: () => document.dispatchEvent(new CustomEvent(MEDIA_ADDED)),
});
let input: HTMLInputElement;

const total = $derived(queue.items.length);
const added = $derived(
  queue.items.filter(({ state }) =>
    ["added", "duplicate"].includes(state.status),
  ).length,
);
const summary = $derived(
  queue.busy ? t.upload.sending(total) : t.upload.sent(added, total),
);
const hint = $derived(
  queue.busy ? t.upload.keepOpen : added > 0 ? t.upload.canLeave : "",
);

$effect(() => () => queue.cancel());

function describe(state: UploadState): string {
  switch (state.status) {
    case "sending":
      return state.progress < 1
        ? percent.format(Math.floor(state.progress * 100) / 100)
        : t.upload.states.checking;
    case "failed":
      return t.upload.failures[state.reason];
    default:
      return t.upload.states[state.status];
  }
}

/** Sending again would not help a file that the server refused. */
const canRetry = (state: UploadState): boolean =>
  state.status === "cancelled" ||
  (state.status === "failed" && state.reason === "unavailable");

function choose(event: MouseEvent): void {
  const opener =
    event.target instanceof Element
      ? event.target.closest("[data-upload-open]")
      : null;
  if (opener !== null) {
    event.preventDefault();
    opener.closest<HTMLElement>("[popover]")?.hidePopover();
    input.click();
  }
}

function send(): void {
  queue.add([...(input.files ?? [])]);
  input.value = "";
}

function warnBeforeLeaving(event: BeforeUnloadEvent): void {
  if (queue.busy) {
    event.preventDefault();
  }
}
</script>

<svelte:window onbeforeunload={warnBeforeLeaving} />
<svelte:document onclick={choose} />

<input
  bind:this={input}
  type="file"
  accept="image/*,video/*,.heic,.heif"
  aria-label={t.upload.files}
  multiple
  hidden
  onchange={send}
  data-upload-input
/>

<section
  class={styles.tray}
  aria-label={t.upload.label}
  hidden={queue.complete}
  data-upload-tray
>
  <header class={styles.header}>
    <div class={styles.summary} role="status">
      {#if !queue.complete}
        <p>{summary}</p>
        {#if hint}<p class={styles.hint}>{hint}</p>{/if}
      {/if}
    </div>
    {#if queue.busy}
      <Button onclick={() => queue.cancel()}>{t.cancel}</Button>
    {:else}
      <IconButton
        icon="close"
        label={t.upload.close}
        variant="plain"
        onclick={() => queue.clear()}
      />
    {/if}
  </header>
  <ul class={styles.list}>
    {#each queue.items as item (item)}
      <li class={styles.item} data-state={item.state.status}>
        <span class={styles.name}>{item.file.name}</span>
        <span class={styles.state}>{describe(item.state)}</span>
        {#if canRetry(item.state)}
          <Button onclick={() => queue.retry(item)}>{t.retry}</Button>
        {/if}
        {#if item.state.status === "sending"}
          <progress
            class={styles.progress}
            max="1"
            value={item.state.progress}
            aria-label={t.upload.progress(item.file.name)}
          ></progress>
        {/if}
      </li>
    {/each}
  </ul>
</section>
