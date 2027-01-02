import { test as base, expect, type Page } from "@playwright/test";

export const test = base.extend<{ transitionsArmed: undefined }>({
  transitionsArmed: [
    async ({ page }, use) => {
      await page.addInitScript(() => {
        Reflect.set(window, "__viewTransitionDone", false);
        window.addEventListener("pagereveal", (event) => {
          if (event.viewTransition === null) {
            Reflect.set(window, "__viewTransitionDone", true);
          } else {
            void event.viewTransition.finished.then(() => {
              Reflect.set(window, "__viewTransitionDone", true);
            });
          }
        });
      });
      await use(undefined);
    },
    { auto: true },
  ],
});

export type { Locator, Page } from "@playwright/test";
export { expect };

/** Waits for the end of the transition, and for the scripts of the page. */
export async function settleViewTransition(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      Reflect.get(window, "__viewTransitionDone") === true &&
      document.readyState === "complete",
  );
}
