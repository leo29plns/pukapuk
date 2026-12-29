<script lang="ts">
import sansUrl from "@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2?url";
import titleUrl from "@fontsource-variable/parkinsans/files/parkinsans-latin-wght-normal.woff2?url";
import "@fontsource-variable/albert-sans/wght.css";
import "@fontsource-variable/parkinsans/wght.css";

import firstUrl from "../../styles/first.css?url";
import "../../styles/reset.css";
import "../../styles/themes/ios.css";
import "../../styles/tokens.css";
import "../../styles/base.css";
import "../../styles/layout.css";
import "../../styles/utilities.css";
import { type Mode, type Theme, themeColor } from "../../themes";

/**
 * Goes in the `<head>` of every page, and brings the styles that the components
 * need. `<html>` carries the same choice, in `data-theme` and `data-mode`.
 */
interface Props {
  theme: Theme;
  mode: Mode;
}

const { theme, mode }: Props = $props();
</script>

{#each ["light", "dark"] as const as scheme (scheme)}
  <meta
    name="theme-color"
    media={`(prefers-color-scheme: ${scheme})`}
    content={themeColor(theme, mode, scheme)}
  />
{/each}
{#each [sansUrl, titleUrl] as href (href)}
  <link rel="preload" as="font" type="font/woff2" {href} crossorigin="anonymous" />
{/each}
<link rel="stylesheet" href={firstUrl} />
