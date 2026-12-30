<script lang="ts">
import type { Hst as HistoireComponents } from "@histoire/plugin-svelte";
import { onTest } from "histoire/client";
import { expect, it } from "vitest";

import PasswordField from "./PasswordField.svelte";

export let Hst: HistoireComponents;

onTest(({ canvas }) => {
  it("shows what was typed, then hides it again", () => {
    const input = canvas.querySelector("input");
    const toggle = canvas.querySelector<HTMLElement>("[data-password-toggle]");
    expect(input?.type).toBe("password");
    toggle?.click();
    expect(input?.type).toBe("text");
    expect(toggle?.ariaPressed).toBe("true");
    toggle?.click();
    expect(input?.type).toBe("password");
  });
});
</script>

<Hst.Story title="PasswordField">
  <Hst.Variant title="Password">
    <PasswordField toggleLabel="Afficher le mot de passe" label="Mot de passe" name="password" value="exemple" />
  </Hst.Variant>
</Hst.Story>
