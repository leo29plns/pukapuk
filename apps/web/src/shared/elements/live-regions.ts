import { fetchPage } from "../api/client";

/**
 * Updates every `[data-live]` element from a fresh render of the current page,
 * so the server stays the only place that knows the markup. Children are matched
 * by id: those that did not change keep their node, state and loaded images.
 */
export async function refreshLiveRegions(signal: AbortSignal): Promise<void> {
  const page = new DOMParser().parseFromString(
    await fetchPage(location.href, signal),
    "text/html",
  );
  for (const region of document.querySelectorAll("[data-live]")) {
    const fresh = page.getElementById(region.id);
    if (fresh === null) {
      continue;
    }
    const current = new Map(
      [...region.children].map((child) => [child.id, child]),
    );
    region.replaceChildren(
      ...[...fresh.childNodes].map((node) => {
        const existing =
          node instanceof Element ? current.get(node.id) : undefined;
        return existing?.isEqualNode(node) ? existing : node;
      }),
    );
  }
}
