import svelteRenderer from "@astrojs/svelte/server.js";
import type { User } from "@pukapuk/contract/identity";
import {
  experimental_AstroContainer as AstroContainer,
  type ContainerRenderOptions,
} from "astro/container";

type Component = Parameters<AstroContainer["renderToString"]>[0];

/** Renders a component in French, signed out unless `user` is given. */
export async function render(
  component: Component,
  props: Record<string, unknown> = {},
  options: ContainerRenderOptions & { user?: User; locale?: string } = {},
): Promise<string> {
  const { user = null, locale = "fr", ...rest } = options;
  const container = await AstroContainer.create();
  container.addServerRenderer({
    name: "@astrojs/svelte",
    renderer: svelteRenderer,
  });
  container.addClientRenderer({
    name: "@astrojs/svelte",
    entrypoint: "@astrojs/svelte/client.js",
  });
  return container.renderToString(component, {
    props,
    locals: { user, locale },
    ...rest,
  });
}
