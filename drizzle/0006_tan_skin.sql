CREATE TABLE `ai_proposals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer DEFAULT 1 NOT NULL,
	`kind` text NOT NULL,
	`origin` text DEFAULT 'generazione' NOT NULL,
	`status` text DEFAULT 'in_corso' NOT NULL,
	`model` text NOT NULL,
	`request` text,
	`sent` text,
	`reply` text,
	`draft` text,
	`explanation` text,
	`warnings` text DEFAULT '[]' NOT NULL,
	`error` text,
	`attempts` integer DEFAULT 0 NOT NULL,
	`applied_id` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_proposals_user_created` ON `ai_proposals` (`user_id`,`created_at`);