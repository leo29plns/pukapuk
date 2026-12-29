import "./styles/first.css";
// Brings the other styles, as it does for the site.
import "./components/ThemeHead/ThemeHead.svelte";
import "./elements";

const root = document.documentElement;

/** Follows the light and dark switch of Histoire. */
function followMode(): void {
  root.dataset.mode = root.classList.contains("dark") ? "dark" : "light";
}

root.dataset.theme = "ios";
followMode();
new MutationObserver(followMode).observe(root, { attributeFilter: ["class"] });
