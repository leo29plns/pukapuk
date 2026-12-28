<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import Button from "../Button/Button.svelte";
import Sheet from "./Sheet.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="Sheet">
  <Hst.Variant title="À ouvrir">
    <Button data-opens="story-sheet">Supprimer…</Button>
    <Sheet id="story-sheet" title="Supprimer l’album ?">
      <p>Ses photos seront supprimées aussi.</p>
      <Button variant="danger">Supprimer</Button>
    </Sheet>
  </Hst.Variant>
</Hst.Story>
