import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Flame,
  Leaf,
  Menu,
  Plus,
  Salad,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";

type Module = "overview" | "food" | "freshness" | "hygiene" | "kitchen" | "planner";
type Result = Record<string, unknown> | null;
type FoodAnalysis = {
  kind: string;
  result: Record<string, unknown>;
  disclaimer: string;
};

const navigation: { id: Module; label: string; icon: typeof Salad; group?: string }[] = [
  { id: "overview", label: "Overview", icon: Salad },
  { id: "food", label: "Food scanner", icon: ScanLine, group: "YOUR FOOD" },
  { id: "freshness", label: "Freshness check", icon: Leaf },
  { id: "hygiene", label: "Kitchen safety", icon: ShieldCheck, group: "IN THE KITCHEN" },
  { id: "kitchen", label: "Cooking assistant", icon: Utensils },
  { id: "planner", label: "Meal planner", icon: Clock3, group: "YOUR ROUTINE" },
];

const mealChecks = [
  ["handwashing", "Hands washed before prep"],
  ["hair", "Hair secured"],
  ["surfaces", "Prep surfaces clean"],
  ["separation", "Raw and ready-to-eat foods separated"],
  ["temperature", "Food stored at a safe temperature"],
];

function App() {
  const [active, setActive] = useState<Module>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((response) => setApiOnline(response.ok))
      .catch(() => setApiOnline(false));
  }, []);

  const changePage = (page: Module) => {
    setActive(page);
    setMenuOpen(false);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); changePage("overview"); }}>
          <span className="brand-mark"><Leaf size={18} strokeWidth={2.2} /></span>
          <span>foodverse<span className="brand-dot">.</span></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-picker">
          <span className="workspace-avatar">A</span>
          <span className="workspace-copy"><strong>Everyday kitchen</strong><small>Personal space</small></span>
          <ChevronDown size={15} />
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id}>
                {item.group && <div className="nav-group">{item.group}</div>}
                <button className={`nav-item ${active === item.id ? "nav-active" : ""}`} onClick={() => changePage(item.id)}>
                  <Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>
                  {item.id === "food" && <span className="nav-new">NEW</span>}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Sparkles size={16} /></div>
            <strong>A little more mindful.</strong>
            <p>Small, thoughtful choices add up to a healthier relationship with food.</p>
            <button onClick={() => changePage("planner")}>Explore meal planning <ArrowRight size={14} /></button>
          </div>
          <button className="profile-button">
            <span className="profile-avatar">A</span>
            <span className="profile-copy"><strong>Alex Morgan</strong><small>Personal account</small></span>
            <ChevronDown size={15} />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="breadcrumb"><span>FoodVerse</span><span className="crumb-slash">/</span><strong>{pageTitle(active)}</strong></div>
          <div className="topbar-actions">
            <span className={`api-status ${apiOnline ? "online" : ""}`}><i />{apiOnline ? "API connected" : apiOnline === false ? "API offline" : "Connecting"}</span>
            <button className="icon-button" aria-label="Notifications"><Bell size={17} /></button>
            <span className="top-avatar">A</span>
          </div>
        </header>
        <div className="page-content">
          {active === "overview" && <Overview onNavigate={changePage} />}
          {active === "food" && <FoodScanner />}
          {active === "freshness" && <Freshness />}
          {active === "hygiene" && <Hygiene />}
          {active === "kitchen" && <Cooking />}
          {active === "planner" && <Planner />}
        </div>
        <footer className="page-footer"><span>FoodVerse <span className="footer-dot">●</span> Thoughtful tools for everyday food</span><button><CircleHelp size={14} /> Help & feedback</button></footer>
      </main>
    </div>
  );
}

function pageTitle(page: Module) {
  return navigation.find((item) => item.id === page)?.label ?? "Overview";
}

function PageHeading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) {
  return (
    <div className="page-heading">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
      {children && <div className="heading-action">{children}</div>}
    </div>
  );
}

