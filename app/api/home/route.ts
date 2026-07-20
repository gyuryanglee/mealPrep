import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { dailyMeals, profiles, recipes } from "../../../db/schema";

function validDate(value: string | null) { return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : new Date().toISOString().slice(0,10); }
function totals(meals: typeof dailyMeals.$inferSelect[]) {
  return meals.reduce((sum, meal) => ({ calories: sum.calories + meal.calories, protein: sum.protein + meal.protein, carbs: sum.carbs + meal.carbs, fat: sum.fat + meal.fat }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
}
async function day(date: string) {
  const db = getDb(); const [profile] = await db.select().from(profiles).where(eq(profiles.id,1)).limit(1);
  const meals = await db.select().from(dailyMeals).where(eq(dailyMeals.entryDate,date)).orderBy(asc(dailyMeals.id));
  return { profile: profile ?? null, meals, totals: totals(meals) };
}

export async function GET(request: Request) {
  const date = validDate(new URL(request.url).searchParams.get("date"))!;
  try { return Response.json(await day(date)); } catch { return Response.json({ profile: null, meals: [], totals: { calories:0, protein:0, carbs:0, fat:0 } }); }
}

export async function PUT(request: Request) {
  const body = await request.json() as Record<string,unknown>;
  const profile = { id: 1, currentWeight: Number(body.currentWeight), goalWeight: Number(body.goalWeight), calorieGoal: Number(body.calorieGoal), proteinGoal: Number(body.proteinGoal), updatedAt: new Date().toISOString() };
  if (profile.currentWeight < 20 || profile.goalWeight < 20 || profile.calorieGoal < 500 || profile.proteinGoal < 10 || Object.values(profile).some(value => typeof value === "number" && !Number.isFinite(value))) return Response.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  try { const db = getDb(); await db.insert(profiles).values(profile).onConflictDoUpdate({ target: profiles.id, set: profile }); return Response.json({ profile }); }
  catch { return Response.json({ error: "기본 목표를 저장하지 못했어요." }, { status: 503 }); }
}

export async function POST(request: Request) {
  const body = await request.json() as Record<string,unknown>; const recipeId = Number(body.recipeId); const quantity = Number(body.quantity); const entryDate = validDate(String(body.entryDate))!;
  if (!Number.isInteger(recipeId) || !Number.isFinite(quantity) || quantity <= 0 || quantity > 20) return Response.json({ error: "메뉴와 먹은 양을 확인해주세요." }, { status: 400 });
  try {
    const db = getDb(); const [recipe] = await db.select().from(recipes).where(eq(recipes.id,recipeId)).limit(1);
    if (!recipe) return Response.json({ error: "레시피를 찾을 수 없어요." }, { status: 404 });
    await db.insert(dailyMeals).values({ entryDate, recipeId: recipe.id, recipeName: recipe.name, emoji: recipe.emoji, quantity, calories: recipe.calories*quantity, protein: recipe.protein*quantity, carbs: recipe.carbs*quantity, fat: recipe.fat*quantity });
    const result = await day(entryDate); return Response.json({ meals: result.meals, totals: result.totals }, { status: 201 });
  } catch { return Response.json({ error: "오늘 기록에 추가하지 못했어요." }, { status: 503 }); }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url); const id = Number(url.searchParams.get("id")); const date = validDate(url.searchParams.get("date"))!;
  if (!Number.isInteger(id)) return Response.json({ error: "올바른 기록이 아니에요." }, { status: 400 });
  try { const db = getDb(); await db.delete(dailyMeals).where(eq(dailyMeals.id,id)); const result = await day(date); return Response.json({ meals: result.meals, totals: result.totals }); }
  catch { return Response.json({ error: "기록을 삭제하지 못했어요." }, { status: 503 }); }
}
