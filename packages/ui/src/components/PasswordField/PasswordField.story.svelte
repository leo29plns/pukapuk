<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import PasswordField from "./PasswordField.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="PasswordField">
  <Hst.Variant title="Mot de passe">
    <PasswordField label="Mot de passe" name="password" value="exemple" />
  </Hst.Variant>
</Hst.Story>
