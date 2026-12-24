import type { User } from "@pukapuk/shared";
import {
  experimental_AstroContainer as AstroContainer,
  type ContainerRenderOptions,
} from "astro/container";

type Component = Parameters<AstroContainer["renderToString"]>[0];

/** Renders a component for a signed-out visitor, unless `user` is given. */
export async function render(
  component: Component,
  props: Record<string, unknown> = {},
  options: ContainerRenderOptions & { user?: User } = {},
): Promise<string> {
  const { user = null, ...rest } = options;
  const container = await AstroContainer.create();
  return container.renderToString(component, {
    props,
    locals: { user },
    ...rest,
  });
}
