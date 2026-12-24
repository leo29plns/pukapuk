PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_albums` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`source_dir` text NOT NULL UNIQUE,
	`cover_media_id` text,
	`created_at` text NOT NULL,
	CONSTRAINT `fk_albums_cover_media_id_media_id_fk` FOREIGN KEY (`cover_media_id`) REFERENCES `media`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
INSERT INTO `__new_albums`(`id`, `title`, `source_dir`, `cover_media_id`, `created_at`) SELECT `id`, `title`, `source_dir`, `cover_media_id`, `created_at` FROM `albums`;--> statement-breakpoint
DROP TABLE `albums`;--> statement-breakpoint
ALTER TABLE `__new_albums` RENAME TO `albums`;--> statement-breakpoint
PRAGMA foreign_keys=ON;