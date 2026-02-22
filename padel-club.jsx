import { useState, useEffect, useCallback } from "react";

// ── Utilities ────────────────────────────────────────────────────────────────
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS   = ["Su","Mo","Tu","We","Th","Fr","Sa"];

const PERIODS = [
  {
    id: "morning", label: "בוקר", icon: "🌅",
    hours: [6,7,8,9,10,11].map(h => ({ id: `h${h}`, label: `${h}:00 – ${h+1}:00` }))
  },
  {
    id: "afternoon", label: "צהריים", icon: "☀️",
    hours: [12,13,14,15,16].map(h => ({ id: `h${h}`, label: `${h}:00 – ${h+1}:00` }))
  },
  {
    id: "evening", label: "ערב", icon: "🌙",
    hours: [17,18,19,20,21,22].map(h => ({ id: `h${h}`, label: `${h}:00 – ${h+1}:00` }))
  },
];

function skillLabel(v) {
  const map = {1:"מתחיל",2:"מתחיל מתקדם",3:"בינוני",4:"מתקדם",5:"מקצועי"};
  return map[Math.round(v)] || "";
}

function toKey(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function fromKey(k) { const [y,m,d] = k.split("-").map(Number); return new Date(y,m-1,d); }
function today() { const d = new Date(); d.setHours(0,0,0,0); return d; }

function calDays(year, month) {
  const first = new Date(year, month, 1);
  const last  = new Date(year, month+1, 0);
  const out   = [];
  for (let i = 0; i < first.getDay(); i++) out.push(null);
  for (let d = 1; d <= last.getDate(); d++) out.push(new Date(year, month, d));
  return out;
}

// ── Storage ──────────────────────────────────────────────────────────────────
const STORE_KEY = "padel-entries-v2";
async function loadEntries() {
  try { const r = await window.storage.get(STORE_KEY, true); return r ? JSON.parse(r.value) : []; }
  catch { return []; }
}
async function saveEntries(entries) {
  try { await window.storage.set(STORE_KEY, JSON.stringify(entries), true); } catch {}
}

// ── Router ───────────────────────────────────────────────────────────────────
function useRoute() {
  const [route, setRoute] = useState(window.location.hash || "#/");
  useEffect(() => {
    const h = () => setRoute(window.location.hash || "#/");
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  return route;
}

// ── CSS ──────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Frank+Ruhl+Libre:wght@300;400;500;700&display=swap');
:root{
  --gold:#f59e0b;--gold2:#d97706;--gold3:#fde68a;
  --blue:#1d4ed8;--blue2:#1e3a8a;--blue3:#3b82f6;--blue4:#60a5fa;
  --bg:#07090f;--bg2:#0f1623;--bg3:#172035;--bg4:#1e2d4a;
  --bd:#1e3a5f;--tx:#e8f0fe;--tx2:#7b9abf;
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{direction:rtl;text-align:right}
body{background:var(--bg);color:var(--tx);font-family:'Frank Ruhl Libre',serif;min-height:100vh}
h1,h2,h3{font-family:'Bebas Neue',sans-serif;letter-spacing:.04em}
.app{max-width:920px;margin:0 auto;padding:24px 16px 80px}

nav{display:flex;align-items:center;justify-content:space-between;padding:14px 28px;
  background:linear-gradient(90deg,var(--bg3),var(--bg2));
  border-bottom:1px solid var(--bd);position:sticky;top:0;z-index:100;backdrop-filter:blur(10px)}
.nav-brand{font-family:'Bebas Neue',sans-serif;font-size:1.7rem;
  background:linear-gradient(135deg,var(--gold),var(--gold3));
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:.12em}
.nav-links{display:flex;gap:8px}
.nav-link{color:var(--tx2);text-decoration:none;font-size:.875rem;font-weight:600;
  padding:6px 16px;border-radius:8px;transition:all .2s;font-family:'Frank Ruhl Libre',serif}
.nav-link:hover,.nav-link.active{background:var(--bg4);color:var(--gold)}

.card{background:linear-gradient(145deg,var(--bg2),var(--bg3));border:1px solid var(--bd);
  border-radius:14px;padding:24px;margin-bottom:20px;box-shadow:0 4px 24px rgba(0,0,0,.4)}
.card-title{font-family:'Bebas Neue',sans-serif;font-size:1.3rem;letter-spacing:.08em;
  margin-bottom:18px;display:flex;align-items:center;gap:8px;
  background:linear-gradient(90deg,var(--gold),var(--gold3));
  -webkit-background-clip:text;-webkit-text-fill-color:transparent}
.card-title-bar{width:3px;height:1.1em;background:linear-gradient(180deg,var(--gold),var(--gold2));
  border-radius:2px;flex-shrink:0;-webkit-text-fill-color:transparent;
  background-clip:unset;-webkit-background-clip:unset}

label.field-label{display:block;font-size:.78rem;font-weight:700;color:var(--tx2);
  text-transform:uppercase;letter-spacing:.1em;margin-bottom:6px}
input[type=text],input[type=tel]{width:100%;background:var(--bg4);border:1.5px solid var(--bd);
  border-radius:10px;padding:11px 16px;color:var(--tx);font-family:'Frank Ruhl Libre',serif;
  font-size:.95rem;outline:none;transition:border .2s;direction:rtl}
input[type=text]:focus,input[type=tel]:focus{border-color:var(--gold)}

/* Skill */
.skill-slider-wrap{margin-top:6px}
.skill-slider{-webkit-appearance:none;appearance:none;width:100%;height:6px;
  border-radius:4px;outline:none;cursor:pointer;direction:ltr}
.skill-slider::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;
  border-radius:50%;background:linear-gradient(135deg,var(--gold),var(--gold2));
  border:3px solid var(--bg);box-shadow:0 0 0 2px var(--gold2);cursor:pointer;transition:transform .15s}
.skill-slider::-webkit-slider-thumb:hover{transform:scale(1.15)}
.skill-display{display:flex;align-items:center;gap:12px;margin-top:10px}
.skill-value{font-size:2.2rem;font-family:'Bebas Neue',sans-serif;
  background:linear-gradient(135deg,var(--gold),var(--gold3));
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;line-height:1;min-width:56px}
.skill-right{flex:1}
.skill-label-text{font-size:.82rem;color:var(--tx2);font-weight:600;margin-bottom:6px}
.skill-bar-track{height:10px;background:var(--bg4);border-radius:6px;overflow:hidden}
.skill-bar-fill{height:100%;border-radius:6px;transition:width .25s ease;
  background:linear-gradient(90deg,var(--blue3),var(--gold))}
.skill-ticks{display:flex;justify-content:space-between;margin-top:4px}
.skill-tick{font-size:.65rem;color:var(--tx2)}

/* Calendar */
.cal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.cal-nav{cursor:pointer;background:var(--bg4);border:1px solid var(--bd);color:var(--tx);
  border-radius:8px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;
  font-size:1.2rem;transition:all .15s}
.cal-nav:hover{border-color:var(--gold);color:var(--gold)}
.cal-month-label{font-family:'Bebas Neue',sans-serif;font-size:1.2rem;letter-spacing:.06em}
.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.cal-day-name{text-align:center;font-size:.68rem;font-weight:700;color:var(--tx2);padding:5px 0;text-transform:uppercase}
.cal-cell{aspect-ratio:1;border-radius:9px;border:1.5px solid transparent;background:var(--bg4);
  display:flex;align-items:center;justify-content:center;font-size:.82rem;cursor:pointer;
  transition:all .15s;color:var(--tx);font-weight:500}
.cal-cell:hover:not(.disabled):not(.empty){border-color:var(--gold);color:var(--gold);background:rgba(245,158,11,.07)}
.cal-cell.selected{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#000;font-weight:700;border-color:var(--gold)}
.cal-cell.today-cell:not(.selected){border-color:var(--blue3)}
.cal-cell.disabled{color:var(--bd);cursor:not-allowed;background:transparent}
.cal-cell.empty{background:transparent;cursor:default}

/* Slots */
.slot-date-section{margin-bottom:24px}
.slot-date-header{font-weight:700;font-size:.95rem;color:var(--gold);margin-bottom:12px;
  padding-bottom:8px;border-bottom:1px solid var(--bd)}
.period-block{margin-bottom:14px}
.period-header{display:flex;align-items:center;gap:8px;font-size:.82rem;font-weight:700;
  color:var(--tx2);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;user-select:none}
.period-toggle-btn{cursor:pointer;background:none;border:none;color:var(--tx2);font-size:.8rem;
  transition:transform .2s;padding:0 2px}
.period-toggle-btn.open{transform:rotate(90deg)}
.period-title{cursor:pointer;display:flex;align-items:center;gap:5px}
.period-select-all{margin-right:auto;margin-left:0;font-size:.72rem;color:var(--blue4);
  cursor:pointer;font-weight:600;text-decoration:underline;text-underline-offset:2px;background:none;border:none;font-family:'Frank Ruhl Libre',serif}
.hours-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:7px}
.hour-check{display:flex;align-items:center;gap:7px;background:var(--bg4);border:1.5px solid var(--bd);
  border-radius:9px;padding:9px 13px;cursor:pointer;transition:all .15s;user-select:none;font-size:.8rem;font-weight:600}
.hour-check:hover{border-color:var(--gold);background:rgba(245,158,11,.06)}
.hour-check.checked{border-color:var(--gold);background:rgba(245,158,11,.1);color:var(--gold)}
.hour-check input{display:none}
.hour-dot{width:8px;height:8px;border-radius:50%;background:var(--bd);transition:background .15s;flex-shrink:0}
.hour-check.checked .hour-dot{background:var(--gold)}

.btn-primary{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#000;
  font-family:'Frank Ruhl Libre',serif;font-weight:800;font-size:1rem;border:none;border-radius:10px;
  padding:14px 28px;cursor:pointer;transition:all .2s;width:100%;letter-spacing:.04em}
.btn-primary:hover{filter:brightness(1.1);transform:translateY(-2px);box-shadow:0 6px 24px rgba(245,158,11,.3)}

.toast{position:fixed;bottom:32px;left:50%;transform:translateX(-50%);
  background:linear-gradient(135deg,var(--gold2),var(--gold));color:#000;font-weight:800;
  padding:13px 28px;border-radius:12px;font-size:.9rem;z-index:999;animation:slidein .3s ease;font-family:'Frank Ruhl Libre',serif}
@keyframes slidein{from{opacity:0;bottom:16px}to{opacity:1;bottom:32px}}

.field-error{color:#f87171;font-size:.75rem;margin-top:4px}

/* Admin */
.date-group{margin-bottom:32px}
.date-group-title{font-family:'Bebas Neue',sans-serif;font-size:1.5rem;
  background:linear-gradient(90deg,var(--gold),var(--gold3));
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;
  letter-spacing:.06em;margin-bottom:12px}
.badge{background:var(--bg4);border:1px solid var(--bd);border-radius:20px;
  font-size:.7rem;font-family:'Cairo',sans-serif;padding:2px 10px;color:var(--tx2)}
.badge.gold{border-color:var(--gold);color:var(--gold);background:rgba(245,158,11,.08)}
table{width:100%;border-collapse:collapse;font-size:.875rem}
th{text-align:right;color:var(--tx2);font-size:.7rem;text-transform:uppercase;
  letter-spacing:.06em;padding:8px 14px;border-bottom:1px solid var(--bd)}
td{padding:10px 14px;border-bottom:1px solid rgba(30,58,95,.5)}
tr:last-child td{border-bottom:none}
tr:hover td{background:rgba(30,58,95,.25)}
.admin-skill-wrap{display:flex;align-items:center;gap:8px}
.admin-bar-track{width:80px;height:7px;background:var(--bg4);border-radius:4px;overflow:hidden}
.admin-bar-fill{height:100%;border-radius:4px;background:linear-gradient(90deg,var(--blue3),var(--gold))}
.admin-skill-num{font-size:.82rem;font-weight:700;color:var(--gold);min-width:30px}
.period-admin-label{display:flex;align-items:center;gap:6px;font-size:.8rem;color:var(--gold);
  font-weight:700;margin-bottom:10px;padding:7px 12px;background:var(--bg4);
  border-radius:8px;border-right:3px solid var(--gold)}

.hero{text-align:center;padding:44px 0 32px}
.hero h1{font-size:3.8rem;line-height:1;color:var(--tx)}
.hero h1 span{background:linear-gradient(135deg,var(--gold),var(--gold3));
  -webkit-background-clip:text;-webkit-text-fill-color:transparent}
.hero p{color:var(--tx2);margin-top:10px;font-size:.95rem}
.hero-accent{display:inline-block;width:60px;height:3px;
  background:linear-gradient(90deg,var(--gold2),var(--blue3));border-radius:2px;margin:14px auto 0}
.empty-state{text-align:center;color:var(--tx2);padding:56px;font-size:.9rem}

@media(max-width:500px){
  .hero h1{font-size:2.6rem}
  .hours-grid{grid-template-columns:repeat(2,1fr)}
  th,td{padding:7px 8px;font-size:.78rem}
}
`;

// ── Skill Bar ─────────────────────────────────────────────────────────────────
function SkillBar({ value, onChange }) {
  const pct = ((value - 1) / 4 * 100);
  const trackStyle = {
    background: `linear-gradient(90deg, var(--gold) ${pct}%, var(--bg4) ${pct}%)`
  };
  return (
    <div className="skill-slider-wrap">
      <input
        type="range" min={1} max={5} step={0.1}
        value={value}
        className="skill-slider"
        style={trackStyle}
        onChange={e => onChange(parseFloat(parseFloat(e.target.value).toFixed(1)))}
      />
      <div className="skill-display">
        <div className="skill-value">{value.toFixed(1)}</div>
        <div className="skill-right">
          <div className="skill-label-text">{skillLabel(value)}</div>
          <div className="skill-bar-track">
            <div className="skill-bar-fill" style={{width:`${pct}%`}}/>
          </div>
          <div className="skill-ticks">
            {[1,2,3,4,5].map(n=><span key={n} className="skill-tick">{n}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminSkillBar({ value }) {
  const pct = ((value - 1) / 4 * 100);
  return (
    <div className="admin-skill-wrap">
      <span className="admin-skill-num">{typeof value==="number" ? value.toFixed(1) : value}</span>
      <div className="admin-bar-track">
        <div className="admin-bar-fill" style={{width:`${pct}%`}}/>
      </div>
    </div>
  );
}

// ── Calendar ──────────────────────────────────────────────────────────────────
function Calendar({ selected, onChange }) {
  const now = today();
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const cells = calDays(view.year, view.month);

  const toggle = (d) => {
    if (!d || d < now) return;
    const k = toKey(d);
    const next = new Set(selected);
    next.has(k) ? next.delete(k) : next.add(k);
    onChange([...next]);
  };
  const prev = () => setView(v => v.month===0?{year:v.year-1,month:11}:{year:v.year,month:v.month-1});
  const next = () => setView(v => v.month===11?{year:v.year+1,month:0}:{year:v.year,month:v.month+1});

  return (
    <div>
      <div className="cal-header">
        <button className="cal-nav" onClick={next}>›</button>
        <span className="cal-month-label">{MONTHS[view.month]} {view.year}</span>
        <button className="cal-nav" onClick={prev}>‹</button>
      </div>
      <div className="cal-grid">
        {DAYS.map(d => <div key={d} className="cal-day-name">{d}</div>)}
        {cells.map((d,i) => {
          if (!d) return <div key={i} className="cal-cell empty"/>;
          const k = toKey(d);
          const isPast = d < now;
          const isTdy  = k === toKey(now);
          const isSel  = selected.includes(k);
          return (
            <div key={i}
              className={`cal-cell${isPast?" disabled":""}${isTdy&&!isSel?" today-cell":""}${isSel?" selected":""}`}
              onClick={() => toggle(d)}>
              {d.getDate()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Time Slots ────────────────────────────────────────────────────────────────
function TimeSlots({ selectedDates, slots, onChange }) {
  const [open, setOpen] = useState({ morning:true, afternoon:true, evening:true });

  if (selectedDates.length === 0)
    return <p style={{color:"var(--tx2)",fontSize:".875rem"}}>בחר תאריכים קודם מהלוח שנה.</p>;

  const sorted = [...selectedDates].sort();

  const toggleHour = (dk, hid) => {
    const cur = slots[dk] || [];
    const next = cur.includes(hid) ? cur.filter(h=>h!==hid) : [...cur, hid];
    onChange({...slots, [dk]: next});
  };

  const toggleAll = (dk, hours, allChecked) => {
    const cur = new Set(slots[dk] || []);
    hours.forEach(h => allChecked ? cur.delete(h.id) : cur.add(h.id));
    onChange({...slots, [dk]: [...cur]});
  };

  return (
    <>
      {sorted.map(dk => {
        const d = fromKey(dk);
        const label = d.toLocaleDateString("he-IL",{weekday:"long",day:"numeric",month:"long"});
        const active = new Set(slots[dk] || []);
        return (
          <div key={dk} className="slot-date-section">
            <div className="slot-date-header">📅 {label}</div>
            {PERIODS.map(period => {
              const isOpen = open[period.id];
              const allChecked = period.hours.every(h => active.has(h.id));
              return (
                <div key={period.id} className="period-block">
                  <div className="period-header">
                    <button className={`period-toggle-btn${isOpen?" open":""}`}
                      onClick={()=>setOpen(p=>({...p,[period.id]:!p[period.id]}))}>▶</button>
                    <span className="period-title"
                      onClick={()=>setOpen(p=>({...p,[period.id]:!p[period.id]}))}>
                      {period.icon} {period.label}
                    </span>
                    <span style={{color:"var(--tx2)",fontSize:".72rem",marginRight:4}}>
                      {period.hours[0].label.split("–")[0].trim()} – {period.hours[period.hours.length-1].label.split("–")[1].trim()}
                    </span>
                    <button className="period-select-all"
                      onClick={()=>toggleAll(dk, period.hours, allChecked)}>
                      {allChecked ? "בטל הכל" : "בחר הכל"}
                    </button>
                  </div>
                  {isOpen && (
                    <div className="hours-grid">
                      {period.hours.map(h => {
                        const checked = active.has(h.id);
                        return (
                          <label key={h.id}
                            className={`hour-check${checked?" checked":""}`}
                            onClick={()=>toggleHour(dk,h.id)}>
                            <input type="checkbox" readOnly checked={checked}/>
                            <span className="hour-dot"/>
                            {h.label}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </>
  );
}

// ── Signup Page ───────────────────────────────────────────────────────────────
function SignupPage({ onSubmit }) {
  const [name,   setName]   = useState("");
  const [phone,  setPhone]  = useState("");
  const [skill,  setSkill]  = useState(3.0);
  const [dates,  setDates]  = useState([]);
  const [slots,  setSlots]  = useState({});
  const [toast,  setToast]  = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!name.trim())  e.name  = "שם נדרש";
    if (!phone.trim()) e.phone = "מספר טלפון נדרש";
    if (dates.length === 0) e.dates = "בחר לפחות תאריך אחד";
    if (!dates.some(d => (slots[d]||[]).length > 0)) e.slots = "בחר לפחות שעה אחת";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleDatesChange = (newDates) => {
    setDates(newDates);
    const pruned = {};
    newDates.forEach(d => { if (slots[d]) pruned[d] = slots[d]; });
    setSlots(pruned);
  };

  const submit = async () => {
    if (!validate()) return;
    const entry = { id:Date.now(), name:name.trim(), phone:phone.trim(), skill, dates, slots, submittedAt:new Date().toISOString() };
    await onSubmit(entry);
    setName(""); setPhone(""); setSkill(3.0); setDates([]); setSlots({});
    setToast(true);
    setTimeout(()=>setToast(false), 3500);
  };

  const err = k => errors[k] ? <p className="field-error">{errors[k]}</p> : null;

  return (
    <div className="app">
      <div className="hero">
        <h1>מועדון <span>פאדל</span></h1>
        <p>רשום את הזמינות שלך והצטרף למשחק הקרוב שמתאים לרמתך</p>
        <div className="hero-accent"/>
      </div>

      <div className="card">
        <div className="card-title"><span className="card-title-bar"/>01 · פרטי שחקן</div>
        <div style={{display:"grid",gap:18}}>
          <div>
            <label className="field-label">שם מלא</label>
            <input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="ישראל ישראלי"/>
            {err("name")}
          </div>
          <div>
            <label className="field-label">מספר טלפון</label>
            <input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="05x-xxx-xxxx"/>
            {err("phone")}
          </div>
          <div>
            <label className="field-label">רמת משחק</label>
            <SkillBar value={skill} onChange={setSkill}/>
            <p style={{color:"var(--tx2)",fontSize:".72rem",marginTop:6}}>
              1 = מתחיל · 2 = מתחיל מתקדם · 3 = בינוני · 4 = מתקדם · 5 = מקצועי
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title"><span className="card-title-bar"/>02 · בחר תאריכים</div>
        <Calendar selected={dates} onChange={handleDatesChange}/>
        {err("dates")}
      </div>

      <div className="card">
        <div className="card-title"><span className="card-title-bar"/>03 · זמני זמינות</div>
        <TimeSlots selectedDates={dates} slots={slots} onChange={setSlots}/>
        {err("slots")}
      </div>

      <button className="btn-primary" onClick={submit}>🎾 שלח זמינות</button>
      {toast && <div className="toast">✅ נרשמת בהצלחה!</div>}
    </div>
  );
}

// ── Admin Page ────────────────────────────────────────────────────────────────
function AdminPage({ entries }) {
  const grouped = {};
  entries.forEach(e => {
    e.dates.forEach(dk => {
      (e.slots[dk]||[]).forEach(hid => {
        if (!grouped[dk]) grouped[dk] = {};
        if (!grouped[dk][hid]) grouped[dk][hid] = [];
        grouped[dk][hid].push(e);
      });
    });
  });

  const sortedDates = Object.keys(grouped).sort();
  const allHours = PERIODS.flatMap(p=>p.hours);
  const getHour = hid => allHours.find(h=>h.id===hid);
  const getPeriod = hid => PERIODS.find(p=>p.hours.some(h=>h.id===hid));

  return (
    <div className="app">
      <div style={{paddingTop:24,marginBottom:16}}>
        <h2 style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:"2.2rem",letterSpacing:".06em"}}>
          לוח{" "}
          <span style={{background:"linear-gradient(135deg,var(--gold),var(--gold3))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            ניהול
          </span>
        </h2>
        <p style={{color:"var(--tx2)",fontSize:".875rem",marginTop:4}}>
          {entries.length} שחקנים רשומים · {sortedDates.length} ימים
        </p>
      </div>

      {sortedDates.length===0 ? (
        <div className="empty-state">אין רישומים עדיין. שתף את האפליקציה עם השחקנים!</div>
      ) : sortedDates.map(dk => {
        const d = fromKey(dk);
        const dateLabel = d.toLocaleDateString("he-IL",{weekday:"long",day:"numeric",month:"long",year:"numeric"});

        // Arrange by period
        const byPeriod = {};
        PERIODS.forEach(p => {
          const relevantHours = p.hours.filter(h => (grouped[dk]?.[h.id]||[]).length>0);
          if (relevantHours.length) byPeriod[p.id] = { period:p, hours:relevantHours };
        });

        return (
          <div key={dk} className="date-group">
            <div className="date-group-title">📅 {dateLabel}</div>
            {Object.values(byPeriod).map(({period, hours}) => (
              <div key={period.id} style={{marginBottom:16}}>
                <div className="period-admin-label">{period.icon} {period.label}</div>
                {hours.map(h => {
                  const players = grouped[dk][h.id];
                  const byLevel = {};
                  players.forEach(p => {
                    const key = (Math.round(p.skill*2)/2).toFixed(1);
                    if (!byLevel[key]) byLevel[key]=[];
                    byLevel[key].push(p);
                  });
                  return (
                    <div key={h.id} className="card" style={{marginBottom:10}}>
                      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12,flexWrap:"wrap"}}>
                        <span style={{fontWeight:700}}>{h.label}</span>
                        <span className="badge">{players.length} שחקנים</span>
                        {players.length>=4 && <span className="badge gold">✓ אפשר לסדר משחק</span>}
                      </div>
                      <table>
                        <thead>
                          <tr>
                            <th>שם</th>
                            <th>טלפון</th>
                            <th>רמה</th>
                            <th>זמן רישום</th>
                          </tr>
                        </thead>
                        <tbody>
                          {players.sort((a,b)=>b.skill-a.skill).map(p => (
                            <tr key={p.id}>
                              <td style={{fontWeight:600}}>{p.name}</td>
                              <td style={{color:"var(--tx2)",direction:"ltr",textAlign:"left"}}>{p.phone}</td>
                              <td><AdminSkillBar value={p.skill}/></td>
                              <td style={{color:"var(--tx2)",fontSize:".78rem"}}>
                                {new Date(p.submittedAt).toLocaleDateString("he-IL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div style={{marginTop:12,padding:"10px 14px",background:"var(--bg4)",borderRadius:8,
                        fontSize:".78rem",color:"var(--tx2)",display:"flex",flexWrap:"wrap",gap:14,alignItems:"center"}}>
                        <strong style={{color:"var(--tx)"}}>توزيع المستويات:</strong>
                        {Object.entries(byLevel).sort((a,b)=>parseFloat(b[0])-parseFloat(a[0])).map(([lvl,ps])=>(
                          <span key={lvl}>
                            مستوى {lvl}:{" "}
                            <strong style={{color:ps.length>=4?"var(--gold)":"var(--tx)"}}>{ps.length}</strong>
                            {ps.length>=4&&" 🎾"}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ── App Shell ─────────────────────────────────────────────────────────────────
export default function App() {
  const route = useRoute();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEntries().then(e => { setEntries(e); setLoading(false); });
  }, []);

  const handleSubmit = useCallback(async (entry) => {
    const next = [...entries, entry];
    setEntries(next);
    await saveEntries(next);
  }, [entries]);

  const isAdmin = route === "#/admin";

  return (
    <>
      <style>{CSS}</style>
      <nav>
        <div className="nav-brand">🎾 PADEL CLUB</div>
        <div className="nav-links">
          <a href="#/" className={`nav-link${!isAdmin?" active":""}`}>التسجيل</a>
          <a href="#/admin" className={`nav-link${isAdmin?" active":""}`}>الإدارة</a>
        </div>
      </nav>
      {loading ? (
        <div style={{textAlign:"center",padding:80,color:"var(--tx2)"}}>جاري التحميل…</div>
      ) : isAdmin ? (
        <AdminPage entries={entries}/>
      ) : (
        <SignupPage onSubmit={handleSubmit}/>
      )}
    </>
  );
}
