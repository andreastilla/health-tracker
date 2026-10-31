ALTER TABLE `user_profile` ADD `kcal_adjustment` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_profile` ADD `kcal_adjustment_note` text;--> statement-breakpoint
ALTER TABLE `plans` DROP COLUMN `kcal_target`;--> statement-breakpoint
ALTER TABLE `plans` DROP COLUMN `training_kcal_delta`;--> statement-breakpoint
ALTER TABLE `plans` DROP COLUMN `protein_target`;--> statement-breakpoint
ALTER TABLE `plans` DROP COLUMN `carbs_target`;--> statement-breakpoint
ALTER TABLE `plans` DROP COLUMN `fat_target`;--> statement-breakpoint
-- Plans no longer carry targets: the one made by the old "Applica al piano attivo" gets a neutral name.
UPDATE `plans` SET `name` = 'Il mio piano' WHERE `name` = 'Piano dal profilo';
