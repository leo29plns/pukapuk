<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import TextField from "./TextField.svelte";

export let Hst: HistoireComponents;

let label = "Nom de l’album";
let placeholder = "Vacances, famille, souvenirs…";
let multiline = false;
let required = true;
</script>

<Hst.Story title="TextField">
  <Hst.Variant title="À régler">
    <TextField name="example" {label} {placeholder} {multiline} {required} />
    <svelte:fragment slot="controls">
      <Hst.Text bind:value={label} title="label" />
      <Hst.Text bind:value={placeholder} title="placeholder" />
      <Hst.Checkbox bind:value={multiline} title="multiline" />
      <Hst.Checkbox bind:value={required} title="required" />
    </svelte:fragment>
  </Hst.Variant>
  <Hst.Variant title="Une ligne"><TextField label="Nom de l’album" name="title" value="Balades" /></Hst.Variant>
  <Hst.Variant title="Plusieurs lignes">
    <TextField
      label="Petit mot"
      name="note"
      multiline
      value={"Trois jours de pluie,\net alors ?"}
      required={false}
    />
  </Hst.Variant>
</Hst.Story>
