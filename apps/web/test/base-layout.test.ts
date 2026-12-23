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
    expect(html).toContain('href="/fonts/AlbertSans-Variable.ttf"');
    expect(html).toContain('as="font"');
    expect(html).toContain('type="font/ttf"');
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");
  });
});
