import { en, Faker } from "@faker-js/faker";
import {
  type AlbumDetail,
  type AlbumSummary,
  albumDetailSchema,
  albumSummarySchema,
  type PhotoMedia,
  photoMediaSchema,
  type VideoMedia,
  videoMediaSchema,
} from "@pukapuk/contract/catalog";
import { type User, userSchema } from "@pukapuk/contract/identity";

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

/** Creates isolated deterministic factories validated by the zod schemas of the contract. */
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
    metadata: null,
    caption: null,
    position: faker.number.int({ min: 0, max: 100 }),
    isFavorite: faker.datatype.boolean(),
  });

  const user = (overrides: Partial<User> = {}): User =>
    userSchema.parse({
      id: faker.string.uuid(),
      username: faker.string.alphanumeric(12).toLowerCase(),
      createdAt: pastIso(),
      isAdmin: false,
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
      coverMedia: photo({ albumId: id }),
      mediaCount: 1,
      isVirtual: false,
      sortOrder: "oldest-first",
      note: null,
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
      coverMedia: media[0] ?? null,
      mediaCount: media.length,
      isVirtual: false,
      sortOrder: "oldest-first",
      note: null,
      createdAt: pastIso(),
      media,
      ...overrides,
    });
  };

  return { user, album, photo, video, albumDetail };
}
