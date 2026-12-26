import type { INestApplication } from "@nestjs/common";

/** Browser protections of every response. The pages set their own policy. */
export function protect(app: INestApplication): void {
  app.enableCsrfProtection();
  app.useSecurityHeaders({
    contentSecurityPolicy: {
      directives: {
        fontSrc: ["'self'"],
        styleSrc: ["'self'"],
        // HTTPS is the job of the reverse proxy, and local use has none.
        upgradeInsecureRequests: null,
      },
    },
    // "no-referrer" would hide the origin that Astro checks on every form.
    referrerPolicy: { policy: "same-origin" },
  });
}
