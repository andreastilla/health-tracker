CREATE TABLE `user_profile` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer DEFAULT 1 NOT NULL,
	`birth_date` text NOT NULL,
	`sex` text NOT NULL,
	`height_cm` real NOT NULL,
	`activity_level` text DEFAULT 'sedentario' NOT NULL,
	`goal` text DEFAULT 'mantenere' NOT NULL,
	`rate_kg_per_week` real,
	`target_weight_kg` real,
	`excluded_foods` text,
	`food_preferences` text,
	`nutrition_notes` text,
	`experience` text DEFAULT 'principiante' NOT NULL,
	`training_days_per_week` integer DEFAULT 3 NOT NULL,
	`session_minutes` integer DEFAULT 60 NOT NULL,
	`training_places` text DEFAULT '[]' NOT NULL,
	`equipment` text DEFAULT '[]' NOT NULL,
	`injuries` text,
	`training_notes` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_profile_user_id_unique` ON `user_profile` (`user_id`);