CREATE TABLE `meal_option_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer DEFAULT 1 NOT NULL,
	`meal_option_id` integer NOT NULL,
	`product_id` integer NOT NULL,
	`quantity` real NOT NULL,
	FOREIGN KEY (`meal_option_id`) REFERENCES `meal_options`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `meal_option_items_option` ON `meal_option_items` (`meal_option_id`);--> statement-breakpoint
CREATE TABLE `meal_options` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer DEFAULT 1 NOT NULL,
	`plan_id` integer NOT NULL,
	`meal_slot` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `meal_options_plan_slot` ON `meal_options` (`plan_id`,`meal_slot`);--> statement-breakpoint
CREATE TABLE `plan_schedule` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer DEFAULT 1 NOT NULL,
	`plan_id` integer NOT NULL,
	`weekday` integer NOT NULL,
	`meal_slot` text NOT NULL,
	`meal_option_id` integer NOT NULL,
	FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`meal_option_id`) REFERENCES `meal_options`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `plan_schedule_cell` ON `plan_schedule` (`plan_id`,`weekday`,`meal_slot`);--> statement-breakpoint
CREATE TABLE `plans` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer DEFAULT 1 NOT NULL,
	`name` text NOT NULL,
	`kcal_target` real NOT NULL,
	`training_kcal_delta` real DEFAULT 0 NOT NULL,
	`protein_target` real,
	`carbs_target` real,
	`fat_target` real,
	`is_active` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
