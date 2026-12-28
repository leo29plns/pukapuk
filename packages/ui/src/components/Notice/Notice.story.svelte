<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import Notice from "./Notice.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="Notice">
  <Hst.Variant title="Échec">
    <Notice>L’action n’a pas abouti. Réessayez dans un instant.</Notice>
  </Hst.Variant>
  <Hst.Variant title="Réussite">
    <Notice tone="success">Le mot de passe a été changé.</Notice>
  </Hst.Variant>
</Hst.Story>
