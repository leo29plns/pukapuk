CREATE TABLE albums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  source_dir TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE media (
  id TEXT PRIMARY KEY,
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'video')),
  content_hash TEXT NOT NULL,
  source_path TEXT NOT NULL,
  width INTEGER NOT NULL CHECK (width > 0),
  height INTEGER NOT NULL CHECK (height > 0),
  duration_ms INTEGER CHECK (duration_ms IS NULL OR duration_ms >= 0),
  taken_at TEXT,
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TEXT NOT NULL,
  CHECK ((kind = 'photo' AND duration_ms IS NULL) OR (kind = 'video' AND duration_ms IS NOT NULL)),
  UNIQUE (album_id, content_hash)
);

ALTER TABLE albums ADD COLUMN cover_media_id TEXT REFERENCES media(id) ON DELETE SET NULL;

CREATE INDEX media_album_position_idx ON media(album_id, position);
CREATE INDEX media_album_hash_idx ON media(album_id, content_hash);

CREATE TABLE favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, media_id)
);

CREATE INDEX favorites_media_id_idx ON favorites(media_id);
