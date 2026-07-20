"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Recipe = { id: number; name: string; emoji: string; servings: number; calories: number; protein: number; carbs: number; fat: number };

const seedRecipes: Recipe[] = [
  { id: -1, name: "닭가슴살 현미 덮밥", emoji: "🍗", servings: 12, calories: 462, protein: 48, carbs: 52, fat: 9 },
  { id: -2, name: "두부 버섯 볶음", emoji: "🍄", servings: 14, calories: 385, protein: 32, carbs: 38, fat: 12 },
  { id: -3, name: "연어 포케볼", emoji: "🥗", servings: 12, calories: 510, protein: 41, carbs: 49, fat: 17 },
];

const foods = [
  { name: "닭가슴살", emoji: "🍗", portion: "100g", protein: 31, calories: 165, carbs: 0, fat: 3.6 },
  { name: "계란", emoji: "🥚", portion: "1개 (50g)", protein: 6.3, calories: 72, carbs: 0.4, fat: 4.8 },
  { name: "두부", emoji: "⬜", portion: "100g", protein: 8, calories: 76, carbs: 1.9, fat: 4.8 },
  { name: "연어", emoji: "🐟", portion: "100g", protein: 20, calories: 208, carbs: 0, fat: 13 },
  { name: "그릭요거트", emoji: "🥣", portion: "100g", protein: 10, calories: 59, carbs: 3.6, fat: 0.4 },
  { name: "소고기 우둔살", emoji: "🥩", portion: "100g", protein: 26, calories: 150, carbs: 0, fat: 5 },
  { name: "렌틸콩", emoji: "🫘", portion: "익힌 것 100g", protein: 9, calories: 116, carbs: 20, fat: 0.4 },
  { name: "현미밥", emoji: "🍚", portion: "100g", protein: 2.6, calories: 123, carbs: 25.6, fat: 1 },
];

const week = [73.8, 73.5, 73.6, 73.1, 72.9, 72.7, 72.4];
const days = ["월", "화", "수", "목", "금", "토", "오늘"];