function Overview({ onNavigate }: { onNavigate: (page: Module) => void }) {
  const modules: { id: Module; label: string; detail: string; icon: typeof Salad; color: string; action: string }[] = [
    { id: "food", label: "Food scanner", detail: "Get a closer look at what's on your plate.", icon: ScanLine, color: "sage", action: "Scan a meal" },
    { id: "freshness", label: "Freshness check", detail: "Check visible signs before you decide.", icon: Leaf, color: "peach", action: "Check freshness" },
    { id: "hygiene", label: "Kitchen safety", detail: "A thoughtful prep-time safety checklist.", icon: ShieldCheck, color: "blue", action: "View checklist" },
    { id: "kitchen", label: "Cooking assistant", detail: "Make something lovely with what you have.", icon: Utensils, color: "yellow", action: "Find inspiration" },
  ];
  return (
    <>
      <div className="welcome-strip"><span><span className="sun-icon">☀</span> {new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase()}</span><span>Make today a little more nourishing <span className="welcome-leaf">✳</span></span></div>
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-tag"><span /> YOUR FOOD, IN CONTEXT</span>
          <h1>Good food choices<br />start with <em>good insight.</em></h1>
          <p>Make sense of what's on your plate, find inspiration in your kitchen, and build little habits that feel good.</p>
          <button className="button button-dark" onClick={() => onNavigate("food")}>Explore your food <ArrowRight size={16} /></button>
          <div className="hero-note"><Sparkles size={13} /> A little insight goes a long way</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-glow" />
          <div className="art-sun" />
          <div className="art-plate"><div className="plate-inner"><span className="plate-leaf one">✿</span><span className="plate-leaf two">✳</span><span className="plate-leaf three">✿</span><span className="plate-leaf four">✿</span><span className="plate-center">✦</span></div></div>
          <div className="art-caption"><span className="caption-dot" /> A fresh perspective<br /><small>on everyday eating</small></div>
          <div className="art-sparkle spark-one">✳</div><div className="art-sparkle spark-two">✦</div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">YOUR FOOD TOOLKIT</span><h2>What would you like to explore?</h2></div><button className="text-button" onClick={() => onNavigate("planner")}>See all tools <ArrowRight size={15} /></button></div>
        <div className="module-grid">
          {modules.map((item, index) => {
            const Icon = item.icon;
            return <button className="module-card" key={item.id} onClick={() => onNavigate(item.id)}>
              <div className={`module-icon ${item.color}`}><Icon size={20} strokeWidth={1.7} /></div>
              <span className="module-index">0{index + 1}</span>
              <h3>{item.label}</h3><p>{item.detail}</p>
              <span className="module-action">{item.action}<ArrowRight size={14} /></span>
            </button>;
          })}
        </div>
      </section>

      <section className="bottom-grid">
        <div className="planner-promo">
          <div className="promo-text"><span className="eyebrow">A GENTLER ROUTINE</span><h2>A week of good<br />things, planned.</h2><p>Simple meal ideas shaped around the way you like to eat.</p><button className="button button-dark" onClick={() => onNavigate("planner")}>Build my meal plan <ArrowRight size={15} /></button></div>
          <div className="promo-illustration" aria-hidden="true"><div className="promo-plate"><span>🥗</span></div><span className="promo-spark">✳</span><span className="promo-stem">✦</span></div>
        </div>
        <div className="today-card"><div className="today-top"><div><span className="eyebrow">A THOUGHT FOR TODAY</span><h3>Food isn't just fuel.</h3></div><span className="quote-mark">“</span></div><p>It's culture, comfort, connection, and the little rituals that make a day feel like yours.</p><div className="quote-footer"><span>Take what feels useful. Leave what doesn't.</span><span className="quote-leaf">✳</span></div></div>
      </section>
    </>
  );
}

function useRequest() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result>(null);
  async function send(path: string, body: unknown, isForm = false): Promise<Result> {
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch(path, {
        method: "POST",
        ...(isForm ? { body: body as FormData } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Something went wrong. Please try again.");
      setResult(data);
      return data;
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "The API could not be reached. Start the backend and try again.");
      return null;
    } finally { setBusy(false); }
  }
  return { busy, error, result, send };
}

function RequestStatus({ busy, error }: { busy: boolean; error: string }) {
  if (!busy && !error) return null;
  return <div className={`request-status ${error ? "error" : ""}`} role={error ? "alert" : "status"}>{busy && <span className="spinner" />}{error || "Working on it..."}</div>;
}

