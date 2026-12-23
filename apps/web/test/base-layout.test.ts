import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";

import BaseLayout from "../src/components/BaseLayout.astro";

describe("BaseLayout", () => {
  it("preloads the local Albert Sans variable font", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: "Galerie" },
      request: new Request("https://gallery.test/"),
    });
    expect(html).toContain('href="/fonts/AlbertSans-Variable.woff2"');
    expect(html).toContain('as="font"');
    expect(html).toContain('type="font/woff2"');
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");
  });

  it("renders SSR theme attributes and a native preference form", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: "Galerie" },
      request: new Request("https://gallery.test/albums/ete", {
        headers: { cookie: "pukapuk_preferences=ios.dark" },
      }),
    });
    expect(html).toContain('data-theme="ios"');
    expect(html).toContain('data-mode="dark"');
    expect(html).toContain('popovertarget="preferences-popover"');
    expect(html).toContain('method="post" action="/preferences"');
    expect(html).toContain('name="theme" value="ios" checked');
    expect(html).toContain('name="mode" value="dark" checked');
    expect(html).toContain('name="next" value="/albums/ete"');
    expect(html).not.toContain("<script");
  });
});
