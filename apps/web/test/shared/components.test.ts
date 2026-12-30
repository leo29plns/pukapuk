import { describe, expect, it } from "vitest";

import AlbumCard from "../../src/features/catalog/components/album/AlbumCard/AlbumCard.astro";
import QrDialog from "../../src/features/catalog/components/album/QrDialog/QrDialog.astro";
import MediaGrid from "../../src/features/catalog/components/grid/MediaGrid/MediaGrid.astro";
import ProcessingNotice from "../../src/features/catalog/components/grid/ProcessingNotice/ProcessingNotice.astro";
import ReelSlide from "../../src/features/catalog/components/reels/ReelSlide/ReelSlide.astro";
import Viewer from "../../src/features/catalog/components/viewer/Viewer/Viewer.astro";
import { locateMedia } from "../../src/features/catalog/lib/navigation";
import FavoriteButton from "../../src/features/favorites/components/FavoriteButton/FavoriteButton.astro";
import { album, albumDetail, photo, video } from "../helpers/fixtures";
import { render } from "../helpers/render";

const albumPath = `/albums/${album().id}`;
const first = "00000000-0000-4000-8000-000000000030";
const second = "00000000-0000-4000-8000-000000000031";

describe("album card", () => {
  it("links to the album with its cover, title and count", async () => {
    const html = await render(AlbumCard, { album: album() });
    expect(html).toContain(`href="${albumPath}"`);
    expect(html).toContain("Été");
    expect(html).toContain("1 élément");
    expect(html).toContain(`/api/media/${album().coverMedia?.id}/thumbnail`);
  });
});

describe("media grid", () => {
  it("opens photos in the viewer and videos in the reels", async () => {
    const html = await render(MediaGrid, {
      album: albumDetail([photo(first), video(second)]),
      collectionPath: albumPath,
    });
    expect(html).toContain(`href="${albumPath}/${first}"`);
    expect(html).toContain(`href="${albumPath}/reels/${second}"`);
    expect(html).toContain("1:05");
  });

  it("keeps browsing inside the favorites", async () => {
    const html = await render(MediaGrid, {
      album: { ...albumDetail([photo(first)]), isVirtual: true },
      collectionPath: "/favourites",
    });
    expect(html).toContain(`href="/favourites/${first}"`);
    expect(html).not.toContain('type="checkbox"');
  });

  it("shows a conversion in progress and offers to retry a failed one", async () => {
    const html = await render(MediaGrid, {
      album: albumDetail([
        { ...photo(first), status: "processing" },
        { ...photo(second), status: "failed" },
      ]),
      collectionPath: albumPath,
    });
    expect(html).toContain("Conversion…");
    expect(html).toContain('value="retry-media"');
    expect(html).not.toContain(`/api/media/${first}/thumbnail`);
    expect(html.match(/type="checkbox"/g)).toHaveLength(2);
  });
});

describe("processing notice", () => {
  it("says that the page can be left, only while something is converted", async () => {
    const busy = await render(ProcessingNotice, {
      album: albumDetail([
        { ...photo(first), status: "processing" },
        photo(second),
      ]),
    });
    expect(busy).toContain("Vous pouvez quitter cette page");
    expect(busy).toContain("1 élément");
    expect(busy).toContain('value="cancel-processing"');
    const done = await render(ProcessingNotice, {
      album: albumDetail([photo(first)]),
    });
    expect(done).not.toContain("<p");
  });
});

describe("viewer", () => {
  it("links to the neighbors and stops at the ends of the album", async () => {
    const detail = albumDetail([photo(first), video(second)]);
    const html = await render(Viewer, {
      album: detail,
      position: locateMedia(detail.media, second),
      collectionPath: albumPath,
    });
    expect(html).toContain('aria-label="Média précédent"');
    expect(html).not.toContain('aria-label="Média suivant"');
    expect(html).toMatch(/<video[^>]*controls/);
    expect(html).toContain(`src="/api/media/${second}/file"`);
  });
});

describe("captions", () => {
  const caption = "<b>Nous</b> deux";

  it("shows the caption over a photo, in its name and in the form", async () => {
    const media = { ...photo(first), caption };
    const html = await render(Viewer, {
      album: albumDetail([media]),
      position: { media, index: 0 },
      collectionPath: "/albums/a",
    });
    expect(html).toContain(`de l’album Été : ${caption}"`);
    expect(html).not.toContain(`>${caption}`);
    expect(html).not.toMatch(/<textarea[^>]*required/);
    // Under the photo and in the field, where Svelte leaves ">" as it is.
    expect(
      html.match(/&lt;b(?:&gt;|>)Nous&lt;\/b(?:&gt;|>) deux/g)?.length,
    ).toBe(2);
  });
});

describe("reel", () => {
  it("plays inline and muted, and only preloads near the first video", async () => {
    const props = {
      media: video(first),
      albumTitle: "Été",
      collectionPath: "/favourites",
      index: 0,
      total: 4,
    };
    const near = await render(ReelSlide, { ...props, near: true });
    expect(near).toMatch(/<video[^>]*muted[^>]*playsinline/);
    expect(near).toContain('preload="metadata"');
    expect(near).toContain(`data-path="/favourites/reels/${first}"`);
    expect(near).toContain(`qr-dialog data-path="${albumPath}/reels/${first}"`);
    const far = await render(ReelSlide, { ...props, near: false });
    expect(far).toContain('preload="none"');
  });
});

describe("shared controls", () => {
  it("exposes the favorite state", async () => {
    const html = await render(FavoriteButton, {
      mediaId: first,
      isFavorite: true,
    });
    expect(html).toContain('aria-pressed="true"');
  });

  it("only builds QR codes for internal paths", async () => {
    await expect(
      render(QrDialog, {
        id: "share",
        path: "https://attacker.example",
        filename: "attack",
      }),
    ).rejects.toThrow("internal");
  });
});
