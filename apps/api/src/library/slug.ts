const MAX_SLUG_LENGTH = 120;
const RESERVED_SLUGS = new Set(["favoris"]);

export function slugBase(value: string): string {
  const slug = value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");

  const base = slug || "album";
  return RESERVED_SLUGS.has(base) ? `${base}-album` : base;
}

export function uniqueSlug(
  baseValue: string,
  existing: Iterable<string>,
): string {
  const base = slugBase(baseValue);
  const slugs = new Set(existing);
  if (!slugs.has(base)) {
    return base;
  }

  for (let suffix = 2; ; suffix += 1) {
    const ending = `-${suffix}`;
    const candidate = `${base.slice(0, MAX_SLUG_LENGTH - ending.length).replace(/-+$/g, "")}${ending}`;
    if (!slugs.has(candidate)) {
      return candidate;
    }
  }
}
