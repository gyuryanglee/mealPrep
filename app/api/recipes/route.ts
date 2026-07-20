import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { recipes } from "../../../db/schema";

function values(body: Record<string, unknown>) {
  return {
    name: String(body.name ?? "").trim(), emoji: String(body.emoji ?? "🥘").trim() || "🥘",
    servings: Number(body.servings), calories: Number(body.calories), protein: Number(body.protein),
    carbs: Number(body.carbs), fat: Number(body.fat),
  };
}

function isValid(input: ReturnType<typeof values>) {
  return input.name && input.servings > 0 && [input.calories, input.protein, input.carbs, input.fat].every(Number.isFinite);
}

export async function GET() {
  try { return Response.json({ recipes: await getDb().select().from(recipes).orderBy(desc(recipes.id)).limit(100) }); }
  catch { return Response.json({ recipes: [] }); }
}

export async function POST(request: Request) {
  const input = values(await request.json() as Record<string, unknown>);
  if (!isValid(input)) return Response.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  try { const [recipe] = await getDb().insert(recipes).values(input).returning(); return Response.json({ recipe }, { status: 201 }); }
  catch { return Response.json({ error: "저장소를 사용할 수 없어요." }, { status: 503 }); }
}

export async function PATCH(request: Request) {
  const body = await request.json() as Record<string, unknown>;
  const id = Number(body.id); const input = values(body);
  if (!Number.isInteger(id) || !isValid(input)) return Response.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  try {
    const [recipe] = await getDb().update(recipes).set(input).where(eq(recipes.id, id)).returning();
    if (!recipe) return Response.json({ error: "레시피를 찾을 수 없어요." }, { status: 404 });
    return Response.json({ recipe });
  } catch { return Response.json({ error: "수정하지 못했어요." }, { status: 503 }); }
}

export async function DELETE(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return Response.json({ error: "올바른 레시피가 아니에요." }, { status: 400 });
  try { await getDb().delete(recipes).where(eq(recipes.id, id)); return Response.json({ ok: true }); }
  catch { return Response.json({ error: "삭제하지 못했어요." }, { status: 503 }); }
}
