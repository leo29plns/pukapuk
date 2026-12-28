import svelteRenderer from "@astrojs/svelte/server.js";
import { experimental_AstroContainer as AstroContainer } from "astro/container";

type Component = Parameters<AstroContainer["renderToString"]>[0];

export async function render(
  component: Component,
  props: Record<string, unknown> = {},
  content = "",
): Promise<string> {
  const container = await AstroContainer.create();
  container.addServerRenderer({
    name: "@astrojs/svelte",
    renderer: svelteRenderer,
  });
  return container.renderToString(component, {
    props,
    slots: { default: content },
  });
}
