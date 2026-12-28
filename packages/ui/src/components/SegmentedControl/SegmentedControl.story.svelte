<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import SegmentedControl from "./SegmentedControl.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="SegmentedControl">
  <Hst.Variant title="Mode">
    <SegmentedControl
      legend="Mode"
      name="mode"
      value="system"
      options={[
        { value: "system", label: "Automatique" },
        { value: "light", label: "Clair" },
        { value: "dark", label: "Sombre" },
      ]}
    />
  </Hst.Variant>
</Hst.Story>
