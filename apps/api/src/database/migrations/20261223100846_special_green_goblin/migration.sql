CREATE TABLE IF NOT EXISTS `sessions` (
	`id` text PRIMARY KEY,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`last_active_at` text NOT NULL,
	`mfa` text,
	`metadata` text,
	CONSTRAINT `fk_sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `users` (
	`id` text PRIMARY KEY,
	`username` text NOT NULL UNIQUE,
	`password_hash` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `albums` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`slug` text NOT NULL UNIQUE,
	`source_dir` text NOT NULL UNIQUE,
	`cover_media_id` text,
	`created_at` text NOT NULL,
	CONSTRAINT `fk_albums_cover_media_id_media_id_fk` FOREIGN KEY (`cover_media_id`) REFERENCES `media`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `media` (
	`id` text PRIMARY KEY,
	`album_id` text NOT NULL,
	`kind` text NOT NULL,
	`content_hash` text NOT NULL,
	`source_path` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`duration_ms` integer,
	`taken_at` text,
	`position` integer NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT `fk_media_album_id_albums_id_fk` FOREIGN KEY (`album_id`) REFERENCES `albums`(`id`) ON DELETE CASCADE,
	CONSTRAINT `media_album_content_hash_unique` UNIQUE(`album_id`,`content_hash`),
	CONSTRAINT "media_kind_check" CHECK("kind" in ('photo', 'video')),
	CONSTRAINT "media_width_check" CHECK("width" > 0),
	CONSTRAINT "media_height_check" CHECK("height" > 0),
	CONSTRAINT "media_duration_check" CHECK("duration_ms" is null or "duration_ms" >= 0),
	CONSTRAINT "media_position_check" CHECK("position" >= 0),
	CONSTRAINT "media_kind_duration_check" CHECK(("kind" = 'photo' and "duration_ms" is null) or ("kind" = 'video' and "duration_ms" is not null))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `favorites` (
	`user_id` text NOT NULL,
	`media_id` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT `favorites_pk` PRIMARY KEY(`user_id`, `media_id`),
	CONSTRAINT `fk_favorites_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_favorites_media_id_media_id_fk` FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `sessions_user_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `sessions_expires_at_idx` ON `sessions` (`expires_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `media_album_hash_idx` ON `media` (`album_id`,`content_hash`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `media_album_position_idx` ON `media` (`album_id`,`position`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `favorites_media_id_idx` ON `favorites` (`media_id`);