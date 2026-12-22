import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";

import AlbumCard from "../src/components/AlbumCard.astro";
import MediaGrid from "../src/components/MediaGrid.astro";
import TopBar from "../src/components/TopBar.astro";
import { album, photo, user, video } from "./fixtures.js";

describe("Astro components", () => {
  it("renders an album card with its cover, title and count", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AlbumCard, {
      props: { album: album() },
    });
    expect(html).toContain('href="/albums/ete"');
    expect(html).toContain("Été");
    expect(html).toContain("1 élément");
    expect(html).toContain(
      "/api/media/00000000-0000-4000-8000-000000000020/thumbnail",
    );
  });

  it("links photos to the viewer and videos to reels", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(MediaGrid, {
      props: {
        albumSlug: "ete",
        albumTitle: "Été",
        media: [
          photo("00000000-0000-4000-8000-000000000030"),
          video("00000000-0000-4000-8000-000000000031"),
        ],
      },
    });
    expect(html).toContain(
      'href="/albums/ete/00000000-0000-4000-8000-000000000030"',
    );
    expect(html).toContain(
      'href="/albums/ete/reels/00000000-0000-4000-8000-000000000031"',
    );
    expect(html).toContain("1:05");
    expect(html).toContain("media-grid");
    expect(html).toContain("--mobile-column:");
  });

  it("renders semantic navigation and a native logout form", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(TopBar, {
      props: { user },
      request: new Request("https://gallery.test/"),
    });
    expect(html).toContain('aria-label="Navigation principale"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('method="post" action="/session"');
    expect(html).toContain("Déconnexion");
  });
});
