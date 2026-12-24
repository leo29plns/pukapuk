import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";

import AlbumCard from "../src/features/catalog/components/AlbumCard.astro";
import MediaGrid from "../src/features/catalog/components/MediaGrid.astro";
import QrDialog from "../src/features/catalog/components/QrDialog.astro";
import Reels from "../src/features/catalog/components/Reels.astro";
import UploadManager from "../src/features/catalog/components/UploadManager/UploadManager.astro";
import Viewer from "../src/features/catalog/components/Viewer.astro";
import FavoriteControl from "../src/shared/components/FavoriteControl.astro";
import TopBar from "../src/shared/components/TopBar.astro";
import { album, albumDetail, photo, user, video } from "./fixtures.js";

describe("Astro components", () => {
  it("renders an album card with its cover, title and count", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AlbumCard, {
      props: { album: album() },
    });
    expect(html).toContain(`href="/albums/${album().id}"`);
    expect(html).toContain("Été");
    expect(html).toContain("1 élément");
    expect(html).toContain(
      "/api/media/00000000-0000-4000-8000-000000000020/thumbnail",
    );
    expect(html).not.toContain("QR");
  });

  it("renders the empty favorites hint with a star icon", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(MediaGrid, {
      props: {
        albumId: "00000000-0000-4000-8000-000000000001",
        albumTitle: "Favoris",
        media: [],
        isVirtual: true,
      },
    });
    expect(html).toContain("Touchez l’étoile d’une photo");
    expect(html).toContain("<svg");
    expect(html).not.toContain("Sélectionner");
  });

  it("links photos to the viewer and videos to reels", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(MediaGrid, {
      props: {
        albumId: album().id,
        albumTitle: "Été",
        media: [
          photo("00000000-0000-4000-8000-000000000030"),
          video("00000000-0000-4000-8000-000000000031"),
        ],
      },
    });
    expect(html).toContain(
      `href="/albums/${album().id}/00000000-0000-4000-8000-000000000030"`,
    );
    expect(html).toContain(
      `href="/albums/${album().id}/reels/00000000-0000-4000-8000-000000000031"`,
    );
    expect(html).toContain("1:05");
    expect(html).toContain("Médias de Été");
    expect(html).toContain("--mobile-columns:1");
    expect(html).toContain("--desktop-rows:1");
    expect(html).not.toContain("--mobile-column:");
    expect(html).not.toContain("--desktop-row:");
  });

  it("renders one native add control without a separate upload summary", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(UploadManager, {
      props: { albumId: album().id, compact: true },
    });
    expect(html).toContain('type="file"');
    expect(html).toContain("multiple");
    expect(html.match(/data-upload-pick/g)).toHaveLength(1);
    expect(html).not.toContain("Envoyer");
    expect(html).not.toContain("Progression globale");
    expect(html).not.toContain("Voir l’album");
  });

  it("renders semantic navigation", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(TopBar, {
      props: { user },
      request: new Request("https://gallery.test/"),
    });
    expect(html).toContain('aria-label="Navigation principale"');
    expect(html).toContain('aria-current="page"');
  });

  it("renders native QR and favorite controls", async () => {
    const container = await AstroContainer.create();
    const qr = await container.renderToString(QrDialog, {
      props: {
        path: `/albums/${album().id}`,
        filename: album().title,
        label: "QR code de l’album Été",
      },
    });
    const favorite = await container.renderToString(FavoriteControl, {
      props: {
        mediaId: "00000000-0000-4000-8000-000000000030",
        isFavorite: true,
      },
    });
    expect(qr).toContain("<dialog");
    expect(qr).toContain(`data-path="/albums/${album().id}"`);
    expect(qr).toContain("Télécharger en PNG");
    expect(favorite).toContain('aria-pressed="true"');
    expect(favorite).toContain("Retirer des favoris");
    await expect(
      container.renderToString(QrDialog, {
        props: {
          path: "https://attacker.example",
          filename: "attack",
          label: "Invalid",
        },
      }),
    ).rejects.toThrow("internal");
  });

  it("renders viewer links, prefetch and native video controls", async () => {
    const container = await AstroContainer.create();
    const first = photo("00000000-0000-4000-8000-000000000030");
    const second = video("00000000-0000-4000-8000-000000000031");
    const detail = albumDetail([first, second]);
    const html = await container.renderToString(Viewer, {
      props: {
        album: detail,
        media: second,
        previous: first,
        next: first,
        index: 1,
      },
    });
    expect(html).toContain("<video");
    expect(html).toContain("controls");
    expect(html).toContain('rel="preload"');
    expect(html).toContain('aria-label="Média précédent"');
    expect(html).toContain('aria-label="Média suivant"');
  });

  it("renders muted inline reels and limits preload to neighbors", async () => {
    const container = await AstroContainer.create();
    const videos = Array.from({ length: 4 }, (_, index) =>
      video(`00000000-0000-4000-8000-0000000000${40 + index}`),
    );
    const html = await container.renderToString(Reels, {
      props: {
        album: albumDetail(videos),
        videos,
        initialId: videos[1]?.id ?? "",
      },
    });
    expect(html.match(/data-reel-slide/g)).toHaveLength(4);
    expect(html).toContain("muted");
    expect(html).toContain("controls");
    expect(html).toContain('role="status"');
    expect(html).toContain("playsinline");
    expect(html).toContain('type="range"');
    expect(html.match(/preload="none"/g)).toHaveLength(1);
    expect(html).toContain("reels-viewport");
  });
});
