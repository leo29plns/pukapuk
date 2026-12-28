<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";

import Button from "./Button.svelte";

export let Hst: HistoireComponents;

let text = "Créer l’album";
let variant: "primary" | "secondary" | "danger" = "primary";
let disabled = false;
</script>

<Hst.Story title="Button">
  <Hst.Variant title="À régler">
    <Button {variant} {disabled}>{text}</Button>
    <svelte:fragment slot="controls">
      <Hst.Text bind:value={text} title="Texte" />
      <Hst.Select bind:value={variant} options={["primary", "secondary", "danger"]} title="variant" />
      <Hst.Checkbox bind:value={disabled} title="disabled" />
    </svelte:fragment>
  </Hst.Variant>
  <Hst.Variant title="Principal"><Button variant="primary">Créer l’album</Button></Hst.Variant>
  <Hst.Variant title="Secondaire"><Button>Annuler</Button></Hst.Variant>
  <Hst.Variant title="Danger"><Button variant="danger">Supprimer</Button></Hst.Variant>
  <Hst.Variant title="Désactivé"><Button variant="primary" disabled>Créer l’album</Button></Hst.Variant>
  <Hst.Variant title="Lien"><Button href="#album">Voir l’album</Button></Hst.Variant>
</Hst.Story>
