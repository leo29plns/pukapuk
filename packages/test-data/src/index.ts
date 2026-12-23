import { en, Faker } from "@faker-js/faker";
import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
  type PhotoMedia,
  photoMediaSchema,
  type User,
  userSchema,
  type VideoMedia,
  videoMediaSchema,
} from "@pukapuk/shared";

/** Default seed used by the deterministic test-data factories. */
export const DEFAULT_TEST_SEED = 20261222;

/** Factory methods for valid gallery fixtures. */
export interface TestDataFactories {
  /** Creates a user, optionally overridden before schema validation. */
  user(overrides?: Partial<User>): User;
  /** Creates an album summary with a photo cover. */
  album(overrides?: Partial<AlbumSummary>): AlbumSummary;
  /** Creates a photo belonging to an album. */
  photo(overrides?: Partial<PhotoMedia>): PhotoMedia;
  /** Creates a video belonging to an album. */
  video(overrides?: Partial<VideoMedia>): VideoMedia;
  /** Creates an album detail with three ordered media items. */
  albumDetail(overrides?: Partial<AlbumDetail>): AlbumDetail;
}

const referenceDate = "2026-01-02T03:04:05.000Z";

function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
  return slug || "album";
}

/** Creates isolated deterministic factories validated by the shared zod schemas. */
export function createTestDataFactories(
  seed = DEFAULT_TEST_SEED,
): TestDataFactories {
  const faker = new Faker({ locale: [en], seed });
  const pastIso = () =>
    faker.date.past({ years: 5, refDate: referenceDate }).toISOString();
  const mediaBase = () => ({
    id: faker.string.uuid(),
    albumId: faker.string.uuid(),
    width: faker.number.int({ min: 320, max: 6000 }),
    height: faker.number.int({ min: 240, max: 4000 }),
    takenAt: pastIso(),
    position: faker.number.int({ min: 0, max: 100 }),
    isFavorite: faker.datatype.boolean(),
  });

  const user = (overrides: Partial<User> = {}): User =>
    userSchema.parse({
      id: faker.string.uuid(),
      username: faker.string.alphanumeric(12).toLowerCase(),
      createdAt: pastIso(),
      ...overrides,
    });

  const photo = (overrides: Partial<PhotoMedia> = {}): PhotoMedia =>
    photoMediaSchema.parse({
      ...mediaBase(),
      kind: "photo",
      durationMs: null,
      ...overrides,
    });

  const video = (overrides: Partial<VideoMedia> = {}): VideoMedia =>
    videoMediaSchema.parse({
      ...mediaBase(),
      kind: "video",
      durationMs: faker.number.int({ min: 1000, max: 120000 }),
      ...overrides,
    });

  const album = (overrides: Partial<AlbumSummary> = {}): AlbumSummary => {
    const id = faker.string.uuid();
    const title = faker.lorem.words(3);
    return albumSummarySchema.parse({
      id,
      title,
      slug: slugify(title),
      coverMedia: photo({ albumId: id }),
      mediaCount: 1,
      isVirtual: false,
      createdAt: pastIso(),
      ...overrides,
    });
  };

  const albumDetail = (overrides: Partial<AlbumDetail> = {}): AlbumDetail => {
    const id = faker.string.uuid();
    const title = faker.lorem.words(3);
    const media = [
      photo({ albumId: id, position: 0 }),
      video({ albumId: id, position: 1 }),
      photo({ albumId: id, position: 2 }),
    ];
    return albumDetailSchema.parse({
      id,
      title,
      slug: slugify(title),
      coverMedia: media[0] ?? null,
      mediaCount: media.length,
      isVirtual: false,
      createdAt: pastIso(),
      media,
      ...overrides,
    });
  };

  return { user, album, photo, video, albumDetail };
}