function FoodScanner() {
  const [food, setFood] = useState("avocado toast");
  const [servings, setServings] = useState("1");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [aiResult, setAiResult] = useState<FoodAnalysis | null>(null);
  const { busy, error, result, send } = useRequest();
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setAiResult(null);
  };
  const analyzeImage = async () => {
    if (!image) return;
    const form = new FormData(); form.append("image", image);
    const data = await send("/api/analyze-food", form, true);
    if (data) setAiResult(data as FoodAnalysis);
  };
  return (
    <>
      <PageHeading eyebrow="YOUR FOOD, IN FOCUS" title="Food scanner" description="Explore a food photo or look up a sample dish to see its estimated nutrition." />
      <div className="tool-layout">
        <section className="tool-card">
          <div className="tool-card-title"><span className="module-icon sage"><ScanLine size={19} /></span><div><h2>Take a closer look</h2><p>Choose an image or look up a sample dish.</p></div></div>
          <button className={`upload-zone ${preview ? "has-image" : ""}`} onClick={() => fileRef.current?.click()} type="button">
            {preview ? <img src={preview} alt="Selected food" /> : <><span className="upload-icon"><Plus size={20} /></span><strong>Choose a food photo</strong><span>JPG, PNG or WebP · up to 6 MB</span></>}
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleImage} />
          {image && <button className="button button-dark full-button" disabled={busy} onClick={analyzeImage}>{busy ? "Analyzing..." : "Analyze photo"} <Sparkles size={15} /></button>}
          <div className="form-divider"><span>OR LOOK UP A SAMPLE</span></div>
          <form onSubmit={(event: FormEvent) => { event.preventDefault(); void send("/api/nutrition", { food, servings: Number(servings) }); }}>
            <label className="field-label" htmlFor="food-name">Food or dish</label>
            <select id="food-name" value={food} onChange={(event) => setFood(event.target.value)}>
              {["avocado toast", "chicken salad", "lentil soup", "margherita pizza", "oatmeal with berries", "salmon with rice", "vegetable stir-fry"].map((item) => <option key={item}>{item}</option>)}
            </select>
            <label className="field-label" htmlFor="servings">Servings</label>
            <input id="servings" type="number" min="0.25" max="10" step="0.25" value={servings} onChange={(event) => setServings(event.target.value)} />
            <button className="button button-green full-button" disabled={busy} type="submit">{busy ? "Finding nutrition..." : "Show nutrition"} <ArrowRight size={15} /></button>
          </form>
          <RequestStatus busy={busy} error={error} />
        </section>
        <section className="result-card">
          <span className="eyebrow">YOUR FOOD SNAPSHOT</span>
          {aiResult ? <AiResult result={aiResult} /> : result ? <NutritionResult result={result} /> : <EmptyResult />}
        </section>
      </div>
    </>
  );
}

function EmptyResult() {
  return <div className="empty-result"><span className="empty-plate">✳</span><h3>Your food, made clearer.</h3><p>Choose a photo for optional AI analysis or explore an item in the sample nutrition catalog.</p><span className="fine-print"><CircleHelp size={13} /> Nutrition estimates are approximate, not medical advice.</span></div>;
}

function NutritionResult({ result }: { result: Result }) {
  const nutrition = result?.nutrition as Record<string, number>;
  return <div className="nutrition-result"><h2>{String(result?.food)}</h2><p className="result-subtitle">{String(result?.servings)} serving{Number(result?.servings) === 1 ? "" : "s"} · sample estimate</p><div className="calorie-box"><span>Estimated energy</span><strong>{nutrition.calories}<small> kcal</small></strong></div><div className="macro-list">{[["Protein", "protein", "macro-protein"], ["Carbohydrates", "carbs", "macro-carbs"], ["Fat", "fat", "macro-fat"]].map(([label, key, color]) => <div className="macro-row" key={key}><span><i className={color} />{label}</span><strong>{nutrition[key]} g</strong></div>)}</div><p className="result-note">{String(result?.note)}</p></div>;
}

