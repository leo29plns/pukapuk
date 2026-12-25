ALTER TABLE `albums` ADD `sort_order` text DEFAULT 'oldest-first' NOT NULL;--> statement-breakpoint
ALTER TABLE `media` ADD `metadata` text;