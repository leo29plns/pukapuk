<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import MenuItem from "../MenuItem/MenuItem.svelte";
import Menu from "./Menu.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="Menu">
  <Hst.Variant title="Album">
    <Menu id="album-menu" icon="more" label="Autres actions">
      <MenuItem icon="rename" tint="orange">Nom et petit mot</MenuItem>
      <MenuItem icon="qrcode" tint="blue">QR code</MenuItem>
      <MenuItem icon="trash" danger>Supprimer l’album</MenuItem>
    </Menu>
  </Hst.Variant>
</Hst.Story>
