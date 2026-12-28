<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import Icon from "./Icon.svelte";
import { type IconName, icons } from "./icons";

export let Hst: HistoireComponents;

const names = Object.keys(icons) as IconName[];
</script>

<Hst.Story title="Icon">
  <Hst.Variant title="Toutes">
    <ul style="display: flex; flex-wrap: wrap; gap: 0.75rem 0;">
      {#each names as name (name)}
        <li style="display: grid; gap: 0.25rem; justify-items: center; inline-size: 20%; font-size: 0.75rem;">
          <Icon {name} />
          {name}
        </li>
      {/each}
    </ul>
  </Hst.Variant>
</Hst.Story>
