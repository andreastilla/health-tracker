ALTER TABLE `exercises` ADD `pattern` text;--> statement-breakpoint
ALTER TABLE `program_exercises` ADD `min_level` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `program_exercises` ADD `max_level` integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_profile` ADD `equipment_by_place` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `workout_sessions` ADD `level` integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE `workout_sessions` ADD `place` text;--> statement-breakpoint
ALTER TABLE `workout_sessions` ADD `swaps` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
-- Equipment listed before places existed was home equipment.
UPDATE `user_profile` SET `equipment_by_place` = json_object('casa', json(`equipment`)) WHERE `equipment` != '[]';
