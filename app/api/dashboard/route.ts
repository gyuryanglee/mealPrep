import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { dashboardSettings, weightEntries } from "../../../db/schema";

async function readDashboard() {
  const db = getDb();
  const [dashboard] = await db.select().from(dashboardSettings).where(eq(dashboardSettings.id, 1)).limit(1);
  const weights = await db.select().from(weightEntries).orderBy(asc(weightEntries.entryDate)).limit(7);
  return { dashboard: dashboard ?? null, weights };
}

export async function GET() {
  try { return Response.json(await readDashboard()); }
  catch { return Response.json({ dashboard: null, weights: [] }); }
}

export async function PUT(request: Request) {
  const body = await request.json() as Record<string, unknown>;
  const numericKeys = ["calories","calorieGoal","protein","proteinGoal","carbs","carbsGoal","fat","fatGoal","currentWeight","goalWeight"] as const;
  const n = Object.fromEntries(numericKeys.map(key => [key, Number(body[key])])) as Record<typeof numericKeys[number], number>;
  if (numericKeys.some(key => !Number.isFinite(n[key])) || n.calorieGoal <= 0 || n.proteinGoal <= 0 || n.carbsGoal <= 0 || n.fatGoal <= 0 || n.currentWeight < 20 || n.goalWeight < 20) {
    return Response.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  }
  const entryDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.entryDate)) ? String(body.entryDate) : new Date().toISOString().slice(0,10);
  const dashboard = { id: 1, calories: n.calories, calorieGoal: n.calorieGoal, protein: n.protein, proteinGoal: n.proteinGoal, carbs: n.carbs, carbsGoal: n.carbsGoal, fat: n.fat, fatGoal: n.fatGoal, goalWeight: n.goalWeight, updatedAt: new Date().toISOString() };
  try {
    const db = getDb();
    await db.insert(dashboardSettings).values(dashboard).onConflictDoUpdate({ target: dashboardSettings.id, set: dashboard });
    await db.insert(weightEntries).values({ entryDate, weight: n.currentWeight }).onConflictDoUpdate({ target: weightEntries.entryDate, set: { weight: n.currentWeight } });
    return Response.json(await readDashboard());
  } catch { return Response.json({ error: "정보를 저장하지 못했어요." }, { status: 503 }); }
}
