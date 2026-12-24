/** Formats a count of album items. */
export function formatCount(count: number): string {
  return `${count} élément${count > 1 ? "s" : ""}`;
}

/** Formats a capture date; the time zone is the one of the place of capture. */
export function formatMediaDate(takenAt: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(takenAt));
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
