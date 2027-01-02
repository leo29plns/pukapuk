import type { MediaMetadata } from "@pukapuk/contract/catalog";

/** Formats a file size, in decimal units like phones do. */
export function formatFileSize(bytes: number, locale: string): string {
  const [unit, divisor] =
    bytes >= 1e9
      ? ["gigabyte", 1e9]
      : bytes >= 1e6
        ? ["megabyte", 1e6]
        : ["kilobyte", 1e3];
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: String(unit),
    maximumFractionDigits: 1,
  }).format(bytes / Number(divisor));
}

/** Formats what the camera recorded, such as `1/120 s · ƒ/1.6 · ISO 64`. */
export function formatExposure(
  metadata: MediaMetadata,
  locale: string,
): string {
  const decimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const { exposureTime, aperture, focalLength, iso } = metadata;
  return [
    exposureTime !== null &&
      `${exposureTime.includes("/") ? exposureTime : decimal.format(Number(exposureTime))} s`,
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