function AiResult({ result }: { result: FoodAnalysis }) {
  if (result.kind === "error") return <div className="analysis-error"><CircleHelp size={22} /><h3>AI photo analysis isn't configured</h3><p>{String(result.result.message)}</p><p className="result-note">The sample nutrition lookup works without an AI key.</p></div>;
  if (result.kind === "freshness") {
    const cues = Array.isArray(result.result.visible_cues) ? result.result.visible_cues : [];
    return <div className="fresh-result"><div className="fresh-status"><span />Visible cues · {String(result.result.confidence ?? "uncertain")} confidence</div><h2 className="freshness-heading">Photo observations</h2>{cues.length ? <ul className="cue-list">{cues.map((cue, index) => <li key={`${String(cue)}-${index}`}>{String(cue)}</li>)}</ul> : <p>No specific visible cues were returned.</p>}<p>{String(result.result.cautious_guidance ?? "A photo cannot establish food safety.")}</p><div className="safety-callout"><ShieldCheck size={17} /><span>{result.disclaimer}</span></div></div>;
  }
  return <div className="nutrition-result"><h2>{String(result.result.food ?? "Food analysis")}</h2><p className="result-subtitle">AI visual estimate · {String(result.result.confidence ?? "uncertain")} confidence</p><div className="calorie-box"><span>Estimated energy per serving</span><strong>{String(result.result.estimated_calories_per_serving ?? "—")}<small> kcal</small></strong></div><div className="macro-list"><div className="macro-row"><span>Protein</span><strong>{String(result.result.protein_g ?? "—")} g</strong></div><div className="macro-row"><span>Carbohydrates</span><strong>{String(result.result.carbs_g ?? "—")} g</strong></div><div className="macro-row"><span>Fat</span><strong>{String(result.result.fat_g ?? "—")} g</strong></div></div><p className="result-note">{result.disclaimer}</p></div>;
}

function Freshness() {
  const [observations, setObservations] = useState<string[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [vision, setVision] = useState<FoodAnalysis | null>(null);
  const { busy, error, result, send } = useRequest();
  const ref = useRef<HTMLInputElement>(null);
  const signs = ["mold", "slimy texture", "unusual odor", "damaged packaging"];
  const toggle = (sign: string) => setObservations((current) => current.includes(sign) ? current.filter((value) => value !== sign) : [...current, sign]);
  const analyze = async () => {
    if (!image) return;
    const form = new FormData(); form.append("image", image);
    const data = await send("/api/analyze-freshness", form, true);
    if (data) setVision(data as FoodAnalysis);
  };
  return <>
    <PageHeading eyebrow="A CAREFUL LOOK" title="Freshness check" description="Note visible signs and get cautious guidance. A photo cannot tell you if food is safe." />
    <div className="tool-layout">
      <section className="tool-card">
        <div className="tool-card-title"><span className="module-icon peach"><Leaf size={19} /></span><div><h2>What do you notice?</h2><p>Check any signs you observe. Don't taste food to test it.</p></div></div>
        <div className="check-list">{signs.map((sign) => <label className="check-row" key={sign}><input type="checkbox" checked={observations.includes(sign)} onChange={() => toggle(sign)} /><span className="custom-check"><Check size={13} /></span><span>{sign.charAt(0).toUpperCase() + sign.slice(1)}</span></label>)}</div>
        <button className="button button-green full-button" disabled={busy} onClick={() => void send("/api/freshness", { observations })}>{busy ? "Checking..." : "Get cautious guidance"} <ArrowRight size={15} /></button>
        <div className="form-divider"><span>OPTIONAL PHOTO REVIEW</span></div>
        <button className="upload-zone compact-upload" onClick={() => ref.current?.click()} type="button">{preview ? <img src={preview} alt="Selected food for visual review" /> : <><span className="upload-icon"><Plus size={19} /></span><strong>Choose a photo</strong><span>AI review is optional · JPG, PNG or WebP</span></>}</button>
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const selected = event.target.files?.[0]; if (selected) { setImage(selected); setPreview(URL.createObjectURL(selected)); setVision(null); } }} />
        {image && <button className="button button-dark full-button" disabled={busy} onClick={analyze}>Review visible cues <Sparkles size={15} /></button>}
        <RequestStatus busy={busy} error={error} />
      </section>
      <section className="result-card"><span className="eyebrow">A NOTE ON FRESHNESS</span>{vision ? <AiResult result={vision} /> : result ? <FreshnessResult result={result} /> : <div className="empty-result"><span className="empty-plate freshness-plate">✿</span><h3>When in doubt, be cautious.</h3><p>Food safety depends on more than appearance. Storage time and temperature matter too.</p><div className="safety-callout"><ShieldCheck size={17} /><span>Never taste food to decide if it is safe.</span></div></div>}</section>
    </div>
  </>;
}