export default function Home() {
  const [tab, setTab] = useState<"home" | "recipes" | "ingredients">("home");
  const [recipes, setRecipes] = useState<Recipe[]>(seedRecipes);
  const [modal, setModal] = useState(false);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/recipes").then(r => r.ok ? r.json() : null).then(data => {
      if (data?.recipes?.length) setRecipes([...data.recipes, ...seedRecipes]);
    }).catch(() => {});
  }, []);

  const results = useMemo(() => foods.filter(f => f.name.includes(query.trim())), [query]);

  async function addRecipe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const recipe = {
      name: String(form.get("name")), emoji: "🥘", servings: Number(form.get("servings")),
      calories: Number(form.get("calories")), protein: Number(form.get("protein")),
      carbs: Number(form.get("carbs")), fat: Number(form.get("fat")),
    };
    const optimistic = { ...recipe, id: Date.now() };
    setRecipes(r => [optimistic, ...r]); setModal(false); setSaved(true);
    setTimeout(() => setSaved(false), 2600);
    try {
      const res = await fetch("/api/recipes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(recipe) });
      if (res.ok) { const data = await res.json(); setRecipes(r => r.map(x => x.id === optimistic.id ? data.recipe : x)); }
    } catch {}
  }

  return <div className="app-shell">
    <aside>
      <button className="brand" onClick={() => setTab("home")}><span>밀</span><b>밀프랩</b></button>
      <nav>
        <button className={tab === "home" ? "active" : ""} onClick={() => setTab("home")}><i>⌂</i> 오늘</button>
        <button className={tab === "recipes" ? "active" : ""} onClick={() => setTab("recipes")}><i>▤</i> 내 레시피</button>
        <button className={tab === "ingredients" ? "active" : ""} onClick={() => setTab("ingredients")}><i>⌕</i> 재료 찾기</button>
      </nav>
      <div className="side-tip"><span>🌱</span><b>이번 주 절약</b><strong>₩42,000</strong><small>배달 대신 밀프랩 6끼!</small></div>
      <div className="profile"><div>GY</div><p><b>건강한 대학생</b><small>목표까지 7.4kg</small></p><span>•••</span></div>
    </aside>

    <main>
      <header><div><small>2026년 7월 20일 · 월요일</small><h1>{tab === "home" ? <>좋은 아침이에요! <em>오늘도 든든하게.</em></> : tab === "recipes" ? <>나만의 <em>밀프랩 레시피</em></> : <>단백질, <em>바로 찾아보세요</em></>}</h1></div><button className="avatar">GY</button></header>

      {tab === "home" && <section className="dashboard">
        <div className="hero-card">
          <div className="hero-copy"><span className="eyebrow">오늘의 영양</span><h2><strong>1,420</strong> <small>/ 2,000 kcal</small></h2><p>목표까지 <b>580 kcal</b> 남았어요</p><div className="progress"><span /></div></div>
          <div className="macro-ring"><div><strong>71%</strong><small>오늘 달성</small></div></div>
          <div className="meal-art"><span>🥗</span></div>
        </div>
        <div className="macro-grid">
          {[['단백질','112','140g','80%','protein'],['탄수화물','146','220g','66%','carb'],['지방','44','60g','73%','fat']].map(x => <article key={x[0]}><div className={`macro-icon ${x[4]}`}>{x[0] === '단백질' ? 'P' : x[0] === '탄수화물' ? 'C' : 'F'}</div><div><small>{x[0]}</small><h3>{x[1]}<span> / {x[2]}</span></h3><div className="tiny-progress"><span style={{width:x[3]}} /></div></div><b>{x[3]}</b></article>)}
        </div>
        <div className="lower-grid">
          <article className="weight-card"><div className="card-head"><div><span className="eyebrow">이번 주 체중</span><h3>꾸준히 내려가고 있어요 <span>↘</span></h3></div><div className="weight-now"><small>현재</small><b>72.4<em>kg</em></b></div></div><div className="chart"><svg viewBox="0 0 700 170" preserveAspectRatio="none"><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#92bf37" stopOpacity=".24"/><stop offset="1" stopColor="#92bf37" stopOpacity="0"/></linearGradient></defs><path className="area" d="M10 38 C80 46,100 62,125 65 S215 55,240 78 S330 95,355 102 S450 111,470 120 S570 126,585 138 S650 145,690 151 L690 170 L10 170Z"/><path className="line" d="M10 38 C80 46,100 62,125 65 S215 55,240 78 S330 95,355 102 S450 111,470 120 S570 126,585 138 S650 145,690 151"/></svg><div className="dots">{week.map((w,i)=><span key={w} style={{left:`${2+i*16.25}%`,top:`${18+i*9}%`}}><i/><b>{w}</b></span>)}</div></div><div className="chart-days">{days.map(d=><span key={d}>{d}</span>)}</div><div className="weight-footer"><span>시작 <b>75.2kg</b></span><span className="goal">목표 <b>65kg</b></span><span>이번 주 <b>-1.4kg</b></span></div></article>
          <article className="meal-card"><div className="card-head"><div><span className="eyebrow">오늘의 식사</span><h3>2 / 3끼 완료</h3></div><button onClick={() => setTab("recipes")}>전체보기 →</button></div><div className="meal-list"><div><span>🍳</span><p><b>아침</b><small>오트밀 단백질볼</small></p><strong>420 kcal</strong><i>✓</i></div><div><span>🍱</span><p><b>점심</b><small>닭가슴살 현미 덮밥</small></p><strong>580 kcal</strong><i>✓</i></div><div className="pending"><span>🥘</span><p><b>저녁</b><small>두부 버섯 볶음</small></p><strong>420 kcal</strong><i>○</i></div></div></article>
        </div>
      </section>}

      {tab === "recipes" && <section className="page-section"><div className="section-tools"><div><p>한 번 만들고, 2주를 든든하게.</p><span>{recipes.length}개의 레시피 · 총 {recipes.reduce((a,r)=>a+r.servings,0)}인분</span></div><button className="primary" onClick={()=>setModal(true)}>＋ 새 레시피</button></div><div className="recipe-grid">{recipes.map(r=><article className="recipe-card" key={r.id}><div className="food-cover"><span>{r.emoji}</span><i>{r.servings}인분</i></div><div className="recipe-body"><small>MEAL PREP</small><h3>{r.name}</h3><div className="nutrition"><span><b>{r.calories}</b>kcal</span><span><b>{r.protein}g</b>단백질</span><span><b>{r.carbs}g</b>탄수화물</span><span><b>{r.fat}g</b>지방</span></div></div></article>)}</div></section>}

      {tab === "ingredients" && <section className="page-section ingredient-page"><div className="search-wrap"><label>어떤 재료가 궁금한가요?</label><div><span>⌕</span><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="예: 닭가슴살, 두부, 계란" />{query && <button onClick={()=>setQuery("")}>×</button>}</div><small>영양 정보는 식품과 조리법에 따라 달라질 수 있어요.</small></div><div className="quick"><b>자주 찾는 재료</b>{foods.slice(0,5).map(f=><button key={f.name} onClick={()=>setQuery(f.name)}>{f.emoji} {f.name}</button>)}</div><div className="food-results"><div className="result-title"><h2>{query ? `“${query}” 검색 결과` : "추천 단백질 식재료"}</h2><span>{results.length}개</span></div>{results.length ? results.map(f=><article key={f.name}><div className="food-emoji">{f.emoji}</div><div className="food-name"><h3>{f.name}</h3><span>1인분 · {f.portion}</span></div><div className="protein-big"><small>단백질</small><b>{f.protein}<em>g</em></b></div><div><small>칼로리</small><b>{f.calories} kcal</b></div><div><small>탄수화물</small><b>{f.carbs}g</b></div><div><small>지방</small><b>{f.fat}g</b></div></article>) : <div className="empty">찾는 재료가 아직 없어요. 다른 이름으로 검색해보세요.</div>}</div></section>}
    </main>

    {modal && <div className="modal-backdrop" onMouseDown={()=>setModal(false)}><div className="modal" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>setModal(false)}>×</button><span className="eyebrow">NEW RECIPE</span><h2>새 레시피 만들기</h2><p>한 끼 기준 영양 정보를 입력해주세요.</p><form onSubmit={addRecipe}><label className="wide">레시피 이름<input name="name" required placeholder="예: 닭가슴살 현미 덮밥" /></label><label>만드는 양<input name="servings" type="number" min="1" defaultValue="12" required /><span>인분</span></label><label>칼로리<input name="calories" type="number" min="0" required /><span>kcal</span></label><label>단백질<input name="protein" type="number" min="0" step="0.1" required /><span>g</span></label><label>탄수화물<input name="carbs" type="number" min="0" step="0.1" required /><span>g</span></label><label>지방<input name="fat" type="number" min="0" step="0.1" required /><span>g</span></label><button className="primary wide" type="submit">레시피 저장하기</button></form></div></div>}
    {saved && <div className="toast">✓ 레시피를 저장했어요!</div>}
  </div>;
}
