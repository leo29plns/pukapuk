<script lang="ts">
import { apiMediaThumbnailPath, viewerPath } from "@pukapuk/contract/catalog";
import { onMount, tick } from "svelte";

import { type FilmstripItem, getFilmstrip } from "../../../api/filmstrip";
import { MEDIA_SHOWN } from "../../../elements/events";
import { CURRENT_GAP, gapBefore, visibleRange } from "../../../lib/filmstrip";
import { catalogMessages } from "../../../messages";
import styles from "./Filmstrip.module.css";

interface Props {
  /** The media around the current one: the server does not send the others. */
  around: FilmstripItem[];
  /** Position of the first of them in the whole collection. */
  start: number;
  total: number;
  mediaId: string;
  collectionPath: string;
  /** API path of the whole collection. */
  source: string;
  locale: string;
}

const { around, start, total, mediaId, collectionPath, source, locale }: Props =
  $props();
const t = $derived(catalogMessages(locale));

let strip: HTMLElement;
let list: HTMLElement;
let all = $state.raw<FilmstripItem[]>();
let shownId = $derived(mediaId);
/** Without a script, the strip only has room for what the server sent. */
let view = $state.raw({ scrollLeft: 0, width: 0, pitch: 0 });

const ready = $derived(view.pitch > 0);
const items = $derived(all ?? around);
/** Position of the first item, then of the first place in the strip. */
const offset = $derived(all === undefined ? start : 0);
const origin = $derived(ready ? 0 : start);
const count = $derived(ready ? (all?.length ?? total) : around.length);
const current = $derived(offset + items.findIndex(({ id }) => id === shownId));
const visible = $derived.by(() => {
  const placed = items.map((item, index) => ({
    ...item,
    position: offset + index,
  }));
  if (!ready) {
    return placed;
  }
  const { first, last } = visibleRange(view, count);
  return placed.slice(Math.max(0, first - offset), Math.max(0, last - offset));
});

onMount(() => {
  view = {
    scrollLeft: 0,
    width: strip.clientWidth,
    pitch: list.clientWidth / (around.length + 2 * CURRENT_GAP),
  };
  void center("instant");
  void load();
});

async function load(): Promise<void> {
  if (around.length === total) {
    return;
  }
  const before = current;
  try {
    all = await getFilmstrip(source);
  } catch {
    // The media around the first one remain; the arrows lead to the others.
    return;
  }
  if (current !== before) {
    await center("instant");
  }
}

async function center(behavior: ScrollBehavior): Promise<void> {
  const left = (current + CURRENT_GAP) * view.pitch;
  if (behavior === "instant") {
    view = { ...view, scrollLeft: left };
  }
  await tick();
  strip.scrollTo({ left, behavior });
}

function measure(): void {
  view = {
    ...view,
    scrollLeft: strip.scrollLeft,
    width: strip.clientWidth,
  };
}

function follow(): void {
  const id = decodeURIComponent(location.pathname.split("/").at(-1) ?? "");
  if (items.some((item) => item.id === id)) {
    shownId = id;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    void center(still ? "instant" : "smooth");
  }
}

$effect(() => {
  document.addEventListener(MEDIA_SHOWN, follow);
  return () => document.removeEventListener(MEDIA_SHOWN, follow);
});
</script>

<svelte:window onresize={measure} />

<nav
  bind:this={strip}
  class={styles.strip}
  aria-label={t.viewer.others}
  onscroll={measure}
  data-viewer-strip
>
  <div bind:this={list} class={styles.list} style:--count={count + 2 * CURRENT_GAP}>
    {#each visible as { id, kind, position } (id)}
      <a
        class={styles.thumbnail}
        style:--place={position - origin}
        style:--gap={gapBefore(position, current)}
        href={viewerPath(collectionPath, id)}
        aria-label={t.mediaName(kind, position + 1)}
        aria-current={id === shownId ? "true" : undefined}
        data-viewer-link=""
      >
        <img class="skeleton" src={apiMediaThumbnailPath(id)} alt="" loading="lazy" />
      </a>
    {/each}
  </div>
</nav>
