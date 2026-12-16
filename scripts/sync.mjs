// Sync job. Runs in GitHub Actions twice a day, or on demand.
// 1. Pulls runs from Intervals.icu (Garmin source) into data/activities.json (upsert, 30-day lookback, never drops).
// 2. For each new run: heart rate and pace streams give the long-run fade score and a privacy-safe route shape;
//    Open-Meteo (free, no key) gives temperature and dew point at the start for heat adjustment.
// 3. Runs the plan engine and writes data/plan.json (next 8 days, paces, odds).
// 4. Pushes the next 7 days of runs to the Intervals.icu calendar, which sends them to the Garmin.
//
// Env: INTERVALS_API_KEY, INTERVALS_ATHLETE_ID. Optional: LOOKBACK_DAYS (30), SEASON_START (2026-12-15),
// PUSH_PLAN (1 = on), MAX_DETAIL (25 runs per sync get streams and weather).
import { readFile, writeFile } from 'node:fs/promises';
import { loadPlan, upcoming, summary, workoutText } from './planner.mjs';

const KEY = process.env.INTERVALS_API_KEY, ATH = process.env.INTERVALS_ATHLETE_ID;
const LOOKBACK = Math.max(1, +(process.env.LOOKBACK_DAYS || 30));
const SEASON_START = process.env.SEASON_START || '2026-12-15';
const PUSH = (process.env.PUSH_PLAN ?? '1') !== '0';
const MAX_DETAIL = +(process.env.MAX_DETAIL || 25);
if (!KEY || !ATH) { console.error('Set INTERVALS_API_KEY and INTERVALS_ATHLETE_ID.'); process.exit(1); }

const AUTH = { Authorization: 'Basic ' + Buffer.from('API_KEY:' + KEY).toString('base64') };
const API = 'https://intervals.icu/api/v1';
const file = p => new URL('../' + p, import.meta.url);
const readJSON = async (p, d) => { try { return JSON.parse(await readFile(file(p), 'utf8')); } catch { return d; } };
const writeIfChanged = async (p, obj) => {
  const before = await readFile(file(p), 'utf8').catch(() => '');
  const after = JSON.stringify(obj, null, 1) + '\n';
  if (before.trim() === after.trim()) return false;
  await writeFile(file(p), after); return true;
};
const iso = d => d.toISOString().slice(0, 10);
const num = v => (v == null || v === '' || !isFinite(+v)) ? null : +v;
const MI = 1609.344;

/* ---------- 1. activities ---------- */
let existing = await readJSON('data/activities.json', []);
if (!Array.isArray(existing)) existing = [];
const today = iso(new Date());
const rolling = iso(new Date(Date.now() - LOOKBACK * 864e5));
const oldest = existing.length ? (rolling > SEASON_START ? rolling : SEASON_START) : SEASON_START;

const res = await fetch(`${API}/athlete/${encodeURIComponent(ATH)}/activities?oldest=${oldest}&newest=${today}`, { headers: AUTH });
if (!res.ok) { console.error('Intervals.icu said', res.status, (await res.text()).slice(0, 300)); process.exit(1); }
const raw = await res.json();

