import { ConnectedElement } from "@pukapuk/ui/elements/connected-element";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import { groupPoints } from "../lib/places";
import { catalogMessages } from "../messages";

const t = catalogMessages(document.documentElement.lang);

/** Size of the pictures on the map, in pixels. */
const MARKER_SIZE = 56;
const CLOSE_ZOOM = 15;

interface MapItem {
  id: string;
  link: HTMLAnchorElement;
  place: [latitude: number, longitude: number];
}

/**
 * Draws the links of its list on a map of OpenStreetMap. Neither the library
 * nor the tiles are asked for before the map is on screen.
 */
class PhotoMapElement extends ConnectedElement {
  protected connect(signal: AbortSignal): void {
    const canvas = this.find<HTMLElement>("[data-map-canvas]");
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(({ isIntersecting }) => isIntersecting)) {
        observer.disconnect();
        void this.draw(canvas, signal);
      }
    });
    observer.observe(canvas);
    signal.addEventListener("abort", () => observer.disconnect());
  }

  private get items(): MapItem[] {
    return [
      ...this.querySelectorAll<HTMLAnchorElement>("a[data-latitude]"),
    ].map((link) => ({
      id: link.dataset.mapMedia ?? "",
      link,
      place: [Number(link.dataset.latitude), Number(link.dataset.longitude)],
    }));
  }

  private async draw(canvas: HTMLElement, signal: AbortSignal): Promise<void> {
    const leaflet = await import("leaflet");
    const { items } = this;
    if (signal.aborted || items.length === 0) {
      return;
    }
    // A small map is only a picture, in a card that opens the large one.
    const interactive = !this.hasAttribute("data-compact");
    const map = leaflet.map(canvas, {
      zoomControl: false,
      boxZoom: interactive,
      doubleClickZoom: interactive,
      dragging: interactive,
      keyboard: interactive,
      scrollWheelZoom: interactive,
      touchZoom: interactive,
    });
    signal.addEventListener("abort", () => map.remove());
    if (interactive) {
      leaflet.control
        .zoom({
          position: "bottomright",
          zoomInTitle: t.map.zoomIn,
          zoomOutTitle: t.map.zoomOut,
        })
        .addTo(map);
    }
    map.attributionControl.setPrefix(false);
    leaflet
      .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        // OpenStreetMap wants to know which site shows its tiles.
        referrerPolicy: "strict-origin-when-cross-origin",
      })
      .on("load", () => canvas.classList.remove("skeleton"))
      .addTo(map);

    const markers = leaflet.layerGroup().addTo(map);
    map.on("zoomend", () => this.drawMarkers(leaflet, map, markers));
    map.on("click", () => this.list(this.items));
    const focus = items.find(({ id }) => id === this.dataset.focus);
    if (focus === undefined) {
      map.fitBounds(leaflet.latLngBounds(items.map(({ place }) => place)), {
        padding: [MARKER_SIZE, MARKER_SIZE],
        maxZoom: CLOSE_ZOOM,
      });
    } else {
      map.setView(focus.place, CLOSE_ZOOM);
    }
    this.drawMarkers(leaflet, map, markers);
  }

  private drawMarkers(
    leaflet: typeof import("leaflet"),
    map: LeafletMap,
    markers: LayerGroup,
  ): void {
    markers.clearLayers();
    const points = this.items.map((item) => {
      const { x, y } = map.project(item.place);
      return { ...item, x, y };
    });
    for (const group of groupPoints(points, MARKER_SIZE)) {
      const [first] = group;
      if (first === undefined) {
        continue;
      }
      const marker = leaflet.marker(first.place, {
        icon: leaflet.divIcon({
          className: "photo-marker",
          html: this.picture(first, group.length),
          iconSize: [MARKER_SIZE, MARKER_SIZE],
        }),
        interactive: !this.hasAttribute("data-compact"),
      });
      const choose = () => this.choose(group);
      marker.on("click", choose);
      marker.on("keydown", ({ originalEvent }) => {
        if (originalEvent.key === "Enter") {
          choose();
        }
      });
      marker.addTo(markers);
      marker
        .getElement()
        ?.setAttribute(
          "aria-label",
          group.length === 1
            ? (first.link.querySelector("img")?.alt ?? "")
            : t.items(group.length),
        );
    }
  }

  private picture({ link }: MapItem, count: number): HTMLElement {
    const picture = document.createElement("span");
    const image = document.createElement("img");
    image.src = link.querySelector("img")?.src ?? "";
    image.alt = "";
    picture.append(image);
    if (count > 1) {
      const badge = document.createElement("b");
      badge.textContent = String(count);
      picture.append(badge);
    }
    return picture;
  }

  /** Opens a picture, or lists those taken around the same place. */
  private choose(items: readonly MapItem[]): void {
    const [first] = items;
    if (items.length === 1 && first !== undefined) {
      first.link.click();
    } else {
      this.list(items);
    }
  }

  private list(items: readonly MapItem[]): void {
    const ids = new Set(items.map(({ id }) => id));
    for (const { id, link } of this.items) {
      const entry = link.closest("li");
      if (entry !== null) {
        entry.hidden = !ids.has(id);
      }
    }
    this.find("[data-map-list]").scrollLeft = 0;
    this.find("[data-map-count]").textContent = t.items(items.length);
  }
}

customElements.define("photo-map", PhotoMapElement);
