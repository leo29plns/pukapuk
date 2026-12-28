<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import IconButton from "../IconButton/IconButton.svelte";
import PageHeader from "./PageHeader.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="PageHeader">
  <Hst.Variant title="Page principale">
    <PageHeader title="Albums">
      {#snippet actions()}<IconButton icon="plus" label="Nouvel album" />{/snippet}
    </PageHeader>
  </Hst.Variant>
  <Hst.Variant title="Avec un retour">
    <PageHeader title="Balades" back={{ href: "#albums", label: "Retour aux albums" }}>
      {#snippet actions()}<IconButton icon="more" label="Autres actions" />{/snippet}
      <p>3 éléments</p>
    </PageHeader>
  </Hst.Variant>
</Hst.Story>
