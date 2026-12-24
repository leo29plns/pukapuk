import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";

import PreferenceMenu from "../src/features/preferences/components/PreferenceMenu.astro";
import BaseLayout from "../src/layouts/BaseLayout.astro";
import { user } from "./fixtures.js";

describe("BaseLayout", () => {
  it("uses the system font without a font preload", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: "Galerie" },
      request: new Request("https://gallery.test/"),
    });
    expect(html).not.toContain('rel="preload"');
    expect(html).not.toContain("/fonts/");
    expect(html).not.toContain("fonts.googleapis.com");
    expect(html).not.toContain("fonts.gstatic.com");
  });

  it("renders SSR theme attributes and a native preference form", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: "Galerie" },
      request: new Request(
        "https://gallery.test/albums/00000000-0000-4000-8000-000000000010",
        {
          headers: { cookie: "pukapuk_preferences=ios.dark" },
        },
      ),
    });
    expect(html).toContain('data-theme="ios"');
    expect(html).toContain('data-mode="dark"');
    expect(html).toContain('popovertarget="preferences-popover"');
    expect(html).toContain('method="post" action="/preferences"');
    expect(html).toContain('name="theme" value="ios" checked');
    expect(html).toContain('name="mode" value="dark" checked');
    expect(html).toContain(
      'name="next" value="/albums/00000000-0000-4000-8000-000000000010"',
    );
    const menu = await container.renderToString(PreferenceMenu, {
      props: {
        preferences: { theme: "ios", mode: "dark" },
        next: "/albums/00000000-0000-4000-8000-000000000010",
      },
    });
    expect(menu).toContain('method="post" action="/preferences"');
  });

  it("composes navigation, account menu and native logout", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: "Galerie", user },
      request: new Request("https://gallery.test/"),
    });
    expect(html).toContain('aria-label="Navigation principale"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('popovertarget="account-menu"');
    expect(html).toContain('aria-label="Menu du compte alice"');
    expect(html).toContain('id="account-menu"');
    expect(html).toContain('method="post" action="/preferences"');
    expect(html).toContain('method="post" action="/session"');
    expect(html).toContain("Déconnexion");
    expect(html).not.toContain("Choisir le thème et le mode");
  });

  it("omits the header bar when chrome is disabled", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: "Connexion", chrome: false },
      request: new Request("https://gallery.test/session/new"),
    });
    expect(html).not.toContain("Navigation principale");
    expect(html).toContain('<main id="main-content" class="page"');
  });
});
