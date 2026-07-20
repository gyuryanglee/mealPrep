"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Recipe = { id: number; name: string; emoji: string; servings: number; calories: number; protein: number; carbs: number; fat: number };
type Profile = { id: number; currentWeight: number; goalWeight: number; calorieGoal: number; proteinGoal: number };
type Meal = { id: number; recipeId: number | null; recipeName: string; emoji: string; quantity: number; calories: number; protein: number; carbs: number; fat: number };
type Totals = { calories: number; protein: number; carbs: number; fat: number };
type Food = { id: string; name: string; brand?: string; portion: string; protein: number | null; calories: number | null; carbs: number | null; fat: number | null; source: string };

const quickFoods = ["닭가슴살", "계란", "두부", "연어", "그릭요거트", "현미밥"];
const emptyTotals: Totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
function pct(value: number, goal: number) { return goal > 0 ? Math.min(100, Math.round(value / goal * 100)) : 0; }
function shown(value: number | null, suffix = "") { return value == null ? "—" : `${Math.round(value * 10) / 10}${suffix}`; }

export default function Home() {
  const [tab, setTab] = useState<"home" | "recipes" | "ingredients">("home");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [totals, setTotals] = useState<Totals>(emptyTotals);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileModal, setProfileModal] = useState(false);
  const [mealModal, setMealModal] = useState(false);
  const [recipeModal, setRecipeModal] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [foods, setFoods] = useState<Food[]>([]);
  const [searching, setSearching] = useState(false);
  const entryDate = useMemo(() => new Date().toLocaleDateString("en-CA"), []);
  const today = useMemo(() => new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date()), []);

  useEffect(() => {
    Promise.all([
      fetch(`/api/home?date=${entryDate}`).then(r => r.json()),
      fetch("/api/recipes").then(r => r.json()),
    ]).then(([home, recipeData]) => {
      setProfile(home.profile ?? null); setMeals(home.meals ?? []); setTotals(home.totals ?? emptyTotals);
      setRecipes(recipeData.recipes ?? []);
    }).catch(() => toast("정보를 불러오지 못했어요.")).finally(() => setLoading(false));
  }, [entryDate]);

  function toast(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 2800); }

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    const payload = { action: "profile", currentWeight: Number(form.get("currentWeight")), goalWeight: Number(form.get("goalWeight")), calorieGoal: Number(form.get("calorieGoal")), proteinGoal: Number(form.get("proteinGoal")) };
    const response = await fetch("/api/home", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) return toast(data.error ?? "설정을 저장하지 못했어요.");
    setProfile(data.profile); setProfileModal(false); toast("나의 기본 목표를 저장했어요.");
  }

  async function addMeal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    const response = await fetch("/api/home", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recipeId: Number(form.get("recipeId")), quantity: Number(form.get("quantity")), entryDate }) });
    const data = await response.json();
    if (!response.ok) return toast(data.error ?? "식사를 추가하지 못했어요.");
    setMeals(data.meals); setTotals(data.totals); setMealModal(false); toast("오늘 먹은 메뉴에 추가했어요.");
  }

  async function removeMeal(meal: Meal) {
    const response = await fetch(`/api/home?id=${meal.id}&date=${entryDate}`, { method: "DELETE" }); const data = await response.json();
    if (!response.ok) return toast(data.error ?? "메뉴를 삭제하지 못했어요.");
    setMeals(data.meals); setTotals(data.totals); toast("오늘 기록에서 제외했어요.");
  }

  async function saveRecipe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    const payload = { name: String(form.get("name")), emoji: String(form.get("emoji") || "🥘"), servings: Number(form.get("servings")), calories: Number(form.get("calories")), protein: Number(form.get("protein")), carbs: Number(form.get("carbs")), fat: Number(form.get("fat")) };
    const response = await fetch("/api/recipes", { method: editingRecipe ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(editingRecipe ? { ...payload, id: editingRecipe.id } : payload) }); const data = await response.json();
    if (!response.ok) return toast(data.error ?? "레시피를 저장하지 못했어요.");
    setRecipes(list => editingRecipe ? list.map(r => r.id === data.recipe.id ? data.recipe : r) : [data.recipe, ...list]);
    setRecipeModal(false); setEditingRecipe(null); toast(editingRecipe ? "레시피를 수정했어요." : "새 레시피를 저장했어요.");
  }

  async function deleteRecipe(recipe: Recipe) {
    if (!window.confirm(`“${recipe.name}” 레시피를 삭제할까요?`)) return;
    const response = await fetch(`/api/recipes?id=${recipe.id}`, { method: "DELETE" });
    if (!response.ok) return toast("레시피를 삭제하지 못했어요."); setRecipes(list => list.filter(r => r.id !== recipe.id)); toast("레시피를 삭제했어요.");
  }

  function openRecipe(recipe?: Recipe) { setEditingRecipe(recipe ?? null); setRecipeModal(true); }

  async function searchFood(e?: FormEvent, value?: string) {
    e?.preventDefault(); const term = (value ?? query).trim(); if (!term) return;
    setQuery(term); setSearchedQuery(term); setSearching(true); setFoods([]);
    try { const response = await fetch(`/api/foods?q=${encodeURIComponent(term)}`); const data = await response.json(); setFoods(data.foods ?? []); if (!response.ok) toast(data.error ?? "검색하지 못했어요."); }
    catch { toast("식품 데이터베이스에 연결하지 못했어요."); } finally { setSearching(false); }
  }

  const caloriePct = profile ? pct(totals.calories, profile.calorieGoal) : 0;
  const proteinPct = profile ? pct(totals.protein, profile.proteinGoal) : 0;

  return <div className="app-shell">
    <aside>
      <button className="brand" onClick={() => setTab("home")}><span>밀</span><b>밀프랩</b></button>
      <nav><button className={tab === "home" ? "active" : ""} onClick={()=>setTab("home")}><i>⌂</i> 오늘</button><button className={tab === "recipes" ? "active" : ""} onClick={()=>setTab("recipes")}><i>▤</i> 내 레시피</button><button className={tab === "ingredients" ? "active" : ""} onClick={()=>setTab("ingredients")}><i>⌕</i> 재료 찾기</button></nav>
      <div className="side-tip"><span>🌱</span><b>오늘의 기록</b><small>먹은 레시피를 추가하면 영양이 자동으로 계산돼요.</small>{profile && <button onClick={()=>{setTab("home");setMealModal(true)}}>메뉴 추가</button>}</div>
      <div className="profile"><div>나</div><p><b>{profile ? `${profile.currentWeight}kg → ${profile.goalWeight}kg` : "첫 설정이 필요해요"}</b><small>{profile ? `하루 ${profile.calorieGoal} kcal · 단백질 ${profile.proteinGoal}g` : "체중과 목표를 입력해주세요"}</small></p></div>
    </aside>

    <main>
      <header><div><small>{today}</small><h1>{tab === "home" ? <>오늘 먹은 만큼, <em>정확하게 기록</em></> : tab === "recipes" ? <>나만의 <em>밀프랩 레시피</em></> : <>모든 재료를 <em>한 번에 검색</em></>}</h1></div>{tab === "home" && profile && <button className="header-action" onClick={()=>setProfileModal(true)}>기본 목표 수정</button>}</header>

      {tab === "home" && (loading ? <div className="loading-card">내 기록을 불러오는 중이에요…</div> : !profile ? <section className="onboarding"><div className="onboarding-icon">◎</div><span className="eyebrow">WELCOME TO 밀프랩</span><h2>먼저 나의 기본 목표를 알려주세요</h2><p>이 정보는 메인 화면에 항상 표시돼요.<br/>언제든 다시 수정할 수 있습니다.</p><form onSubmit={saveProfile}><label>현재 체중<div><input name="currentWeight" type="number" min="20" max="400" step="0.1" required autoFocus/><span>kg</span></div></label><label>목표 체중<div><input name="goalWeight" type="number" min="20" max="400" step="0.1" required/><span>kg</span></div></label><label>하루 칼로리 목표<div><input name="calorieGoal" type="number" min="500" max="10000" required/><span>kcal</span></div></label><label>하루 단백질 목표<div><input name="proteinGoal" type="number" min="10" max="1000" step="0.1" required/><span>g</span></div></label><button className="primary" type="submit">내 목표로 시작하기 →</button></form></section> : <section className="home-focus">
        <div className="goal-strip"><div><small>현재 체중</small><b>{profile.currentWeight}<em>kg</em></b></div><span>→</span><div><small>목표 체중</small><b>{profile.goalWeight}<em>kg</em></b></div><i/><div><small>하루 칼로리 목표</small><b>{profile.calorieGoal.toLocaleString()}<em>kcal</em></b></div><div><small>하루 단백질 목표</small><b>{profile.proteinGoal}<em>g</em></b></div></div>
        <div className="today-layout"><article className="today-summary"><div className="summary-head"><div><span className="eyebrow">TODAY</span><h2>오늘의 영양</h2><p>먹은 레시피를 기준으로 자동 계산돼요.</p></div><button className="primary" onClick={()=>setMealModal(true)}>＋ 먹은 메뉴 추가</button></div><div className="summary-metrics"><div className="main-metric"><span className="ring" style={{background:`conic-gradient(var(--lime) ${caloriePct}%,#e7eadf 0)`}}><i><b>{caloriePct}%</b><small>칼로리</small></i></span><p><small>섭취 칼로리</small><strong>{Math.round(totals.calories).toLocaleString()}</strong><em>/ {profile.calorieGoal.toLocaleString()} kcal</em></p></div><div className="main-metric protein-metric"><span className="ring" style={{background:`conic-gradient(#ef9d48 ${proteinPct}%,#eee8df 0)`}}><i><b>{proteinPct}%</b><small>단백질</small></i></span><p><small>섭취 단백질</small><strong>{Math.round(totals.protein*10)/10}</strong><em>/ {profile.proteinGoal} g</em></p></div></div><div className="other-macros"><span><small>탄수화물</small><b>{Math.round(totals.carbs*10)/10}g</b></span><span><small>지방</small><b>{Math.round(totals.fat*10)/10}g</b></span><span><small>먹은 메뉴</small><b>{meals.length}개</b></span></div></article>
          <article className="today-meals"><div className="meal-title"><div><span className="eyebrow">오늘 먹은 메뉴</span><h3>{meals.length ? `${meals.length}개 기록됨` : "아직 기록이 없어요"}</h3></div><button onClick={()=>setMealModal(true)}>＋ 추가</button></div>{meals.length ? <div className="logged-meals">{meals.map(meal=><div key={meal.id}><span>{meal.emoji}</span><p><b>{meal.recipeName}</b><small>{meal.quantity}인분 · {Math.round(meal.calories)} kcal · 단백질 {Math.round(meal.protein*10)/10}g</small></p><button onClick={()=>removeMeal(meal)} aria-label={`${meal.recipeName} 기록 삭제`}>×</button></div>)}</div> : <div className="meals-empty"><span>🍽️</span><p>오늘 먹은 메뉴를<br/>내 레시피에서 골라주세요.</p><button onClick={()=>setMealModal(true)}>첫 메뉴 추가하기</button></div>}</article></div>
      </section>)}

      {tab === "recipes" && <section className="page-section"><div className="section-tools"><div><p>한 번 만들고, 2주를 든든하게.</p><span>{recipes.length ? `${recipes.length}개의 레시피 · 총 ${recipes.reduce((a,r)=>a+r.servings,0)}인분` : "아직 저장한 레시피가 없어요"}</span></div><button className="primary" onClick={()=>openRecipe()}>＋ 새 레시피</button></div>{recipes.length ? <div className="recipe-grid">{recipes.map(r=><article className="recipe-card" key={r.id}><div className="food-cover"><span>{r.emoji}</span><i>{r.servings}인분</i><div className="recipe-actions"><button onClick={()=>openRecipe(r)}>✎</button><button className="delete" onClick={()=>deleteRecipe(r)}>⌫</button></div></div><div className="recipe-body"><small>MEAL PREP</small><h3>{r.name}</h3><div className="nutrition"><span><b>{r.calories}</b>kcal</span><span><b>{r.protein}g</b>단백질</span><span><b>{r.carbs}g</b>탄수화물</span><span><b>{r.fat}g</b>지방</span></div></div></article>)}</div> : <div className="content-empty"><span>🍲</span><h2>첫 레시피를 기록해보세요</h2><p>레시피를 저장하면 오늘 먹은 메뉴로 바로 선택할 수 있어요.</p><button className="primary" onClick={()=>openRecipe()}>＋ 새 레시피 만들기</button></div>}</section>}

      {tab === "ingredients" && <section className="page-section ingredient-page"><div className="search-wrap"><label>어떤 재료든 검색해보세요</label><form onSubmit={e=>searchFood(e)}><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="예: 닭가슴살, 아보카도, cheddar cheese"/><button type="submit">검색</button></form><small>USDA FoodData Central과 Open Food Facts의 100g 기준 영양 정보를 함께 검색합니다.</small></div><div className="quick"><b>빠른 검색</b>{quickFoods.map(f=><button key={f} onClick={()=>searchFood(undefined,f)}>{f}</button>)}</div><div className="food-results"><div className="result-title"><h2>{searchedQuery ? `“${searchedQuery}” 검색 결과` : "재료 이름을 입력해주세요"}</h2>{searchedQuery&&!searching&&<span>{foods.length}개</span>}</div>{searching?<div className="search-loading"><i/>식품 데이터를 찾고 있어요…</div>:foods.length?foods.map(f=><article key={f.id}><div className="source-icon">{f.source==="USDA"?"U":"O"}</div><div className="food-name"><h3>{f.name}</h3><span>{f.brand?`${f.brand} · `:""}{f.portion} · {f.source}</span></div><div className="protein-big"><small>단백질</small><b>{shown(f.protein,"g")}</b></div><div><small>칼로리</small><b>{shown(f.calories," kcal")}</b></div><div><small>탄수화물</small><b>{shown(f.carbs,"g")}</b></div><div><small>지방</small><b>{shown(f.fat,"g")}</b></div></article>):searchedQuery?<div className="empty">검색 결과가 없어요. 다른 이름이나 영문 이름으로 검색해보세요.</div>:<div className="search-intro"><span>🌍</span><p>재료 이름을 검색하면 영양 정보를 찾아드려요.</p></div>}</div></section>}
    </main>

    {profileModal&&<div className="modal-backdrop" onMouseDown={()=>setProfileModal(false)}><div className="modal" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>setProfileModal(false)}>×</button><span className="eyebrow">BASIC GOALS</span><h2>나의 기본 목표 수정</h2><p>이 정보는 메인 화면에 항상 표시됩니다.</p><form onSubmit={saveProfile}><label>현재 체중<input name="currentWeight" type="number" min="20" max="400" step="0.1" defaultValue={profile?.currentWeight} required/><span>kg</span></label><label>목표 체중<input name="goalWeight" type="number" min="20" max="400" step="0.1" defaultValue={profile?.goalWeight} required/><span>kg</span></label><label>하루 칼로리 목표<input name="calorieGoal" type="number" min="500" defaultValue={profile?.calorieGoal} required/><span>kcal</span></label><label>하루 단백질 목표<input name="proteinGoal" type="number" min="10" step="0.1" defaultValue={profile?.proteinGoal} required/><span>g</span></label><button className="primary wide" type="submit">기본 목표 저장하기</button></form></div></div>}

    {mealModal&&<div className="modal-backdrop" onMouseDown={()=>setMealModal(false)}><div className="modal meal-picker" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>setMealModal(false)}>×</button><span className="eyebrow">TODAY&apos;S MEAL</span><h2>오늘 먹은 메뉴 추가</h2><p>내 레시피의 1인분 영양 정보가 오늘 합계에 반영됩니다.</p>{recipes.length?<form onSubmit={addMeal}><label className="wide">내 레시피<select name="recipeId" required>{recipes.map(r=><option key={r.id} value={r.id}>{r.emoji} {r.name} — {r.calories} kcal / 단백질 {r.protein}g</option>)}</select></label><label className="wide">먹은 양<input name="quantity" type="number" min="0.25" max="20" step="0.25" defaultValue="1" required/><span>인분</span></label><button className="primary wide" type="submit">오늘 먹은 메뉴에 추가</button></form>:<div className="picker-empty"><span>🍲</span><p>먼저 내 레시피를 하나 만들어주세요.</p><button className="primary" onClick={()=>{setMealModal(false);setTab("recipes")}}>레시피 만들러 가기</button></div>}</div></div>}

    {recipeModal&&<div className="modal-backdrop" onMouseDown={()=>{setRecipeModal(false);setEditingRecipe(null)}}><div className="modal" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>{setRecipeModal(false);setEditingRecipe(null)}}>×</button><span className="eyebrow">{editingRecipe?"EDIT RECIPE":"NEW RECIPE"}</span><h2>{editingRecipe?"레시피 수정하기":"새 레시피 만들기"}</h2><p>한 끼 기준 영양 정보를 입력해주세요.</p><form onSubmit={saveRecipe}><label className="wide">레시피 이름<input name="name" required defaultValue={editingRecipe?.name??""}/></label><label>대표 이모지<input name="emoji" maxLength={4} defaultValue={editingRecipe?.emoji??"🥘"}/></label><label>만드는 양<input name="servings" type="number" min="1" defaultValue={editingRecipe?.servings??12} required/><span>인분</span></label><label>칼로리<input name="calories" type="number" min="0" defaultValue={editingRecipe?.calories??""} required/><span>kcal</span></label><label>단백질<input name="protein" type="number" min="0" step="0.1" defaultValue={editingRecipe?.protein??""} required/><span>g</span></label><label>탄수화물<input name="carbs" type="number" min="0" step="0.1" defaultValue={editingRecipe?.carbs??""} required/><span>g</span></label><label>지방<input name="fat" type="number" min="0" step="0.1" defaultValue={editingRecipe?.fat??""} required/><span>g</span></label><button className="primary wide" type="submit">{editingRecipe?"수정 내용 저장하기":"레시피 저장하기"}</button></form></div></div>}
    {notice&&<div className="toast">✓ {notice}</div>}
  </div>;
}
