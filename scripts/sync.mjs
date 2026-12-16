// Pulls runs from Intervals.icu (free; it syncs from Garmin Connect) into data/activities.json.
// Env: INTERVALS_API_KEY, INTERVALS_ATHLETE_ID (both from intervals.icu Settings, Developer Settings).
import { readFile, writeFile } from 'node:fs/promises';

const KEY = process.env.INTERVALS_API_KEY, ATH = process.env.INTERVALS_ATHLETE_ID;
const OLDEST = process.env.OLDEST || '2026-12-15';
if (!KEY || !ATH) { console.error('Set INTERVALS_API_KEY and INTERVALS_ATHLETE_ID.'); process.exit(1); }

const today = new Date().toISOString().slice(0, 10);
const url = `https://intervals.icu/api/v1/athlete/${encodeURIComponent(ATH)}/activities?oldest=${OLDEST}&newest=${today}`;
const res = await fetch(url, { headers: { Authorization: 'Basic ' + Buffer.from('API_KEY:' + KEY).toString('base64') } });
if (!res.ok) { console.error('Intervals.icu said', res.status, await res.text()); process.exit(1); }
const raw = await res.json();

const MI = 1609.344;
const num = v => (v == null || v === '' || !isFinite(+v)) ? null : +v;
const rpeFrom = s => { const m = String(s || '').match(/\b(?:effort|rpe)\s*[:=]?\s*(10|[1-9])\b/i) || String(s || '').match(/\be(10|[1-9])\b/i); return m ? +m[1] : null; };

const runs = (Array.isArray(raw) ? raw : []).filter(a => /run/i.test(String(a.type || a.sport_type || ''))).map(a => {
  const meters = num(a.distance) ?? num(a.icu_distance);
  if (!meters) return null;
  const text = `${a.name || ''} ${a.description || ''}`;
  const rpe = num(a.icu_rpe) ?? num(a.perceived_exertion) ?? rpeFrom(text);
  const ll = a.start_latlng || null;
  return {
    id: 'iv' + a.id,
    date: String(a.start_date_local || a.start_date || '').slice(0, 10),
    mi: +(meters / MI).toFixed(2),
    sec: num(a.moving_time) ?? num(a.elapsed_time),
    hr: num(a.average_heartrate) ? Math.round(a.average_heartrate) : null,
    elev: num(a.total_elevation_gain) != null ? Math.round(a.total_elevation_gain * 3.28084) : null,
    rpe: rpe && rpe <= 10 ? Math.round(rpe) : null,
    lat: Array.isArray(ll) ? +(+ll[0]).toFixed(4) : null,
    lng: Array.isArray(ll) ? +(+ll[1]).toFixed(4) : null,
    note: String(a.name || '').slice(0, 80),
    src: 'sync'
  };
}).filter(r => r && /^\d{4}-\d{2}-\d{2}$/.test(r.date)).sort((a, b) => a.date < b.date ? -1 : 1);

const path = new URL('../data/activities.json', import.meta.url);
const before = await readFile(path, 'utf8').catch(() => '[]');
const after = JSON.stringify(runs, null, 1) + '\n';
if (before.trim() === after.trim()) { console.log('No new runs.'); process.exit(0); }
await writeFile(path, after);
console.log(`Wrote ${runs.length} runs.`);
