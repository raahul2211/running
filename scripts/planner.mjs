// Runs the browser plan engine (js/plan.js) in Node so the sync job can write data/plan.json
// and push the next 7 days of workouts to Intervals.icu (which sends them to the Garmin).
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

export async function loadPlan(runs, settings) {
  const code = await readFile(new URL('../js/plan.js', import.meta.url), 'utf8');
  const ctx = vm.createContext({ console });
  // Tests can pin the date: TODAY_OVERRIDE=2027-01-10
  if (process.env.TODAY_OVERRIDE) vm.runInContext(`(()=>{const R=Date,t=new R('${process.env.TODAY_OVERRIDE}T12:00:00').getTime();class D extends R{constructor(...a){a.length?super(...a):super(t)}static now(){return t}}globalThis.Date=D})()`, ctx);
  vm.runInContext(code, ctx, { filename: 'plan.js' });
  ctx.__runs = runs; ctx.__s = settings || {};
  vm.runInContext('S={...DEF,...__s};LOGS=__runs;OWN=__runs;PL=build();', ctx);
  return ctx;
}

const fmt = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const band = (p, w = 5) => `${fmt(p + w)}-${fmt(p - w)}/mi Pace`;

// Pace for a plan key, in seconds per mile.
function paceFor(ctx, key) {
  const P = vm.runInContext('PL.P', ctx), MP = vm.runInContext('PL.L.MP', ctx);
  return { E: null, T: P.T, I: P.I, M: MP, TEN: P.TEN, K5: P.k5 / 3.107, HALF: P.half / 13.109 }[key];
}

// Intervals.icu plain-text workout. Easy range comes slow-fast, like the app shows it.
export function workoutText(ctx, s) {
  const P = vm.runInContext('PL.P', ctx);
  const E = `${fmt(P.E[1])}-${fmt(P.E[0])}/mi Pace`;
  const w = s.w || {};
  const L = [];
  if (s.k === 'easy' || (s.k === 'long' && !w.f)) {
    L.push(`- ${w.e || s.mi}mi ${E}`);
    if (w.st) L.push('', `Strides ${w.st}x`, '- 20s fast and relaxed', '- 60s walk');
  } else if (s.k === 'long') {
    L.push(`- ${w.e}mi ${E}`, `- ${w.f[0]}mi ${band(paceFor(ctx, w.f[1]))}`);
  } else if (s.k === 'hills') {
    L.push('Warmup', `- ${w.wu}mi ${E}`, '', `Main Set ${w.hills}x`, '- Uphill hard 45s', '- Jog down 90s', '', 'Cooldown', `- ${w.cd}mi ${E}`);
  } else if (w.main) {
    L.push('Warmup', `- ${w.wu}mi ${E}`, '');
    for (const [n, len, unit, key] of w.main) {
      const p = paceFor(ctx, key), dur = unit === 'min' ? `${len}m` : `${len}${unit}`;
      L.push(n > 1 ? `Main Set ${n}x` : 'Main Set', `- ${dur} ${band(p, key === 'I' ? 6 : 5)}`);
      if (n > 1 && w.rec) L.push(`- ${w.rec} ${E}`);
      L.push('');
    }
    L.push('Cooldown', `- ${w.cd}mi ${E}`);
  }
  const notes = (s.steps || []).join(' ');
  return (L.length ? L.join('\n') + '\n\n' : '') + notes;
}

// Next n days of the plan as plain data, with pace targets as text.
export function upcoming(ctx, n = 8) {
  return vm.runInContext(`(()=>{const out=[];for(let k=0;k<${n};k++){const d=addD(TODAY,k),ds=iso(d);
    const w=PL.weeks.find(x=>x.mon<=d&&d<=x.end);if(!w){out.push({date:ds,sessions:[]});continue}
    const ss=w.days[(d.getDay()+6)%7];
    out.push({date:ds,week:w.i+1,phase:w.ph,sessions:ss.map(s=>({k:s.k,t:s.t,mi:s.mi||null,when:s.when||null,
      target:s.pk==='E'?pace(PL.P.E[1])+' to '+pace(PL.P.E[0])+'/mi':s.pk?pace({T:PL.P.T,I:PL.P.I,M:PL.L.MP,TEN:PL.P.TEN,K5:PL.P.k5/3.107,HALF:PL.P.half/13.109}[s.pk])+'/mi':null,
      steps:s.steps||[],w:s.w||null}))})}return out})()`, ctx);
}

export function summary(ctx) {
  return vm.runInContext(`(()=>{const o=odds(PL);return{vdot:+PL.F.V.toFixed(2),
    paces:{easy:pace(PL.P.E[1])+' to '+pace(PL.P.E[0]),marathon:pace(PL.L.MP),tempo:pace(PL.P.T),intervals:pace(PL.P.I)},
    predicted:{k5:ttime(PL.P.k5),half:ttime(PL.P.half),marathon:ttime(PL.P.mar)},goal:goal().l,
    odds:o?{goals:o.goals.map(g=>({goal:g.l,pct:Math.round(g.p*100)})),median:ttime(o.median),range:[ttime(o.lo),ttime(o.hi)],plan_done_pct:Math.round(o.comp*100),tests:o.tests}:null}})()`, ctx);
}