function FreshnessResult({ result }: { result: Result }) {
  return <div className="fresh-result"><div className={`fresh-status ${result?.status === "Caution" ? "caution" : ""}`}><span />{String(result?.status)}</div><p>{String(result?.message)}</p><div className="safety-callout"><ShieldCheck size={17} /><span>{String(result?.disclaimer)}</span></div></div>;
}

function Hygiene() {
  const [checks, setChecks] = useState<Record<string, boolean>>(Object.fromEntries(mealChecks.map(([key]) => [key, false])));
  const { busy, error, result, send } = useRequest();
  return <>
    <PageHeading eyebrow="A MOMENT BEFORE YOU COOK" title="Kitchen safety" description="A quick self-check for everyday food preparation. Not a compliance inspection." />
    <div className="tool-layout">
      <section className="tool-card"><div className="tool-card-title"><span className="module-icon blue"><ShieldCheck size={19} /></span><div><h2>Ready to prep?</h2><p>Mark the safety basics you've checked.</p></div></div><div className="check-list">{mealChecks.map(([key, label]) => <label className="check-row" key={key}><input type="checkbox" checked={checks[key]} onChange={() => setChecks((current) => ({ ...current, [key]: !current[key] }))} /><span className="custom-check"><Check size={13} /></span><span>{label}</span></label>)}</div><button className="button button-green full-button" disabled={busy} onClick={() => void send("/api/hygiene", { checks })}>{busy ? "Reviewing..." : "Review my checklist"} <ArrowRight size={15} /></button><RequestStatus busy={busy} error={error} /></section>
      <section className="result-card"><span className="eyebrow">YOUR PREP CHECK-IN</span>{result ? <div className="hygiene-result"><div className="score-ring"><strong>{String(result.score)}<small>%</small></strong></div><h3>{Number(result.score) === 100 ? "All checked off." : "A good start."}</h3><p>{String(result.message)}</p><div className="safety-callout"><ShieldCheck size={17} /><span>Wash hands and separate raw foods from ready-to-eat ingredients.</span></div></div> : <div className="empty-result"><span className="empty-plate safety-plate"><ShieldCheck size={27} /></span><h3>Good prep starts here.</h3><p>Take a moment to check your setup. Little steps make a safer kitchen.</p><div className="safety-callout"><CircleHelp size={17} /><span>This is a self-reported checklist, not video monitoring or a hygiene certification.</span></div></div>}</section>
    </div>
  </>;
}

