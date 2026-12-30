import { type Component, createRawSnippet } from "svelte";
import { render as renderSvelte } from "svelte/server";
import { describe, expect, it } from "vitest";

import Button from "../src/components/Button/Button.svelte";
import IconButton from "../src/components/IconButton/IconButton.svelte";
import MenuItem from "../src/components/MenuItem/MenuItem.svelte";
import Notice from "../src/components/Notice/Notice.svelte";
import PasswordField from "../src/components/PasswordField/PasswordField.svelte";
import Sheet from "../src/components/Sheet/Sheet.svelte";
import TabBar from "../src/components/TabBar/TabBar.svelte";
import TextField from "../src/components/TextField/TextField.svelte";

const text = (content: string) =>
  createRawSnippet(() => ({ render: () => `<span>${content}</span>` }));

/** HTML that the server sends, without the marks that Svelte leaves in it. */
// biome-ignore lint/suspicious/noExplicitAny: the props of any component.
function render<Props extends Record<string, any>>(
  component: Component<Props>,
  props: Props,
): string {
  return renderSvelte(component as Component, { props }).body.replace(
    /<!--.*?-->/g,
    "",
  );
}

describe("buttons", () => {
  it("is a link with an address, and does not submit a form otherwise", () => {
    expect(render(Button, { href: "/a", children: text("Ouvrir") })).toMatch(
      /^<a href="\/a"[^>]*>\s*<span>Ouvrir/,
    );
    expect(render(Button, {})).toContain('type="button"');
    expect(render(Button, { type: "submit" })).toContain('type="submit"');
    expect(render(MenuItem, { icon: "user", href: "/a" })).toMatch(
      /^<a href="\/a"/,
    );
  });

  it("names a button that only has an icon", () => {
    expect(render(IconButton, { icon: "close", label: "Fermer" })).toMatch(
      /aria-label="Fermer"[^>]*>\s*<svg/,
    );
  });
});

describe("fields and messages", () => {
  it("ties a field to its label, and requires it by default", () => {
    const html = render(TextField, { label: "Nom", name: "title" });
    expect(html).toContain('for="field-title"');
    expect(html).toContain('id="field-title"');
    expect(html).toContain("required");
  });

  it("keeps the text of a field with several lines as it is", () => {
    const html = render(TextField, {
      label: "Mot",
      name: "note",
      multiline: true,
      required: false,
      value: "a <b>\n c",
    });
    expect(html).toMatch(/<textarea[^>]*>a &lt;b>\n c<\/textarea>/);
    expect(html).not.toContain("required");
  });

  it("puts the button of a password inside its field", () => {
    const html = render(PasswordField, {
      label: "Secret",
      name: "password",
      toggleLabel: "Afficher",
    });
    expect(html).toMatch(/type="password"[\s\S]*data-password-toggle/);
  });

  it("announces a failure at once, and a success politely", () => {
    const children = text("Message");
    expect(render(Notice, { children })).toContain('role="alert"');
    expect(render(Notice, { tone: "success", children })).toContain(
      'role="status"',
    );
  });

  it("names a sheet after its title", () => {
    const html = render(Sheet, {
      id: "share",
      title: "Partager",
      closeLabel: "Fermer",
    });
    expect(html).toContain('aria-labelledby="share-title"');
    expect(html).toContain('id="share-title"');
  });
});

describe("tab bar", () => {
  it("names the navigation and marks the page shown", () => {
    const html = render(TabBar, {
      label: "Navigation",
      current: "/a",
      tabs: [
        { href: "/a", icon: "photo", label: "Albums" },
        { href: "/b", icon: "star", label: "Favoris" },
      ],
    });
    expect(html).toContain('aria-label="Navigation"');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/href="\/a"[^>]*aria-current="page"/);
  });
});
