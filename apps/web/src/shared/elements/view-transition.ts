export async function runViewTransition(
  callback: () => void | Promise<void>,
  type: "control" | "theme",
): Promise<void> {
  if (
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    await callback();
    return;
  }
  const transition = document.startViewTransition(callback);
  transition.types.add(type);
  await transition.updateCallbackDone;
}
