CREATE TABLE `dashboard_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`calories` real NOT NULL,
	`calorie_goal` real NOT NULL,
	`protein` real NOT NULL,
	`protein_goal` real NOT NULL,
	`carbs` real NOT NULL,
	`carbs_goal` real NOT NULL,
	`fat` real NOT NULL,
	`fat_goal` real NOT NULL,
	`goal_weight` real,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `weight_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entry_date` text NOT NULL,
	`weight` real NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `weight_date_idx` ON `weight_entries` (`entry_date`);