// Same named spots as PLACES in js/data.js. Keep the two lists in step.
const PLACES = [
  ['artmuseum', 39.9656, -75.1810], ['boathouse', 39.9692, -75.1874], ['kelly', 39.9850, -75.1990], ['mlk', 39.9790, -75.1985],
  ['banks', 39.9530, -75.1805], ['pennpark', 39.9495, -75.1865], ['campus', 39.9522, -75.1932], ['clark', 39.9485, -75.2100],
  ['ritt', 39.9496, -75.1718], ['lemon', 39.9725, -75.1860], ['wiss', 40.0550, -75.2190], ['navy', 39.8930, -75.1760],
  ['klcc', 3.1550, 101.7140], ['perdana', 3.1440, 101.6850], ['hoankiem', 21.0285, 105.8522], ['hoian', 15.8770, 108.3270],
  ['anbang', 15.9140, 108.3380], ['saigon', 10.7740, 106.7060], ['taodan', 10.7745, 106.6920]
];
const hav = (a, b, c, d) => { const R = 6371e3, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const validLL = ll => Array.isArray(ll) && ll.length >= 2 && isFinite(+ll[0]) && isFinite(+ll[1]) && !(+ll[0] === 0 && +ll[1] === 0);
const snap = ll => {
  if (!validLL(ll)) return null;
  let best = null, bd = Infinity;
  for (const [id, la, lg] of PLACES) { const d = hav(+ll[0], +ll[1], la, lg); if (d < bd) { bd = d; best = id; } }
  return bd <= 2200 ? best : null;
};
const rpeFrom = s => { const m = String(s || '').match(/\b(?:effort|rpe)\s*[:=]?\s*(10|[1-9])\b/i) || String(s || '').match(/\be(10|[1-9])\b/i); return m ? +m[1] : null; };

let skippedStrava = 0;
const fresh = (Array.isArray(raw) ? raw : []).map(a => {
  if (a && a._note && String(a.source).toUpperCase() === 'STRAVA') { skippedStrava++; return null; }
  if (!/run/i.test(String(a.type || a.sport_type || ''))) return null;
  const meters = num(a.distance) ?? num(a.icu_distance);
  if (!meters) return null;
  const text = `${a.name || ''} ${a.description || ''}`;
  const rpe = num(a.icu_rpe) ?? num(a.perceived_exertion) ?? rpeFrom(text);
  const r = {
    id: 'iv' + a.id,
    date: String(a.start_date_local || a.start_date || '').slice(0, 10),
    mi: +(meters / MI).toFixed(2),
    sec: num(a.moving_time) ?? num(a.elapsed_time),
    hr: num(a.average_heartrate) ? Math.round(a.average_heartrate) : null,
    maxhr: num(a.max_heartrate) ? Math.round(a.max_heartrate) : null,
    elev: num(a.total_elevation_gain) != null ? Math.round(a.total_elevation_gain * 3.28084) : null,
    rpe: rpe && rpe <= 10 ? Math.round(rpe) : null,
    place: snap(a.start_latlng),
    note: String(a.name || '').slice(0, 80),
    src: 'sync'
  };
  // Kept only in memory for this run (never written): what streams and weather need.
  Object.defineProperty(r, '_x', { value: { aid: a.id, ll: validLL(a.start_latlng) ? a.start_latlng.map(Number) : null, t0: String(a.start_date_local || ''), dec: num(a.decoupling) }, enumerable: false });
  return /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r : null;
}).filter(Boolean);

/* ---------- 2. detail: streams (fade, shape) and weather ---------- */
const getStreams = async aid => {
  const r = await fetch(`${API}/activity/${encodeURIComponent(aid)}/streams.json?types=time,heartrate,velocity_smooth,latlng`, { headers: AUTH });
  if (!r.ok) return null;
  const j = await r.json();
  const by = {}; for (const s of (Array.isArray(j) ? j : [])) by[s.type] = s;
  let ll = null;
  if (by.latlng) {
    const d = by.latlng.data || [], d2 = by.latlng.data2;
    ll = Array.isArray(d2) ? d.map((la, i) => [la, d2[i]]) : (Array.isArray(d[0]) ? d : null);
  }
  return { t: by.time && by.time.data, hr: by.heartrate && by.heartrate.data, v: by.velocity_smooth && by.velocity_smooth.data, ll };
};

// Pace:HR decoupling, first half vs second half, skipping the first 5 minutes. Positive = fading.
function fadeOf(st) {
  const { t, hr, v } = st; if (!t || !hr || !v) return null;
  const n = Math.min(t.length, hr.length, v.length); if (n < 600) return null;
  const s0 = t.findIndex(x => x >= 300); if (s0 < 0) return null;
  const mid = Math.floor((s0 + n) / 2);
  const ef = (a, b) => { let vs = 0, hs = 0, c = 0; for (let i = a; i < b; i++) if (hr[i] > 60 && v[i] > 1) { vs += v[i]; hs += hr[i]; c++; } return c > 60 ? (vs / c) / (hs / c) : null; };
  const e1 = ef(s0, mid), e2 = ef(mid, n); if (!e1 || !e2) return null;
  return +(((e1 - e2) / e1) * 100).toFixed(1);
}

// Route shape for replays: metres relative to the start, first and last 400 m cut off (privacy zone),
// about 120 points, each with pace in seconds per mile. No latitude or longitude is stored.
function shapeOf(st) {
  const ll = st.ll; if (!ll || ll.length < 20) return null;
  const pts = ll.map((p, i) => ({ la: +p[0], lg: +p[1], v: st.v ? +st.v[i] : null })).filter(p => isFinite(p.la) && isFinite(p.lg) && !(p.la === 0 && p.lg === 0));
  if (pts.length < 20) return null;
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hav(pts[i - 1].la, pts[i - 1].lg, pts[i].la, pts[i].lg));
  const total = cum[cum.length - 1]; if (total < 1500) return null;
  const keep = pts.map((p, i) => ({ ...p, d: cum[i] })).filter(p => p.d >= 400 && p.d <= total - 400);
  if (keep.length < 10) return null;
  const o = keep[0], kx = 111320 * Math.cos(o.la * Math.PI / 180), ky = 110540;
  const step = (keep[keep.length - 1].d - keep[0].d) / 119;
  const out = []; let next = keep[0].d, buf = [];
  for (const p of keep) {
    if (p.v > .5) buf.push(MI / p.v);
    if (p.d >= next) {
      const pc = buf.length ? Math.round(buf.reduce((a, b) => a + b, 0) / buf.length) : null;
      out.push([Math.round((p.lg - o.lg) * kx), Math.round((p.la - o.la) * ky), pc]); buf = []; next += step;
    }
  }
  return out.length >= 10 ? out : null;
}

