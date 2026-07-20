import { integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const recipes = sqliteTable("recipes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("🥘"),
  servings: integer("servings").notNull(),
  calories: real("calories").notNull(),
  protein: real("protein").notNull(),
  carbs: real("carbs").notNull(),
  fat: real("fat").notNull(),
});

export const dashboardSettings = sqliteTable("dashboard_settings", {
  id: integer("id").primaryKey(),
  calories: real("calories").notNull(),
  calorieGoal: real("calorie_goal").notNull(),
  protein: real("protein").notNull(),
  proteinGoal: real("protein_goal").notNull(),
  carbs: real("carbs").notNull(),
  carbsGoal: real("carbs_goal").notNull(),
  fat: real("fat").notNull(),
  fatGoal: real("fat_goal").notNull(),
  goalWeight: real("goal_weight"),
  updatedAt: text("updated_at").notNull(),
});

export const weightEntries = sqliteTable("weight_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entryDate: text("entry_date").notNull(),
  weight: real("weight").notNull(),
}, table => [uniqueIndex("weight_date_idx").on(table.entryDate)]);
