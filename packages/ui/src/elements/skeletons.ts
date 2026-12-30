/**
 * Stops the light of a skeleton once its picture covers it, or when there will be
 * none: it would run for nothing. Its class stays, so that the markup remains the
 * one of the server.
 */
function stop(element: Element): void {
  for (const animation of element.getAnimations()) {
    if (
      animation instanceof CSSAnimation &&
      animation.animationName === "skeleton"
    ) {
      animation.cancel();
    }
  }
}

// These events do not bubble, but pass through the document first.
for (const type of ["load", "loadeddata", "error"]) {
  document.addEventListener(
    type,
    ({ target }) => {
      if (target instanceof Element) {
        stop(target);
      }
    },
    { capture: true },
  );
}

for (const image of document.querySelectorAll<HTMLImageElement>(
  "img.skeleton",
)) {
  if (image.complete) {
    stop(image);
  }
}
