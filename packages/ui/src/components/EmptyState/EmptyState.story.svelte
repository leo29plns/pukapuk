<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import Button from "../Button/Button.svelte";
import { type IconName, icons } from "../Icon/icons";
import EmptyState from "./EmptyState.svelte";

export let Hst: HistoireComponents;

const names = Object.keys(icons) as IconName[];
let icon: IconName = "photo";
let title = "Aucune photo";
let message = "Cet album est encore vide.";
</script>

<Hst.Story title="EmptyState">
  <Hst.Variant title="Playground">
    <EmptyState {icon} {title} {message} />
    <svelte:fragment slot="controls">
      <Hst.Select bind:value={icon} options={names} title="icon" />
      <Hst.Text bind:value={title} title="title" />
      <Hst.Text bind:value={message} title="message" />
    </svelte:fragment>
  </Hst.Variant>
  <Hst.Variant title="With an action">
    <EmptyState icon="photo" title="Aucun album" message="Créez-en un pour commencer.">
      <Button variant="primary">Nouvel album</Button>
    </EmptyState>
  </Hst.Variant>
</Hst.Story>
