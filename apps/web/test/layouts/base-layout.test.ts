import { describe, expect, it } from "vitest";

import AccountMenu from "../../src/layouts/AccountMenu/AccountMenu.astro";
import BaseLayout from "../../src/layouts/BaseLayout.astro";
import { user } from "../helpers/fixtures";
import { render } from "../helpers/render";

const request = (cookie = "") =>
  new Request("https://gallery.test/favourites?x=1", { headers: { cookie } });

describe("base layout", () => {
  it("renders the saved theme and mode on the server", async () => {
    const html = await render(
      BaseLayout,
      { title: "Albums" },
      { request: request("pukapuk_preferences=ios.dark") },
    );
    expect(html).toContain('data-theme="ios" data-mode="dark"');
    expect(html.match(/content="oklch\(17.5% 0.004 48.5\)"/g)).toHaveLength(2);
    expect(html).toContain("<title>Albums · Pukapuk</title>");
  });

  it("lets the system choose the color of the browser interface", async () => {
    const html = await render(
      BaseLayout,
      { title: "Albums" },
      { request: request() },
    );
    expect(html).toContain('data-mode="system"');
    expect(html).toContain(
      'media="(prefers-color-scheme: light)" content="oklch(98.9% 0.005 78.3)"',
    );
    expect(html).toContain(
      'media="(prefers-color-scheme: dark)" content="oklch(17.5% 0.004 48.5)"',
    );
  });

  it("tells the language of the page", async () => {
    const html = await render(
      BaseLayout,
      { title: "Albums" },
      { request: request(), locale: "en-GB" },
    );
    expect(html).toContain('<html lang="en-GB"');
    expect(html).toContain("Skip to content");
  });
});

describe("account menu", () => {
  it("offers the preferences and the logout as native forms", async () => {
    const html = await render(AccountMenu, {}, { request: request(), user });
    expect(html).toContain('aria-label="Menu du compte alice"');
    expect(html).toContain('method="post" action="/preferences"');
    expect(html).toContain('name="next" value="/favourites?x=1"');
    expect(html).toContain('method="post" action="/session"');
  });
});
