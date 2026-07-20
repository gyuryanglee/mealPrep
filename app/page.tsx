"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Recipe = { id: number; name: string; emoji: string; servings: number; calories: number; protein: number; carbs: number; fat: number };
type DashboardData = {
  calories: number; calorieGoal: number; protein: number; proteinGoal: number;
  carbs: number; carbsGoal: number; fat: number; fatGoal: number; goalWeight: number | null;
};
type Weight = { id: number; entryDate: string; weight: number };
type Food = { id: string; name: string; brand?: string; portion: string; protein: number | null; calories: number | null; carbs: number | null; fat: number | null; source: string };

const emptyDashboard: DashboardData = { calories: 0, calorieGoal: 0, protein: 0, proteinGoal: 0, carbs: 0, carbsGoal: 0, fat: 0, fatGoal: 0, goalWeight: null };
const quickFoods = ["닭가슴살", "계란", "두부", "연어", "그릭요거트", "현미밥"];

function percent(value: number, goal: number) { return goal > 0 ? Math.min(100, Math.round(value / goal * 100)) : 0; }
function display(value: number | null, suffix = "") { return value == null ? "—" : `${Math.round(value * 10) / 10}${suffix}`; }

export default function Home() {
  const [tab, setTab] = useState<"home" | "recipes" | "ingredients">("home");
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [weights, setWeights] = useState<Weight[]>([]);
  const [dashboardModal, setDashboardModal] = useState(false);
  const [recipeModal, setRecipeModal] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [query, setQuery] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [foods, setFoods] = useState<Food[]>([]);
  const [searching, setSearching] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/recipes").then(r => r.json()),
      fetch("/api/dashboard").then(r => r.json()),
    ]).then(([recipeData, dashboardData]) => {
      setRecipes(recipeData.recipes ?? []);
      setDashboard(dashboardData.dashboard ?? null);
      setWeights(dashboardData.weights ?? []);
    }).catch(() => showNotice("정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.")).finally(() => setLoading(false));
  }, []);

  function showNotice(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 2800); }
  const today = useMemo(() => new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date()), []);
  const currentWeight = weights.length ? weights[weights.length - 1].weight : null;
  const hasDashboard = dashboard !== null;

  async function saveDashboard(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      calories: Number(form.get("calories")), calorieGoal: Number(form.get("calorieGoal")),
      protein: Number(form.get("protein")), proteinGoal: Number(form.get("proteinGoal")),
      carbs: Number(form.get("carbs")), carbsGoal: Number(form.get("carbsGoal")),
      fat: Number(form.get("fat")), fatGoal: Number(form.get("fatGoal")),
      currentWeight: Number(form.get("currentWeight")), goalWeight: Number(form.get("goalWeight")),
      entryDate: new Date().toISOString().slice(0, 10),
    };
    const response = await fetch("/api/dashboard", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!response.ok) return showNotice("저장하지 못했어요. 입력값을 확인해주세요.");
    const data = await response.json();
    setDashboard(data.dashboard); setWeights(data.weights); setDashboardModal(false); showNotice("오늘의 정보를 저장했어요.");
  }

  async function saveRecipe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = { name: String(form.get("name")), emoji: String(form.get("emoji") || "🥘"), servings: Number(form.get("servings")), calories: Number(form.get("calories")), protein: Number(form.get("protein")), carbs: Number(form.get("carbs")), fat: Number(form.get("fat")) };
    const response = await fetch("/api/recipes", { method: editingRecipe ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(editingRecipe ? { ...payload, id: editingRecipe.id } : payload) });
    if (!response.ok) return showNotice("레시피를 저장하지 못했어요.");
    const data = await response.json();
    setRecipes(list => editingRecipe ? list.map(r => r.id === data.recipe.id ? data.recipe : r) : [data.recipe, ...list]);
    setRecipeModal(false); setEditingRecipe(null); showNotice(editingRecipe ? "레시피를 수정했어요." : "새 레시피를 저장했어요.");
  }

  async function deleteRecipe(recipe: Recipe) {
    if (!window.confirm(`“${recipe.name}” 레시피를 삭제할까요?`)) return;
    const response = await fetch(`/api/recipes?id=${recipe.id}`, { method: "DELETE" });
    if (!response.ok) return showNotice("레시피를 삭제하지 못했어요.");
    setRecipes(list => list.filter(r => r.id !== recipe.id)); showNotice("레시피를 삭제했어요.");
  }

  function openRecipe(recipe?: Recipe) { setEditingRecipe(recipe ?? null); setRecipeModal(true); }

  async function searchFood(e?: FormEvent, value?: string) {
    e?.preventDefault();
    const term = (value ?? query).trim();
    if (!term) return;
    setQuery(term); setSearchedQuery(term); setSearching(true); setFoods([]);
    try {
      const response = await fetch(`/api/foods?q=${encodeURIComponent(term)}`);
      const data = await response.json();
      setFoods(data.foods ?? []);
      if (!response.ok) showNotice(data.error ?? "검색 결과를 가져오지 못했어요.");
    } catch { showNotice("재료 검색 서버에 연결하지 못했어요."); }
    finally { setSearching(false); }
  }

  const caloriePct = percent(dashboard?.calories ?? 0, dashboard?.calorieGoal ?? 0);
  const graphPoints = weights.map((w, i) => ({ ...w, x: weights.length === 1 ? 50 : 4 + i * (92 / (weights.length - 1)) }));
  const minW = weights.length ? Math.min(...weights.map(w => w.weight)) : 0;
  const maxW = weights.length ? Math.max(...weights.map(w => w.weight)) : 0;
  const points = graphPoints.map(p => `${p.x},${maxW === minW ? 50 : 15 + (maxW - p.weight) / (maxW - minW) * 65}`).join(" ");

  return <div className="app-shell">
    <aside>
      <button className="brand" onClick={() => setTab("home")}><span>밀</span><b>밀프랩</b></button>
      <nav>
        <button className={tab === "home" ? "active" : ""} onClick={() => setTab("home")}><i>⌂</i> 오늘</button>
        <button className={tab === "recipes" ? "active" : ""} onClick={() => setTab("recipes")}><i>▤</i> 내 레시피</button>
        <button className={tab === "ingredients" ? "active" : ""} onClick={() => setTab("ingredients")}><i>⌕</i> 재료 찾기</button>
      </nav>
      <div className="side-tip"><span>🌱</span><b>나만의 밀프랩</b><small>내 영양과 체중을 기록하면 변화가 한눈에 보여요.</small><button onClick={() => { setTab("home"); setDashboardModal(true); }}>정보 입력</button></div>
      <div className="profile"><div>나</div><p><b>내 건강 기록</b><small>{dashboard?.goalWeight ? `목표 ${dashboard.goalWeight}kg` : "목표 체중을 입력해주세요"}</small></p></div>
    </aside>

    <main>
      <header><div><small>{today}</small><h1>{tab === "home" ? <>내 기록으로 만드는 <em>건강한 하루</em></> : tab === "recipes" ? <>나만의 <em>밀프랩 레시피</em></> : <>모든 재료를 <em>한 번에 검색</em></>}</h1></div>{tab === "home" && <button className="header-action" onClick={() => setDashboardModal(true)}>{hasDashboard ? "오늘 기록 수정" : "내 정보 입력"}</button>}</header>

      {tab === "home" && (loading ? <div className="loading-card">내 기록을 불러오는 중이에요…</div> : !hasDashboard ? <section className="welcome-empty"><div className="empty-illustration">🥗</div><span className="eyebrow">나의 첫 기록</span><h2>아직 입력된 정보가 없어요</h2><p>오늘 먹은 영양과 체중, 목표를 입력하면<br/>나만의 대시보드가 만들어져요.</p><button className="primary" onClick={() => setDashboardModal(true)}>＋ 내 정보 입력하기</button><div className="empty-features"><span><b>01</b>오늘의 영양</span><span><b>02</b>목표 달성률</span><span><b>03</b>주간 체중 변화</span></div></section> : <section className="dashboard">
        <div className="hero-card">
          <div className="hero-copy"><span className="eyebrow">오늘의 영양</span><h2><strong>{dashboard.calories.toLocaleString()}</strong> <small>/ {dashboard.calorieGoal.toLocaleString()} kcal</small></h2><p>{dashboard.calorieGoal > dashboard.calories ? <>목표까지 <b>{(dashboard.calorieGoal - dashboard.calories).toLocaleString()} kcal</b> 남았어요</> : "오늘의 칼로리 목표를 달성했어요!"}</p><div className="progress"><span style={{width:`${caloriePct}%`}} /></div></div>
          <div className="macro-ring" style={{background:`conic-gradient(var(--lime) ${caloriePct}%, #dfe5cf 0)`}}><div><strong>{caloriePct}%</strong><small>오늘 달성</small></div></div>
          <div className="meal-art"><span>🥗</span></div>
        </div>
        <div className="macro-grid">
          {([['단백질',dashboard.protein,dashboard.proteinGoal,'protein','P'],['탄수화물',dashboard.carbs,dashboard.carbsGoal,'carb','C'],['지방',dashboard.fat,dashboard.fatGoal,'fat','F']] as const).map(x => { const pct = percent(x[1],x[2]); return <article key={x[0]}><div className={`macro-icon ${x[3]}`}>{x[4]}</div><div><small>{x[0]}</small><h3>{x[1]}g<span> / {x[2]}g</span></h3><div className="tiny-progress"><span style={{width:`${pct}%`}} /></div></div><b>{pct}%</b></article>})}
        </div>
        <div className="lower-grid one-column">
          <article className="weight-card"><div className="card-head"><div><span className="eyebrow">최근 체중</span><h3>{weights.length > 1 ? "기록할수록 변화가 선명해져요" : "다음 기록부터 변화가 보여요"}</h3></div><div className="weight-now"><small>현재</small><b>{currentWeight ?? "—"}<em>kg</em></b></div></div>
            {weights.length ? <><div className="user-chart"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={points} /></svg>{graphPoints.map((p,i) => { const y = maxW === minW ? 50 : 15 + (maxW-p.weight)/(maxW-minW)*65; return <span key={p.id} style={{left:`${p.x}%`,top:`${y}%`}}><i/><b>{p.weight}</b><small>{new Date(`${p.entryDate}T00:00:00`).toLocaleDateString("ko-KR",{month:"numeric",day:"numeric"})}</small></span>})}</div><div className="weight-footer"><span>첫 기록 <b>{weights[0].weight}kg</b></span><span className="goal">목표 <b>{dashboard.goalWeight ?? "—"}kg</b></span><span>최근 변화 <b>{weights.length > 1 ? `${Math.round((currentWeight! - weights[0].weight)*10)/10}kg` : "기록 중"}</b></span></div></> : <div className="chart-empty">체중을 입력하면 여기에 변화 그래프가 생겨요.</div>}
          </article>
        </div>
      </section>)}

      {tab === "recipes" && <section className="page-section"><div className="section-tools"><div><p>한 번 만들고, 2주를 든든하게.</p><span>{recipes.length ? `${recipes.length}개의 레시피 · 총 ${recipes.reduce((a,r)=>a+r.servings,0)}인분` : "아직 저장한 레시피가 없어요"}</span></div><button className="primary" onClick={() => openRecipe()}>＋ 새 레시피</button></div>{recipes.length ? <div className="recipe-grid">{recipes.map(r=><article className="recipe-card" key={r.id}><div className="food-cover"><span>{r.emoji}</span><i>{r.servings}인분</i><div className="recipe-actions"><button onClick={()=>openRecipe(r)} aria-label={`${r.name} 편집`}>✎</button><button className="delete" onClick={()=>deleteRecipe(r)} aria-label={`${r.name} 삭제`}>⌫</button></div></div><div className="recipe-body"><small>MEAL PREP</small><h3>{r.name}</h3><div className="nutrition"><span><b>{r.calories}</b>kcal</span><span><b>{r.protein}g</b>단백질</span><span><b>{r.carbs}g</b>탄수화물</span><span><b>{r.fat}g</b>지방</span></div></div></article>)}</div> : <div className="content-empty"><span>🍲</span><h2>첫 레시피를 기록해보세요</h2><p>만드는 양과 한 끼 기준 영양 정보를 저장할 수 있어요.</p><button className="primary" onClick={() => openRecipe()}>＋ 새 레시피 만들기</button></div>}</section>}

      {tab === "ingredients" && <section className="page-section ingredient-page"><div className="search-wrap"><label>어떤 재료든 검색해보세요</label><form onSubmit={e=>searchFood(e)}><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="예: 닭가슴살, 아보카도, cheddar cheese" /><button type="submit">검색</button></form><small>USDA FoodData Central과 Open Food Facts의 100g 기준 영양 정보를 함께 검색합니다.</small></div><div className="quick"><b>빠른 검색</b>{quickFoods.map(f=><button key={f} onClick={()=>searchFood(undefined,f)}>{f}</button>)}</div><div className="food-results"><div className="result-title"><h2>{searchedQuery ? `“${searchedQuery}” 검색 결과` : "재료 이름을 입력해주세요"}</h2>{searchedQuery && !searching && <span>{foods.length}개</span>}</div>{searching ? <div className="search-loading"><i/>전 세계 식품 데이터를 찾고 있어요…</div> : foods.length ? foods.map(f=><article key={f.id}><div className="source-icon">{f.source === "USDA" ? "U" : "O"}</div><div className="food-name"><h3>{f.name}</h3><span>{f.brand ? `${f.brand} · ` : ""}{f.portion} · {f.source}</span></div><div className="protein-big"><small>단백질</small><b>{display(f.protein,"g")}</b></div><div><small>칼로리</small><b>{display(f.calories," kcal")}</b></div><div><small>탄수화물</small><b>{display(f.carbs,"g")}</b></div><div><small>지방</small><b>{display(f.fat,"g")}</b></div></article>) : searchedQuery ? <div className="empty">검색 결과가 없어요. 식재료의 다른 이름이나 영문 이름으로도 검색해보세요.</div> : <div className="search-intro"><span>🌍</span><p>일반 식재료부터 전 세계 가공식품까지<br/>이름을 검색하면 영양 정보를 찾아드려요.</p></div>}</div><p className="source-note">영양 정보는 데이터 제공처와 제품·조리 상태에 따라 달라질 수 있습니다. 출처: USDA FoodData Central, Open Food Facts.</p></section>}
    </main>

    {dashboardModal && <div className="modal-backdrop" onMouseDown={()=>setDashboardModal(false)}><div className="modal dashboard-modal" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>setDashboardModal(false)}>×</button><span className="eyebrow">MY DAILY DATA</span><h2>오늘의 정보 입력</h2><p>먹은 양과 목표를 직접 입력해주세요. 오늘 날짜로 체중이 기록됩니다.</p><form onSubmit={saveDashboard}>
      <div className="form-section wide"><b>오늘 먹은 영양</b><small>현재 섭취량 / 하루 목표</small></div>
      <label>칼로리<input name="calories" type="number" min="0" defaultValue={dashboard?.calories ?? ""} required/><span>kcal</span></label><label>칼로리 목표<input name="calorieGoal" type="number" min="1" defaultValue={dashboard?.calorieGoal ?? ""} required/><span>kcal</span></label>
      <label>단백질<input name="protein" type="number" min="0" step="0.1" defaultValue={dashboard?.protein ?? ""} required/><span>g</span></label><label>단백질 목표<input name="proteinGoal" type="number" min="1" step="0.1" defaultValue={dashboard?.proteinGoal ?? ""} required/><span>g</span></label>
      <label>탄수화물<input name="carbs" type="number" min="0" step="0.1" defaultValue={dashboard?.carbs ?? ""} required/><span>g</span></label><label>탄수화물 목표<input name="carbsGoal" type="number" min="1" step="0.1" defaultValue={dashboard?.carbsGoal ?? ""} required/><span>g</span></label>
      <label>지방<input name="fat" type="number" min="0" step="0.1" defaultValue={dashboard?.fat ?? ""} required/><span>g</span></label><label>지방 목표<input name="fatGoal" type="number" min="1" step="0.1" defaultValue={dashboard?.fatGoal ?? ""} required/><span>g</span></label>
      <div className="form-section wide"><b>체중 목표</b><small>같은 날 다시 저장하면 오늘 체중이 수정됩니다.</small></div>
      <label>현재 체중<input name="currentWeight" type="number" min="20" max="400" step="0.1" defaultValue={currentWeight ?? ""} required/><span>kg</span></label><label>목표 체중<input name="goalWeight" type="number" min="20" max="400" step="0.1" defaultValue={dashboard?.goalWeight ?? ""} required/><span>kg</span></label>
      <button className="primary wide" type="submit">오늘의 정보 저장하기</button></form></div></div>}

    {recipeModal && <div className="modal-backdrop" onMouseDown={()=>{setRecipeModal(false);setEditingRecipe(null)}}><div className="modal" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>{setRecipeModal(false);setEditingRecipe(null)}}>×</button><span className="eyebrow">{editingRecipe ? "EDIT RECIPE" : "NEW RECIPE"}</span><h2>{editingRecipe ? "레시피 수정하기" : "새 레시피 만들기"}</h2><p>한 끼 기준 영양 정보를 입력해주세요.</p><form onSubmit={saveRecipe}><label className="wide">레시피 이름<input name="name" required defaultValue={editingRecipe?.name ?? ""} placeholder="예: 닭가슴살 현미 덮밥" /></label><label>대표 이모지<input name="emoji" maxLength={4} defaultValue={editingRecipe?.emoji ?? "🥘"}/></label><label>만드는 양<input name="servings" type="number" min="1" defaultValue={editingRecipe?.servings ?? 12} required/><span>인분</span></label><label>칼로리<input name="calories" type="number" min="0" defaultValue={editingRecipe?.calories ?? ""} required/><span>kcal</span></label><label>단백질<input name="protein" type="number" min="0" step="0.1" defaultValue={editingRecipe?.protein ?? ""} required/><span>g</span></label><label>탄수화물<input name="carbs" type="number" min="0" step="0.1" defaultValue={editingRecipe?.carbs ?? ""} required/><span>g</span></label><label>지방<input name="fat" type="number" min="0" step="0.1" defaultValue={editingRecipe?.fat ?? ""} required/><span>g</span></label><button className="primary wide" type="submit">{editingRecipe ? "수정 내용 저장하기" : "레시피 저장하기"}</button></form></div></div>}
    {notice && <div className="toast">✓ {notice}</div>}
  </div>;
}
