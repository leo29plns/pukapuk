<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import MenuItem from "./MenuItem.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="MenuItem">
  <Hst.Variant title="Couleurs">
    <MenuItem icon="logout">Gris</MenuItem>
    <MenuItem icon="qrcode" tint="blue">Bleu</MenuItem>
    <MenuItem icon="add-photo" tint="green">Vert</MenuItem>
    <MenuItem icon="cover" tint="orange">Orange</MenuItem>
  </Hst.Variant>
  <Hst.Variant title="Danger"><MenuItem icon="trash" danger>Supprimer l’album</MenuItem></Hst.Variant>
</Hst.Story>
