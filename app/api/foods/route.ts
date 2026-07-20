type FoodResult = { id: string; name: string; brand?: string; portion: string; protein: number | null; calories: number | null; carbs: number | null; fat: number | null; source: string };

const koreanToEnglish: Record<string, string> = {
  "닭가슴살":"chicken breast", "닭고기":"chicken", "소고기":"beef", "돼지고기":"pork", "오리고기":"duck", "양고기":"lamb",
  "계란":"egg", "달걀":"egg", "연어":"salmon", "참치":"tuna", "고등어":"mackerel", "새우":"shrimp", "오징어":"squid", "대구":"cod",
  "두부":"tofu", "콩":"beans", "렌틸콩":"lentils", "병아리콩":"chickpeas", "완두콩":"green peas", "검은콩":"black beans",
  "쌀":"rice", "현미":"brown rice", "현미밥":"cooked brown rice", "밥":"cooked rice", "귀리":"oats", "오트밀":"oatmeal", "퀴노아":"quinoa", "파스타":"pasta", "빵":"bread",
  "감자":"potato", "고구마":"sweet potato", "옥수수":"corn", "호박":"pumpkin", "단호박":"winter squash", "당근":"carrot", "양파":"onion", "마늘":"garlic",
  "브로콜리":"broccoli", "시금치":"spinach", "양배추":"cabbage", "상추":"lettuce", "오이":"cucumber", "토마토":"tomato", "버섯":"mushroom", "가지":"eggplant",
  "사과":"apple", "바나나":"banana", "딸기":"strawberry", "블루베리":"blueberry", "아보카도":"avocado", "오렌지":"orange", "포도":"grapes", "수박":"watermelon",
  "우유":"milk", "치즈":"cheese", "요거트":"yogurt", "그릭요거트":"greek yogurt", "버터":"butter", "두유":"soy milk",
  "아몬드":"almonds", "호두":"walnuts", "땅콩":"peanuts", "캐슈넛":"cashews", "땅콩버터":"peanut butter", "올리브유":"olive oil", "꿀":"honey",
};

function translated(query: string) {
  const exact = koreanToEnglish[query];
  if (exact) return exact;
  const match = Object.keys(koreanToEnglish).sort((a,b)=>b.length-a.length).find(key => query.includes(key));
  return match ? query.replace(match, koreanToEnglish[match]) : query;
}

function numberOrNull(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 10) / 10 : null;
}

function usdaNutrient(food: Record<string, unknown>, names: string[], unit?: string) {
  const nutrients = Array.isArray(food.foodNutrients) ? food.foodNutrients as Record<string, unknown>[] : [];
  const found = nutrients.find(n => names.includes(String(n.nutrientName)) && (!unit || String(n.unitName).toUpperCase() === unit));
  return found ? numberOrNull(found.value) : null;
}

async function searchUsda(query: string): Promise<FoodResult[]> {
  const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
  url.searchParams.set("api_key", "DEMO_KEY"); url.searchParams.set("query", query); url.searchParams.set("pageSize", "12");
  url.searchParams.set("dataType", "Foundation,SR Legacy,Survey (FNDDS)");
  const response = await fetch(url, { headers: { "User-Agent": "MealprepLab/1.0" } });
  if (!response.ok) return [];
  const data = await response.json() as { foods?: Record<string, unknown>[] };
  return (data.foods ?? []).map(food => ({
    id: `usda-${food.fdcId}`, name: String(food.description ?? "이름 없는 식품"), portion: "100g 기준",
    protein: usdaNutrient(food,["Protein"]), calories: usdaNutrient(food,["Energy"],"KCAL"),
    carbs: usdaNutrient(food,["Carbohydrate, by difference","Carbohydrate, by summation"]), fat: usdaNutrient(food,["Total lipid (fat)"]), source: "USDA",
  })).filter(food => food.protein != null || food.calories != null);
}

async function searchOpenFoodFacts(query: string): Promise<FoodResult[]> {
  const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
  url.searchParams.set("search_terms", query); url.searchParams.set("search_simple", "1"); url.searchParams.set("action", "process");
  url.searchParams.set("json", "1"); url.searchParams.set("page_size", "12");
  url.searchParams.set("fields", "code,product_name,product_name_ko,product_name_en,brands,nutriments");
  const response = await fetch(url, { headers: { "User-Agent": "MealprepLab/1.0 (https://mealprep-lab.gyuryanglee.chatgpt.site)" } });
  if (!response.ok) return [];
  const data = await response.json() as { products?: Record<string, unknown>[] };
  return (data.products ?? []).map(product => {
    const nutrients = (product.nutriments ?? {}) as Record<string, unknown>;
    return {
      id: `off-${product.code}`, name: String(product.product_name_ko || product.product_name || product.product_name_en || "이름 없는 식품"),
      brand: product.brands ? String(product.brands) : undefined, portion: "100g 기준",
      protein: numberOrNull(nutrients.proteins_100g), calories: numberOrNull(nutrients["energy-kcal_100g"]),
      carbs: numberOrNull(nutrients.carbohydrates_100g), fat: numberOrNull(nutrients.fat_100g), source: "Open Food Facts",
    };
  }).filter(food => food.name !== "이름 없는 식품" && (food.protein != null || food.calories != null));
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!query) return Response.json({ error: "검색어를 입력해주세요.", foods: [] }, { status: 400 });
  const englishQuery = translated(query);
  try {
    const [usda, offOriginal, offEnglish] = await Promise.all([
      searchUsda(englishQuery).catch(() => []), searchOpenFoodFacts(query).catch(() => []),
      englishQuery === query ? Promise.resolve([]) : searchOpenFoodFacts(englishQuery).catch(() => []),
    ]);
    const seen = new Set<string>();
    const foods = [...usda, ...offOriginal, ...offEnglish].filter(food => { const key = `${food.name.toLowerCase()}-${food.source}`; if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 24);
    return Response.json({ foods, query, translatedQuery: englishQuery });
  } catch { return Response.json({ error: "식품 데이터베이스에 연결하지 못했어요.", foods: [] }, { status: 502 }); }
}
