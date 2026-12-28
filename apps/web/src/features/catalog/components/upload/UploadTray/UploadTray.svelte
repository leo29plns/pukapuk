<script lang="ts">
import closeIcon from "@tabler/icons/outline/x.svg?raw";

import button from "../../../../../shared/components/Button/Button.module.css";
import iconButton from "../../../../../shared/components/IconButton/IconButton.module.css";
import { uploadFailure, uploadMedia } from "../../../api/upload-media";
import { MEDIA_ADDED } from "../../../elements/events";
import {
  type UploadFailure,
  UploadQueue,
  type UploadState,
} from "../../../lib/upload-queue.svelte";
import styles from "./UploadTray.module.css";

interface Props {
  albumId: string;
}

const { albumId }: Props = $props();

const failures: Record<UploadFailure, string> = {
  "too-large": "Fichier trop volumineux.",
  unsupported:
    "Format non pris en charge. Choisissez un fichier JPEG, PNG, WebP, HEIC, MP4 ou MOV.",
  unavailable: "L’envoi a échoué. Vérifiez la connexion puis réessayez.",
};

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
  queue.busy
    ? `Envoi de ${total} fichier${total > 1 ? "s" : ""}…`
    : `${added} fichier${added > 1 ? "s" : ""} sur ${total} dans l’album`,
);
const hint = $derived(
  queue.busy
    ? "Gardez cette page ouverte pendant l’envoi."
    : added > 0
      ? "Vous pouvez quitter cette page : la suite se fait en arrière-plan."
      : "",
);

$effect(() => () => queue.cancel());

function describe(state: UploadState): string {
  switch (state.status) {
    case "pending":
      return "En attente";
    case "sending":
      return state.progress < 1
        ? `${Math.floor(state.progress * 100)} %`
        : "Vérification…";
    case "added":
      return "Envoyé";
    case "duplicate":
      return "Déjà dans l’album";
    case "cancelled":
      return "Annulé";
    case "failed":
      return failures[state.reason];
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
  aria-label="Photos et vidéos"
  multiple
  hidden
  onchange={send}
  data-upload-input
/>

<section
  class={styles.tray}
  aria-label="Envois"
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
      <button
        type="button"
        class={[button.button, button.secondary]}
        onclick={() => queue.cancel()}
      >
        Annuler
      </button>
    {:else}
      <button
        type="button"
        class={[iconButton.button, iconButton.plain]}
        aria-label="Fermer les envois"
        onclick={() => queue.clear()}
      >
        {@html closeIcon}
      </button>
    {/if}
  </header>
  <ul class={styles.list}>
    {#each queue.items as item (item)}
      <li class={styles.item} data-state={item.state.status}>
        <span class={styles.name}>{item.file.name}</span>
        <span class={styles.state}>{describe(item.state)}</span>
        {#if canRetry(item.state)}
          <button
            type="button"
            class={[button.button, button.secondary]}
            onclick={() => queue.retry(item)}
          >
            Réessayer
          </button>
        {/if}
        {#if item.state.status === "sending"}
          <progress
            class={styles.progress}
            max="1"
            value={item.state.progress}
            aria-label={`Envoi de ${item.file.name}`}
          ></progress>
        {/if}
      </li>
    {/each}
  </ul>
</section>
