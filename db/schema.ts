import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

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

export const profiles = sqliteTable("profiles", {
  id: integer("id").primaryKey(),
  currentWeight: real("current_weight").notNull(),
  goalWeight: real("goal_weight").notNull(),
  calorieGoal: real("calorie_goal").notNull(),
  proteinGoal: real("protein_goal").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const dailyMeals = sqliteTable("daily_meals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entryDate: text("entry_date").notNull(),
  recipeId: integer("recipe_id"),
  recipeName: text("recipe_name").notNull(),
  emoji: text("emoji").notNull(),
  quantity: real("quantity").notNull(),
  calories: real("calories").notNull(),
  protein: real("protein").notNull(),
  carbs: real("carbs").notNull(),
  fat: real("fat").notNull(),
}, table => [index("daily_meals_date_idx").on(table.entryDate)]);
