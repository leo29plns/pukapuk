<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import LocalTime from "./LocalTime.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="LocalTime">
  <Hst.Variant title="Date">
    <LocalTime value="2026-08-12T18:30:00.000Z" locale="fr" />
  </Hst.Variant>
  <Hst.Variant title="Date and time">
    <LocalTime value="2026-08-12T18:30:00.000Z" locale="fr" hour />
  </Hst.Variant>
</Hst.Story>