const wxCache = new Map();
async function weatherAt(ll, t0) {
  const date = t0.slice(0, 10), hh = (t0.slice(11, 13) || '07');
  const old = (Date.now() - Date.parse(date)) / 864e5 > 80;
  const base = old ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast';
  const q = `latitude=${ll[0].toFixed(3)}&longitude=${ll[1].toFixed(3)}&hourly=temperature_2m,dew_point_2m&temperature_unit=fahrenheit&timezone=auto` + (old ? `&start_date=${date}&end_date=${date}` : '&past_days=92&forecast_days=1');
  const key = base + q;
  if (!wxCache.has(key)) wxCache.set(key, fetch(`${base}?${q}`).then(r => r.ok ? r.json() : null).catch(() => null));
  const j = await wxCache.get(key); if (!j || !j.hourly) return null;
  const i = j.hourly.time.indexOf(`${date}T${hh}:00`); if (i < 0) return null;
  const t = j.hourly.temperature_2m[i], dp = j.hourly.dew_point_2m[i];
  return isFinite(t) && isFinite(dp) ? { t: Math.round(t), dp: Math.round(dp) } : null;
}

/* ---------- merge ---------- */
const byId = new Map(existing.map(r => [r.id, r]));
let added = 0, updated = 0, detailed = 0;
for (const r of fresh) {
  const old = byId.get(r.id);
  const merged = old ? { ...old } : {};
  for (const [k, v] of Object.entries(r)) if (v != null) merged[k] = v;
  const x = r._x;
  if (!merged.det && detailed < MAX_DETAIL) {
    detailed++;
    try {
      const st = await getStreams(x.aid);
      if (st) {
        const f = x.dec != null ? +x.dec.toFixed(1) : (merged.sec >= 3000 ? fadeOf(st) : null);
        if (f != null && merged.sec >= 3000) merged.fade = f;
        const sh = shapeOf(st); if (sh) merged.shape = sh;
      }
    } catch (e) { console.log('Streams skipped for', r.id, e.message); }
    try { if (x.ll) { const w = await weatherAt(x.ll, x.t0); if (w) merged.wx = w; } } catch (e) { console.log('Weather skipped for', r.id, e.message); }
    merged.det = 1;
  }
  if (!old) { byId.set(r.id, merged); added++; }
  else if (JSON.stringify(merged) !== JSON.stringify(old)) { byId.set(r.id, merged); updated++; }
}
const runs = [...byId.values()].map(({ lat, lng, ...rest }) => rest)
  .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : String(a.id) < String(b.id) ? -1 : 1);
