import { desc } from "drizzle-orm";
import { getDb } from "../../../db";
import { recipes } from "../../../db/schema";

export async function GET() {
  try { return Response.json({ recipes: await getDb().select().from(recipes).orderBy(desc(recipes.id)).limit(50) }); }
  catch { return Response.json({ recipes: [] }); }
}

export async function POST(request: Request) {
  const body = await request.json() as Record<string, unknown>;
  if (!String(body.name ?? "").trim()) return Response.json({ error: "레시피 이름을 입력해주세요." }, { status: 400 });
  try {
    const [recipe] = await getDb().insert(recipes).values({
      name: String(body.name), emoji: "🥘", servings: Number(body.servings), calories: Number(body.calories),
      protein: Number(body.protein), carbs: Number(body.carbs), fat: Number(body.fat),
    }).returning();
    return Response.json({ recipe }, { status: 201 });
  } catch { return Response.json({ error: "저장소가 준비되지 않았어요." }, { status: 503 }); }
}
