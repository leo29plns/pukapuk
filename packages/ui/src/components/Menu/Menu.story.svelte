<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";
import { onTest } from "histoire/client";
import { expect, it } from "vitest";

import MenuItem from "../MenuItem/MenuItem.svelte";
import Menu from "./Menu.svelte";

export let Hst: HistoireComponents;

/** Histoire keeps the preview beside the copy that it tests. */
const id = crypto.randomUUID();

onTest(({ canvas }) => {
  const menu = () => canvas.querySelector<HTMLElement>("[popover]");

  it("opens from its button, and closes with a touch anywhere else", () => {
    canvas.querySelector("button")?.click();
    expect(menu()?.matches(":popover-open")).toBe(true);
    document.body.dispatchEvent(
      new PointerEvent("pointerup", { bubbles: true }),
    );
    expect(menu()?.matches(":popover-open")).toBe(false);
  });
});
</script>

<Hst.Story title="Menu">
  <Hst.Variant title="Album">
    <Menu {id} icon="more" label="Autres actions">
      <MenuItem icon="rename" tint="orange">Nom et petit mot</MenuItem>
      <MenuItem icon="qrcode" tint="blue">QR code</MenuItem>
      <MenuItem icon="trash" danger>Supprimer l’album</MenuItem>
    </Menu>
  </Hst.Variant>
</Hst.Story>
