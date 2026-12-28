import { render as renderSvelte } from "svelte/server";
import { describe, expect, it } from "vitest";

import Button from "../src/components/Button/Button.astro";
import SvelteButton from "../src/components/Button/Button.svelte";
import IconButton from "../src/components/IconButton/IconButton.astro";
import Notice from "../src/components/Notice/Notice.astro";
import Sheet from "../src/components/Sheet/Sheet.astro";
import TabBar from "../src/components/TabBar/TabBar.astro";
import TextField from "../src/components/TextField/TextField.astro";
import { render } from "./render";

const classOf = (html: string): string | undefined =>
  /class="([^"]*)"/.exec(html)?.[1]?.trim();

describe("buttons", () => {
  it("is a link with an address, and does not submit a form otherwise", async () => {
    expect(await render(Button, { href: "/a" }, "Ouvrir")).toMatch(
      /<a href="\/a"[^>]*>\s*Ouvrir/,
    );
    expect(await render(Button, {}, "Ouvrir")).toContain('type="button"');
    expect(
      await render(IconButton, { icon: "close", label: "Fermer" }),
    ).toMatch(/aria-label="Fermer"[^>]*>\s*<svg/);
  });

  it("looks the same in Astro and in Svelte", async () => {
    const { body } = renderSvelte(SvelteButton, {
      props: { variant: "danger" },
    });
    expect(classOf(body)).toBe(
      classOf(await render(Button, { variant: "danger" })),
    );
  });
});

describe("fields and messages", () => {
  it("ties a field to its label", async () => {
    const html = await render(TextField, { label: "Nom", name: "title" });
    expect(html).toContain('for="field-title"');
    expect(html).toContain('id="field-title"');
  });

  it("announces a failure at once, and a success politely", async () => {
    expect(await render(Notice)).toContain('role="alert"');
    expect(await render(Notice, { tone: "success" })).toContain(
      'role="status"',
    );
  });

  it("names a sheet after its title", async () => {
    const html = await render(Sheet, { id: "share", title: "Partager" });
    expect(html).toContain('aria-labelledby="share-title"');
    expect(html).toContain('id="share-title"');
  });
});

describe("tab bar", () => {
  it("names the navigation and lists its tabs", async () => {
    const html = await render(TabBar, {
      label: "Navigation",
      tabs: [{ href: "/a", icon: "photo", label: "Albums" }],
    });
    expect(html).toContain('aria-label="Navigation"');
    expect(html).toMatch(/href="\/a"[\s\S]*Albums/);
  });
});
