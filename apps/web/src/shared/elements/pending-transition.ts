const STORAGE_KEY = "pukapuk:transition";

/** Direction of a page change, exposed to CSS as a view transition type. */
export const transitionTypes = ["open", "close"] as const;

export type TransitionType = (typeof transitionTypes)[number];

/** Page change to animate, handed from the page left to the page entered. */
export interface PendingTransition {
  type: TransitionType;
  /** Identifies the element shown on both pages, if any. */
  key: string | null;
  /** Address of the page left. */
  from: string;
  /** How the page left showed the element. */
  shape?: SharedShape | undefined;
}

/** What the page entered needs to know to start from the same look. */
export interface SharedShape {
  /** Corners, as in CSS. */
  radius: string;
  /** Address of the picture, when only a part of it is visible. */
  cropped: string | null;
}

export function isTransitionType(
  value: string | undefined,
): value is TransitionType {
  return transitionTypes.some((type) => type === value);
}

function isSharedShape(value: unknown): value is SharedShape {
  return (
    typeof value === "object" &&
    value !== null &&
    "radius" in value &&
    typeof value.radius === "string" &&
    "cropped" in value &&
    (value.cropped === null || typeof value.cropped === "string")
  );
}

export function rememberTransition(transition: PendingTransition): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(transition));
  } catch {
    // Without storage the page changes with the default cross-fade.
  }
}

/** Returns the pending transition and forgets it. */
export function takeTransition(): PendingTransition | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    const value: unknown = stored === null ? null : JSON.parse(stored);
    if (
      typeof value === "object" &&
      value !== null &&
      "type" in value &&
      "key" in value &&
      "from" in value &&
      typeof value.from === "string" &&
      typeof value.type === "string" &&
      isTransitionType(value.type)
    ) {
      return {
        type: value.type,
        key: typeof value.key === "string" ? value.key : null,
        from: value.from,
        shape:
          "shape" in value && isSharedShape(value.shape)
            ? value.shape
            : undefined,
      };
    }
  } catch {
    // Same fallback as an absent value.
  }
  return null;
}
