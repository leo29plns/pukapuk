<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";
import { onTest } from "histoire/client";
import { expect, it } from "vitest";

import Button from "../Button/Button.svelte";
import Sheet from "./Sheet.svelte";

export let Hst: HistoireComponents;

/** Histoire keeps the preview beside the copy that it tests. */
const id = crypto.randomUUID();

onTest(({ canvas }) => {
  const sheet = () => canvas.querySelector("dialog");
  const open = () => canvas.querySelector<HTMLElement>("[data-opens]")?.click();

  it("opens over the page, and closes with its button", () => {
    open();
    expect(sheet()?.matches(":modal")).toBe(true);
    canvas.querySelector<HTMLElement>("[aria-label=Fermer]")?.click();
    expect(sheet()?.open).toBe(false);
  });

  it("closes with a touch beside it, but not inside", () => {
    open();
    const box = sheet()?.getBoundingClientRect();
    const touch = (clientX = 0, clientY = 0) =>
      sheet()?.dispatchEvent(
        new MouseEvent("click", { bubbles: true, clientX, clientY }),
      );
    touch(box && box.x + 5, box && box.y + 5);
    expect(sheet()?.open).toBe(true);
    touch(1, 1);
    expect(sheet()?.open).toBe(false);
  });
});
</script>

<Hst.Story title="Sheet">
  <Hst.Variant title="To open">
    <Button data-opens={id}>Supprimer…</Button>
    <Sheet {id} title="Supprimer l’album ?" closeLabel="Fermer">
      <p>Ses photos seront supprimées aussi.</p>
      <Button variant="danger">Supprimer</Button>
    </Sheet>
  </Hst.Variant>
</Hst.Story>