function Cooking() {
  const [ingredients, setIngredients] = useState("");
  const [servings, setServings] = useState("2");
  const { busy, error, result, send } = useRequest();
  return <>
    <PageHeading eyebrow="A LITTLE KITCHEN INSPIRATION" title="Cooking assistant" description="Turn a few ingredients into a simple starting point for your next meal." />
    <div className="tool-layout">
      <section className="tool-card"><div className="tool-card-title"><span className="module-icon yellow"><Utensils size={19} /></span><div><h2>What's in your kitchen?</h2><p>Enter ingredients you have on hand.</p></div></div><form onSubmit={(event: FormEvent) => { event.preventDefault(); void send("/api/recipe", { ingredients: ingredients.split(",").map((item) => item.trim()).filter(Boolean), servings: Number(servings) }); }}><label className="field-label" htmlFor="ingredients">Ingredients <span>separate with commas</span></label><textarea id="ingredients" rows={4} placeholder="e.g. chickpeas, spinach, lemon, rice" value={ingredients} onChange={(event) => setIngredients(event.target.value)} required /><label className="field-label" htmlFor="recipe-servings">Servings</label><input id="recipe-servings" type="number" min="1" max="12" value={servings} onChange={(event) => setServings(event.target.value)} /><button className="button button-green full-button" disabled={busy} type="submit">{busy ? "Finding inspiration..." : "Find a starting point"} <Sparkles size={15} /></button></form><RequestStatus busy={busy} error={error} /></section>
      <section className="result-card"><span className="eyebrow">SOMETHING GOOD IS COOKING</span>{result ? <div className="recipe-result"><span className="recipe-icon">✳</span><h2>{String(result.title)}</h2><p className="result-subtitle">Serves {String(result.servings)}</p><h3>You'll need</h3><div className="ingredient-pills">{(result.ingredients as string[]).map((item) => <span key={item}>{item}</span>)}</div><h3>Let's make it</h3><ol className="recipe-steps">{(result.steps as string[]).map((step) => <li key={step}>{step}</li>)}</ol><p className="result-note">{String(result.note)}</p></div> : <div className="empty-result"><span className="empty-plate cook-plate">✦</span><h3>Good things start small.</h3><p>Tell us what you have. We'll help you find a simple way to bring it together.</p><div className="safety-callout"><Flame size={17} /><span>Keep food safety in mind as you cook.</span></div></div>}</section>
    </div>
  </>;
}

function Planner() {
  const [diet, setDiet] = useState("balanced");
  const [calories, setCalories] = useState("1800");
  const [allergies, setAllergies] = useState("");
  const { busy, error, result, send } = useRequest();
  const meals = (result?.meals as { name: string; type: string; calories: number; protein: number }[] | undefined) ?? [];
  return <>
    <PageHeading eyebrow="A GENTLER ROUTINE" title="Meal planner" description="Get a few flexible meal ideas, shaped around your preferences." />
    <div className="tool-layout">
      <section className="tool-card"><div className="tool-card-title"><span className="module-icon sage"><Clock3 size={19} /></span><div><h2>Make it yours</h2><p>Adjust these starting points to suit you.</p></div></div><form onSubmit={(event: FormEvent) => { event.preventDefault(); void send("/api/meal-plan", { diet, calorie_target: Number(calories), allergies: allergies.split(",").map((item) => item.trim()).filter(Boolean) }); }}><label className="field-label" htmlFor="diet">Eating style</label><select id="diet" value={diet} onChange={(event) => setDiet(event.target.value)}><option value="balanced">Balanced</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="high-protein">Higher protein</option></select><label className="field-label" htmlFor="calories">Daily calorie target <span>optional estimate</span></label><input id="calories" type="number" min="1000" max="5000" value={calories} onChange={(event) => setCalories(event.target.value)} /><label className="field-label" htmlFor="allergies">Allergies to exclude <span>comma separated</span></label><input id="allergies" type="text" placeholder="e.g. nuts, soy, fish" value={allergies} onChange={(event) => setAllergies(event.target.value)} /><button className="button button-green full-button" disabled={busy} type="submit">{busy ? "Putting ideas together..." : "Get meal ideas"} <ArrowRight size={15} /></button></form><RequestStatus busy={busy} error={error} /></section>
      <section className="result-card"><span className="eyebrow">A FEW IDEAS FOR YOUR DAY</span>{meals.length ? <div className="meal-result"><div className="meal-total"><div><span>Sample meal ideas</span><strong>{String(result?.total_calories)} <small>kcal</small></strong></div><span className="meal-target">Target · {String(result?.target_calories)} kcal</span></div>{meals.map((meal) => <div className="meal-row" key={meal.name}><span className="meal-icon">{meal.type === "Breakfast" ? "☀" : meal.type === "Lunch" ? "◒" : "☾"}</span><span className="meal-copy"><small>{meal.type}</small><strong>{meal.name}</strong></span><span className="meal-calories">{meal.calories} kcal</span></div>)}<p className="result-note">{String(result?.note)}</p></div> : <div className="empty-result"><span className="empty-plate planner-plate"><Clock3 size={24} /></span><h3>Your routine, your way.</h3><p>Choose a few preferences to get flexible sample meal ideas.</p><div className="safety-callout"><CircleHelp size={17} /><span>Not a prescription. Nutrition needs vary; consult a qualified professional for personal advice.</span></div></div>}</section>
    </div>
  </>;
}

export default App;
