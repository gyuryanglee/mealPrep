CREATE TABLE `daily_meals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entry_date` text NOT NULL,
	`recipe_id` integer,
	`recipe_name` text NOT NULL,
	`emoji` text NOT NULL,
	`quantity` real NOT NULL,
	`calories` real NOT NULL,
	`protein` real NOT NULL,
	`carbs` real NOT NULL,
	`fat` real NOT NULL
);
--> statement-breakpoint
CREATE INDEX `daily_meals_date_idx` ON `daily_meals` (`entry_date`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` integer PRIMARY KEY NOT NULL,
	`current_weight` real NOT NULL,
	`goal_weight` real NOT NULL,
	`calorie_goal` real NOT NULL,
	`protein_goal` real NOT NULL,
	`updated_at` text NOT NULL
);
