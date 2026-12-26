import type { INestApplication } from "@nestjs/common";

/** Browser protections of every response, for the API and the pages alike. */
export function protect(app: INestApplication): void {
  app.enableCsrfProtection();
  app.useSecurityHeaders({
    contentSecurityPolicy: {
      directives: {
        fontSrc: ["'self'"],
        // Tiles set their place in the mosaic with a style attribute.
        styleSrc: ["'self'"],
        styleSrcAttr: ["'unsafe-inline'"],
        // The maps are drawn by OpenStreetMap.
        imgSrc: ["'self'", "data:", "https://tile.openstreetmap.org"],
        // HTTPS is the job of the reverse proxy, and local use has none.
        upgradeInsecureRequests: null,
      },
    },
    // "no-referrer" would hide the origin that Astro checks on every form.
    referrerPolicy: { policy: "same-origin" },
  });
}
