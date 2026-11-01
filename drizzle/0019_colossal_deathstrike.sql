CREATE TABLE `ai_calls` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer DEFAULT 1 NOT NULL,
	`kind` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_calls_user_created` ON `ai_calls` (`user_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `diary_entries` ADD `estimated` integer DEFAULT false NOT NULL;