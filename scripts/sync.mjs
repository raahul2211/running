// Pulls runs from Intervals.icu (free; it syncs from Garmin Connect) into data/activities.json.
// Env: INTERVALS_API_KEY, INTERVALS_ATHLETE_ID (Intervals.icu Settings, Developer Settings).
// Optional: LOOKBACK_DAYS (default 30), SEASON_START (default 2026-12-15).
//
// Safe by design:
// - Upserts by id. Runs already in the file are never dropped, even if they fall outside the window.
// - Rolling lookback, so late uploads (travel, watch not synced for days) still get picked up.
// - First run (empty file) backfills from SEASON_START.
// - No raw GPS goes in the file: start points are snapped to a named place, or left out.
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.INTERVALS_API_KEY, ATH = process.env.INTERVALS_ATHLETE_ID;
const LOOKBACK = Math.max(1, +(process.env.LOOKBACK_DAYS || 30));
const SEASON_START = process.env.SEASON_START || '2026-12-15';
if (!KEY || !ATH) { console.error('Set INTERVALS_API_KEY and INTERVALS_ATHLETE_ID.'); process.exit(1); }

const path = new URL('../data/activities.json', import.meta.url);
const beforeText = await readFile(path, 'utf8').catch(() => '[]');
let existing = [];
try { existing = JSON.parse(beforeText); if (!Array.isArray(existing)) existing = []; } catch { existing = []; }

const iso = d => d.toISOString().slice(0, 10);
const today = iso(new Date());
const rolling = iso(new Date(Date.now() - LOOKBACK * 864e5));
const oldest = existing.length ? (rolling > SEASON_START ? rolling : SEASON_START) : SEASON_START;

const url = `https://intervals.icu/api/v1/athlete/${encodeURIComponent(ATH)}/activities?oldest=${oldest}&newest=${today}`;
const res = await fetch(url, { headers: { Authorization: 'Basic ' + Buffer.from('API_KEY:' + KEY).toString('base64') } });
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
const snap = ll => {
  if (!Array.isArray(ll) || ll.length < 2 || !isFinite(+ll[0]) || !isFinite(+ll[1])) return null;
  let best = null, bd = Infinity;
  for (const [id, la, lg] of PLACES) { const d = hav(+ll[0], +ll[1], la, lg); if (d < bd) { bd = d; best = id; } }
  return bd <= 2200 ? best : null;
};

const MI = 1609.344;
const num = v => (v == null || v === '' || !isFinite(+v)) ? null : +v;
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
    elev: num(a.total_elevation_gain) != null ? Math.round(a.total_elevation_gain * 3.28084) : null,
    rpe: rpe && rpe <= 10 ? Math.round(rpe) : null,
    place: snap(a.start_latlng),
    note: String(a.name || '').slice(0, 80),
    src: 'sync'
  };
  return /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r : null;
}).filter(Boolean);

// Upsert: new values win, but a null from the API never erases a value already in the file.
const byId = new Map(existing.map(r => [r.id, r]));
let added = 0, updated = 0;
for (const r of fresh) {
  const old = byId.get(r.id);
  if (!old) { byId.set(r.id, r); added++; continue; }
  const merged = { ...old };
  for (const [k, v] of Object.entries(r)) if (v != null) merged[k] = v;
  if (JSON.stringify(merged) !== JSON.stringify(old)) { byId.set(r.id, merged); updated++; }
}
// Strip any raw coordinates left by older versions of this script.
const runs = [...byId.values()].map(({ lat, lng, ...rest }) => rest).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : String(a.id) < String(b.id) ? -1 : 1);

const after = JSON.stringify(runs, null, 1) + '\n';
console.log(`Window ${oldest} to ${today}: ${fresh.length} runs seen, ${added} new, ${updated} updated, ${runs.length} in file.`);
if (skippedStrava) console.log(`${skippedStrava} activities came from Strava and can't be read through the API. Make sure Garmin is connected in Intervals.icu.`);
if (beforeText.trim() === after.trim()) { console.log('No changes.'); process.exit(0); }
await writeFile(path, after);
console.log('Wrote data/activities.json.');
