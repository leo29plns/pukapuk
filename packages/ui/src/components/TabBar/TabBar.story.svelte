<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import TabBar from "./TabBar.svelte";

export let Hst: HistoireComponents;
</script>

<Hst.Story title="TabBar">
  <Hst.Variant title="Navigation">
    <TabBar
      label="Navigation principale"
      current="#albums"
      tabs={[
        { href: "#albums", icon: "photo", label: "Albums" },
        { href: "#favoris", icon: "star", label: "Favoris" },
      ]}
    />
  </Hst.Variant>
</Hst.Story>
