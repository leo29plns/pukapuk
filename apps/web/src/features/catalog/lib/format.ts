import type { MediaMetadata } from "@pukapuk/contract/catalog";

/** Formats a count of album items. */
export function formatCount(count: number): string {
  return `${count} élément${count > 1 ? "s" : ""}`;
}

/** Formats a file size, in decimal units like phones do. */
export function formatFileSize(bytes: number): string {
  const [unit, divisor] =
    bytes >= 1e9
      ? ["gigabyte", 1e9]
      : bytes >= 1e6
        ? ["megabyte", 1e6]
        : ["kilobyte", 1e3];
  return new Intl.NumberFormat("fr-FR", {
    style: "unit",
    unit: String(unit),
    maximumFractionDigits: 1,
  }).format(bytes / Number(divisor));
}

const decimal = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** Formats what the camera recorded, such as `1/120 s · ƒ/1,6 · ISO 64`. */
export function formatExposure(metadata: MediaMetadata): string {
  const { exposureTime, aperture, focalLength, iso } = metadata;
  return [
    exposureTime !== null && `${exposureTime.replace(".", ",")} s`,
    aperture !== null && `ƒ/${decimal.format(aperture)}`,
    focalLength !== null && `${decimal.format(focalLength)} mm`,
    iso !== null && `ISO ${iso}`,
  ]
    .filter((part) => part !== false)
    .join(" · ");
}

/** Formats a playback position or length, such as `1:05`. */
export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = String(totalMinutes % 60).padStart(2, "0");
  const hours = Math.floor(totalMinutes / 60);
  return hours > 0
    ? `${hours}:${minutes}:${seconds}`
    : `${totalMinutes}:${seconds}`;
}