console.log(`Window ${oldest} to ${today}: ${fresh.length} runs seen, ${added} new, ${updated} updated, ${detailed} detailed, ${runs.length} in file.`);
if (skippedStrava) console.log(`${skippedStrava} activities came from Strava and can't be read through the API. Keep Garmin connected in Intervals.icu.`);
if (await writeIfChanged('data/activities.json', runs)) console.log('Wrote data/activities.json.');

/* ---------- 3. plan file ---------- */
const settings = await readJSON('data/settings.json', {});
const logs = runs.map(r => ({ ...r, k: r.k || kindOf(r) }));
function kindOf(r) {
  const s = String(r.note || '').toLowerCase();
  if (/time ?trial|\btt\b/.test(s)) return 'tt';
  if (/\brace\b|\b5k\b.*race|half marathon/.test(s)) return 'race';
  if (/tempo|cruise|threshold/.test(s)) return 'tempo';
  if (/interval|repeat|\d+ ?x ?\d+/.test(s)) return 'intervals';
  if (/\bmp\b|marathon pace/.test(s)) return 'mp';
  if (/hill/.test(s)) return 'hills';
  if (/fartlek/.test(s)) return 'fartlek';
  return r.mi >= 9 ? 'long' : 'easy';
}
const ctx = await loadPlan(logs, settings);
const days = upcoming(ctx, 8);
const plan = { generated: new Date().toISOString(), timezone: 'America/New_York', ...summary(ctx), days: days.map(d => ({ ...d, sessions: d.sessions.map(({ w, ...s }) => s) })) };
const planForCompare = { ...plan, generated: undefined };
const prevPlan = await readJSON('data/plan.json', {});
if (JSON.stringify({ ...prevPlan, generated: undefined }) !== JSON.stringify(planForCompare)) { await writeFile(file('data/plan.json'), JSON.stringify(plan, null, 1) + '\n'); console.log('Wrote data/plan.json.'); }

/* ---------- 4. watch push ---------- */
if (PUSH) {
  const startISO = String(settings.start || '2027-01-04');
  const week = days.slice(0, 7).filter(d => d.date >= today && d.date >= startISO);
  const events = [];
  for (const d of week) d.sessions.forEach((s, i) => {
    if (!['easy', 'long', 'tempo', 'intervals', 'mp', 'hills', 'fartlek', 'tt', 'race'].includes(s.k)) return;
    events.push({ category: 'WORKOUT', type: 'Run', start_date_local: `${d.date}T00:00:00`, name: s.t, external_id: `r262-${d.date}-${i}`, description: workoutText(ctx, s), moving_time: null });
  });
  try {
    if (events.length) {
      const r = await fetch(`${API}/athlete/${encodeURIComponent(ATH)}/events/bulk?upsert=true`, { method: 'POST', headers: { ...AUTH, 'Content-Type': 'application/json' }, body: JSON.stringify(events.map(({ moving_time, ...e }) => e)) });
      console.log(r.ok ? `Pushed ${events.length} workouts to Intervals.icu.` : `Workout push failed: ${r.status} ${(await r.text()).slice(0, 200)}`);
    }
    // Remove our own future workouts that the plan no longer has (never touches past days or anything we didn't create).
    const end = days[Math.min(6, days.length - 1)].date;
    const ex = await fetch(`${API}/athlete/${encodeURIComponent(ATH)}/events?oldest=${today}&newest=${end}&category=WORKOUT`, { headers: AUTH });
    if (ex.ok) {
      const keep = new Set(events.map(e => e.external_id));
      for (const e of await ex.json()) {
        if (String(e.external_id || '').startsWith('r262-') && !keep.has(e.external_id) && String(e.start_date_local).slice(0, 10) >= today) {
          const del = await fetch(`${API}/athlete/${encodeURIComponent(ATH)}/events/${e.id}`, { method: 'DELETE', headers: AUTH });
          console.log(del.ok ? `Removed stale workout ${e.external_id}.` : `Couldn't remove ${e.external_id}: ${del.status}`);
        }
      }
    }
  } catch (e) { console.log('Workout push skipped:', e.message); }
  if (!week.length) console.log(`No workouts to push yet: the plan starts ${startISO}.`);
}
