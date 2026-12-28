<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import { type IconName, icons } from "../Icon/icons";
import IconButton from "./IconButton.svelte";

export let Hst: HistoireComponents;

const names = Object.keys(icons) as IconName[];
let icon: IconName = "more";
let variant: "raised" | "plain" | "play" = "raised";
let disabled = false;
</script>

<Hst.Story title="IconButton">
  <Hst.Variant title="À régler">
    <IconButton {icon} {variant} {disabled} label="Exemple" />
    <svelte:fragment slot="controls">
      <Hst.Select bind:value={icon} options={names} title="icon" />
      <Hst.Select bind:value={variant} options={["raised", "plain", "play"]} title="variant" />
      <Hst.Checkbox bind:value={disabled} title="disabled" />
    </svelte:fragment>
  </Hst.Variant>
  <Hst.Variant title="En relief"><IconButton icon="more" label="Autres actions" /></Hst.Variant>
  <Hst.Variant title="À plat"><IconButton icon="close" label="Fermer" variant="plain" /></Hst.Variant>
  <Hst.Variant title="Lecture"><IconButton icon="play" label="Lire la vidéo" variant="play" /></Hst.Variant>
</Hst.Story>
