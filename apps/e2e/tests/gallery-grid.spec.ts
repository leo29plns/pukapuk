import { expect, test } from "@playwright/test";

import {
  albumPath,
  appUrl,
  createPhotoAlbum,
  deleteAlbumApi,
} from "./helpers.js";

test("tiles the mosaic without holes before the last row", async ({
  page,
}, testInfo) => {
  const album = await createPhotoAlbum(
    page,
    `Mosaïque ${testInfo.project.name}`,
    13,
  );
  try {
    await page.goto(appUrl(albumPath(album.slug)));
    const grid = page.getByRole("list", { name: `Médias de ${album.title}` });
    await expect(grid.getByRole("listitem")).toHaveCount(13);
    const geometry = await grid.evaluate((element) => {
      const gridBox = element.getBoundingClientRect();
      const computed = getComputedStyle(element);
      const columns = computed.gridTemplateColumns
        .split(" ")
        .filter(Boolean).length;
      const gap = Number.parseFloat(computed.columnGap) || 0;
      const items = Array.from(element.children).map((child) => {
        const box = child.getBoundingClientRect();
        return {
          x: box.x - gridBox.x,
          y: box.y - gridBox.y,
          width: box.width,
          height: box.height,
        };
      });
      return { width: gridBox.width, columns, gap, items };
    });
    expect([3, 6]).toContain(geometry.columns);
    const cell =
      (geometry.width - geometry.gap * (geometry.columns - 1)) /
      geometry.columns;
    const step = cell + geometry.gap;
    const occupied = new Set<string>();
    let rowCount = 0;
    for (const item of geometry.items) {
      const column = Math.round(item.x / step);
      const row = Math.round(item.y / step);
      const columnSpan = Math.round((item.width + geometry.gap) / step);
      const rowSpan = Math.round((item.height + geometry.gap) / step);
      expect(Math.abs(item.x - column * step)).toBeLessThanOrEqual(2);
      expect(Math.abs(item.y - row * step)).toBeLessThanOrEqual(2);
      expect(column).toBeGreaterThanOrEqual(0);
      expect(column + columnSpan).toBeLessThanOrEqual(geometry.columns);
      for (let rowOffset = 0; rowOffset < rowSpan; rowOffset += 1) {
        for (
          let columnOffset = 0;
          columnOffset < columnSpan;
          columnOffset += 1
        ) {
          const cellKey = `${row + rowOffset}:${column + columnOffset}`;
          expect(occupied.has(cellKey)).toBe(false);
          occupied.add(cellKey);
        }
      }
      rowCount = Math.max(rowCount, row + rowSpan);
    }
    const holes: string[] = [];
    for (let row = 0; row < rowCount - 1; row += 1) {
      for (let column = 0; column < geometry.columns; column += 1) {
        if (!occupied.has(`${row}:${column}`)) {
          holes.push(`${row}:${column}`);
        }
      }
    }
    expect(holes).toEqual([]);
  } finally {
    await deleteAlbumApi(page, album.slug);
  }
});
