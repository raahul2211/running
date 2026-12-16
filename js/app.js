// App: log sheet, event wiring, motion, boot. Loads last.
/* ================= log sheet ================= */
const FEEL=[['great','Great'],['good','Good'],['meh','Meh'],['rough','Rough']],RATE=[['easy','Easy'],['right','Right'],['hard','Hard']];
$('fFeel').innerHTML=FEEL.map(f=>`<label><input type="radio" name="feel" value="${f[0]}"><span>${f[1]}</span></label>`).join('');
$('fRate').innerHTML=RATE.map(f=>`<label><input type="radio" name="rate" value="${f[0]}" ${f[0]==='right'?'checked':''}><span>${f[1]}</span></label>`).join('');
const DEFR={easy:4,long:5,tempo:7,intervals:8,mp:6,hills:8,fartlek:7,tt:9,race:9,cross:3};
function syncForm(loads){
  const k=$('fK').value,str=k==='strength';
  $('runF').style.display=str?'none':'grid';$('strF').style.display=str?'grid':'none';
  $('lfT').textContent=(editing?'Edit ':'Log ')+(str?'a lift':'a run');
  $('wpL').style.display=['tempo','intervals','mp'].includes(k)?'grid':'none';
  if(str){const tpl=$('fTpl').value,sug=liftSug(tpl);$('fLoads').innerHTML=EX[tpl].filter(e=>e.ld).map(e=>`<label>${esc(e.n)} (lb)<input inputmode="decimal" data-ex="${e.k}" value="${loads&&loads[e.k]!=null?esc(loads[e.k]):sug[e.k]?sug[e.k].next:''}" autocomplete="off"></label>`).join('')}
}
function openLog(date,k,tpl,l){
  editing=l||null;$('lf').reset();
  $('fDate').value=l?l.date:(date||TISO);
  let kk=l?l.k:(k||'easy');
  if(!l&&!k){const d=pd(date||TISO),w=PL.weeks.find(x=>x.mon<=d&&d<=x.end);const s=w&&w.days[(d.getDay()+6)%7].find(isRun);if(s)kk=s.k}
  $('fK').value=kk;if(tpl||l&&l.tpl)$('fTpl').value=tpl||l.tpl;
  if(l){$('fMi').value=l.mi||'';$('fT').value=+l.sec?ttime(+l.sec):'';$('fWP').value=+l.wp?pace(+l.wp):'';$('fHR').value=l.hr||'';$('fR').value=l.rpe||DEFR[kk]||4;$('fPain').checked=!!l.pain;$('fN').value=l.note||'';
    if(l.feel){const r=document.querySelector(`input[name=feel][value=${l.feel}]`);if(r)r.checked=true}
    if(l.rating){const r=document.querySelector(`input[name=rate][value=${l.rating}]`);if(r)r.checked=true}}
  else $('fR').value=DEFR[kk]||4;
  $('fRo').textContent=$('fR').value;
  {const pl=l?placeOf(l):null;$('fPl').value=l?(l.place||(pl&&!String(pl.id).startsWith('new:')?pl.id:'')):(PLACE0||(tripAt(date||TISO)||{}).spot||'');$('fTr').checked=!!(l&&l.truffle)}
  syncForm(l&&l.loads);$('sheet').hidden=false;setTimeout(()=>$('fMi').focus(),60);
}
const closeLog=()=>{$('sheet').hidden=true;editing=null};
$('fK').onchange=()=>{const k=$('fK').value;if(DEFR[k]){$('fR').value=DEFR[k];$('fRo').textContent=DEFR[k]}syncForm()};
$('fTpl').onchange=()=>syncForm();
$('fR').oninput=()=>$('fRo').textContent=$('fR').value;
$('fX').onclick=closeLog;
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeLog()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheet').hidden)closeLog()});
$('lf').addEventListener('submit',async e=>{
  e.preventDefault();
  const k=$('fK').value,date=$('fDate').value;if(!date){toast('Pick a date.');return}
  let o={...(editing||{}),date,k,note:$('fN').value.trim()};
  if(k==='strength'){const loads={};document.querySelectorAll('#fLoads input').forEach(i=>{const v=parseFloat(i.value);if(v>0)loads[i.dataset.ex]=v});o={...o,tpl:$('fTpl').value,rating:(document.querySelector('input[name=rate]:checked')||{}).value||'right',loads}}
  else{const mi=parseFloat($('fMi').value);if(k!=='cross'&&!(mi>0)){toast('Add the miles.');return}
    const sec=ptime($('fT').value),wp=ptime($('fWP').value);if($('fT').value&&!sec){toast('Time looks off. Use 48:30 or 1:05:10.');return}
    o={...o,mi:mi>0?Math.round(mi*100)/100:0,sec:sec||null,wp:['tempo','intervals','mp'].includes(k)?(wp||null):null,hr:parseInt($('fHR').value)||null,rpe:+$('fR').value,feel:(document.querySelector('input[name=feel]:checked')||{}).value||null,pain:$('fPain').checked,place:$('fPl').value||null,truffle:$('fTr').checked}}
  const wasEdit=!!editing;await putLog(o);closeLog();
  toast(o.pain?'Logged. Next week eases off.':wasEdit?'Updated. Plan recalculated.':k==='race'||k==='tt'?'Logged. Every pace just updated.':'Logged. Truffle approves.',o.pain?'flop':k==='long'?'treat':'armsup');
});

/* ================= events ================= */
document.addEventListener('click',e=>{
  const t=e.target.closest('button,[data-rplan]');if(!t)return;
  if(t.dataset.tab){go(t.dataset.tab,t.dataset.anchor);return}
  if(t.dataset.rr){openReplay(t.dataset.rr);return}
  if(t.id==='rpx'){closeReplay();return}
  if(t.dataset.strat){SIM.strat=t.dataset.strat;renderSim();return}
  if(t.id==='creset'){try{localStorage.removeItem('r262_course')}catch(e){}renderSim();toast('Back to the approximate course.');return}
  if(t.dataset.play){wOpen(t.dataset.play);return}
  if(t.dataset.xch){exportChapter(t.dataset.xch);return}
  if(t.dataset.replay){wShow(0);return}
  if(t.dataset.day){openDay=openDay===t.dataset.day?null:t.dataset.day;renderWeek();return}
  if(t.dataset.goal){S.goal=t.dataset.goal;saveS();return}
  if(t.dataset.w!=null&&t.classList.contains('col')){selW=+t.dataset.w;openDay=null;renderWeek();renderSeason();$('week').scrollIntoView({behavior:'smooth',block:'start'});return}
  if(t.dataset.log!=null){PLACE0=t.dataset.place||null;const v=t.dataset.log;const ks=t.dataset.ks;openLog(v==='today'||!v?TISO:v,ks&&RUNK.concat(['strength','cross']).includes(ks)?ks:null,t.dataset.tpl||null);return}
  if(t.dataset.edit){const l=LOGS.find(x=>x.id===t.dataset.edit);if(l)openLog(null,null,null,l);return}
  if(t.dataset.go!=null){const c=PL.weeks.find(w=>w.isCur);selW=t.dataset.go==='cur'&&c?c.i:0;openDay=t.dataset.go==='cur'?TISO:iso(PL.weeks[selW].mon);renderWeek();renderSeason();go('plan','week');return}
  if(t.dataset.del){if(armed===t.dataset.del){armed=null;delLog(t.dataset.del)}else{armed=t.dataset.del;renderHist()}return}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.rst){const id=t.dataset.rst;S.races={...(S.races||{}),[id]:{...((S.races||{})[id]||{}),st:t.value,...(t.value==='skip'?{plan:false}:{})}};saveS('Race updated. Plan reshaped.')}
  if(t.dataset.rplan){const id=t.dataset.rplan;S.races={...(S.races||{}),[id]:{...((S.races||{})[id]||{}),plan:t.checked}};saveS(t.checked?'Added to the plan.':'Taken out of the plan.')}
});
$('wPrev').onclick=()=>{selW=Math.max(0,selW-1);openDay=null;renderWeek();renderSeason()};
$('wNext').onclick=()=>{selW=Math.min(PL.weeks.length-1,selW+1);openDay=null;renderWeek();renderSeason()};
$('wNow').onclick=()=>{selW=null;openDay=null;render()};
$('logNew').onclick=()=>{PLACE0=null;openLog(TISO)};
let rz;new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(PL)drawTraj()},150)}).observe($('traj'));

/* ================= v3: wiring ================= */
const PAT=`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'><g fill='none' stroke='#000' stroke-linecap='round' stroke-linejoin='round'><g transform='translate(40 42) rotate(-28)' stroke-width='3'><ellipse rx='11' ry='15'/><path d='M0-13c-6 7 6 19 0 26' stroke-width='2.5'/></g><g transform='translate(132 58) rotate(14)' stroke-width='4.5'><path d='M-10 9V0a10 10 0 0 1 20 0v9'/></g><g transform='translate(118 140) rotate(38) scale(.8)' stroke-width='3'><ellipse rx='11' ry='15'/><path d='M0-13c-6 7 6 19 0 26' stroke-width='2.5'/></g><g transform='translate(30 128)' stroke-width='3.5'><path d='M0 0l8 8-8 8M12 0l8 8-8 8'/></g></g></svg>`;
document.documentElement.style.setProperty('--patimg',`url("data:image/svg+xml,${encodeURIComponent(PAT)}")`);
$('fPl').innerHTML='<option value="">Not tagged</option>'+['Philly','Kuala Lumpur','Hanoi','Hoi An','Saigon'].map(c=>`<optgroup label="${c}">${PLACES.filter(p=>p.city===c).map(p=>`<option value="${p.id}">${esc(p.n)}</option>`).join('')}</optgroup>`).join('');
$('file').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)importFiles(f)};
{const dz=$('drop');['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('ov')}));['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('ov')}));dz.addEventListener('drop',e=>{const f=[...((e.dataTransfer&&e.dataTransfer.files)||[])];if(f.length)importFiles(f)})}
$('xcsv').onclick=async()=>{await saveFile('road-to-26-runs.csv','text/csv',runsCSV(LOGS));$('xmsg').textContent='Runs exported.'};
$('xjson').onclick=async()=>{await saveFile('road-to-26-backup.json','application/json',JSON.stringify({exported:new Date().toISOString(),settings:S,logs:OWN},null,1));$('xmsg').textContent='Backup saved. Drop it in the Lab to restore.';try{localStorage.setItem('r262_backup',TISO)}catch(e){}renderFeed()};
$('xics').onclick=async()=>{await saveFile('road-to-26-plan.ics','text/calendar',planICS());$('xmsg').textContent='Calendar saved. The plan adapts as you log, so re-export now and then.'};
$('demo').onchange=e=>{DEMO=e.target.checked;renderChapters()};
$('wx').onclick=wClose;$('wl').onclick=()=>wShow(WP.i-1);$('wr').onclick=()=>{if(WP.i<WP.s.length-1)wShow(WP.i+1);else wClose()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('rp').hidden){closeReplay();return}if($('wp').hidden)return;if(e.key==='Escape')wClose();else if(e.key==='ArrowRight')$('wr').click();else if(e.key==='ArrowLeft')wShow(WP.i-1)});
$('wf').addEventListener('pointerdown',()=>{WP.paused=true});addEventListener('pointerup',()=>{WP.paused=false});
$('wsave').onclick=async()=>{
  WP.paused=true;const b=await slidePNG(WP.s[WP.i]);if(!b){toast('Couldn\'t draw that slide.');return}
  const name=`wrapped-${WP.c.id}-${WP.i+1}${DEMO?'-demo':''}.png`;let ok=false;
  try{if(window.claude&&typeof window.claude.use==='function'){const d=await window.claude.use('downloads');if(d&&typeof d.save==='function'){await d.save({filename:name,data:b});ok=true}}}catch(e){}
  if(ok)toast('Slide saved.','armsup');else{$('saveimgi').src=URL.createObjectURL(b);$('saveimg').hidden=false}
};
document.addEventListener('input',e=>{if(e.target.id==='simT'){SIM.t=+e.target.value;renderSim()}});
document.addEventListener('change',async e=>{if(e.target.id!=='cfile')return;const f=e.target.files[0];e.target.value='';if(!f)return;const c=courseFromGPX(await f.text());
  if(!c){toast('No elevation in that file.');return}if(c.err){toast(c.err);return}try{localStorage.setItem('r262_course',JSON.stringify(c))}catch(e){}renderSim();toast('Course elevation loaded.','armsup')});
$('rp').addEventListener('click',e=>{if(e.target.id==='rp')closeReplay()});
if(/github\.io$/.test(location.hostname))$('ghNote').hidden=false;
$('saveimgx').onclick=()=>{$('saveimg').hidden=true;WP.paused=false};
document.querySelectorAll('nav.tabs button').forEach(b=>b.onclick=()=>go(b.dataset.tab));

/* ================= v3: motion ================= */
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');countUp(en.target);io.unobserve(en.target)}}),{rootMargin:'0px 0px -8% 0px'}):null;
function countUp(root){if(RM||!root)return;root.querySelectorAll('[data-count]').forEach(el=>{if(el.dataset.done)return;el.dataset.done=1;const to=parseFloat(el.dataset.count),dec=+el.dataset.dec||0,t0=performance.now();if(!isFinite(to))return;const fmt=v=>dec?v.toFixed(dec):Math.round(v).toLocaleString();const step=t=>{const p=Math.min(1,(t-t0)/1000),v=to*(1-Math.pow(1-p,3));el.textContent=fmt(v);if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
function fx(){const v=document.querySelector('.view.on')||document;v.querySelectorAll('.rv:not(.in)').forEach(el=>{if(io&&!RM)io.observe(el);else el.classList.add('in')});countUp(v.querySelector('.hero'))}
const hv=$('hv');
function vid(){if(!hv)return;try{if(curTab==='today'&&!RM&&!document.hidden){const p=hv.play();if(p&&p.catch)p.catch(()=>{})}else hv.pause()}catch(e){}}
if(RM&&hv){hv.removeAttribute('autoplay');try{hv.pause()}catch(e){}}
document.addEventListener('visibilitychange',vid);
addEventListener('scroll',()=>{if(curTab!=='today'||RM||!hv||innerWidth>=900)return;const y=scrollY;if(y<1000)hv.style.transform=`translateY(${(y*.3).toFixed(1)}px) scale(1.08)`},{passive:true});
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.btn,nav.tabs button,.nv button,.seg button,.day>button,.hist button');if(!b||RM)return;const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height)*2;const i=document.createElement('span');i.className='rip';i.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;b.appendChild(i);setTimeout(()=>i.remove(),650)});
if(matchMedia('(pointer:fine)').matches&&!RM){
  document.documentElement.classList.add('fx');
  const cd=$('cd'),cr=$('cr');let mx=-100,my=-100,rx=-100,ry=-100;
  addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;cd.style.transform=`translate(${mx}px,${my}px)`;const h=e.target.closest&&e.target.closest('button,a,summary,select,label,[data-w],.ch');cr.classList.toggle('hov',!!h)});
  addEventListener('pointerdown',()=>cr.classList.add('dn'));addEventListener('pointerup',()=>cr.classList.remove('dn'));
  document.addEventListener('pointerleave',()=>{cd.style.opacity=0;cr.style.opacity=0});document.addEventListener('pointerenter',()=>{cd.style.opacity='';cr.style.opacity=''});
  const loop=()=>{rx+=(mx-rx)*.18;ry+=(my-ry)*.18;cr.style.transform=`translate(${rx}px,${ry}px)`;requestAnimationFrame(loop)};loop();
}

/* ================= v3: boot ================= */
fillSettings();render();
{const c=PL.weeks.find(w=>w.isCur);if(c){openDay=TISO;renderWeek()}}
go(location.hash.slice(1)||'today');
(async()=>{
  try{const r=await fetch('data/activities.json',{cache:'no-store'});if(r.ok){const j=await r.json();const a=Array.isArray(j)?j:(j.activities||[]);
    SYNC=a.filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(String(x.date))&&+x.mi>0).map(x=>({...x,id:x.id||('s'+hsh(x.date+'|'+x.mi)),src:x.src||'sync',k:x.k||kindFrom(x.note,x.date,+x.mi)}));if(SYNC.length)render()}}catch(e){}
  try{let saved=null;try{saved=localStorage.getItem(LS)}catch(e){}if(!saved){const r=await fetch('data/settings.json',{cache:'no-store'});if(r.ok){S={...DEF,...(await r.json())};fillSettings();render()}}}catch(e){}
  try{const r=await fetch('data/feed.json',{cache:'no-store'});if(r.ok){const j=await r.json();FEED=Array.isArray(j)?j:(j.items||[]);renderFeed()}}catch(e){}
})();
if(window.claude&&typeof window.claude.use==='function'){
  window.claude.use('db').then(d=>{
    if(!d)return;db=d;
    try{
      d.collection('runs').onSnapshot(s=>{const cloud=s.docs.map(x=>({...x.data(),id:x.id}));const ids=new Set(cloud.map(l=>l.id));const localOnly=OWN.filter(l=>!ids.has(l.id));OWN=cloud.concat(localOnly);saveLocal();render();localOnly.forEach(o=>{d.doc('runs/'+o.id).set(o).catch(()=>{})})},()=>{});
      d.doc('config/settings').onSnapshot(s=>{if(s.exists){S={...DEF,...s.data()};fillSettings();saveLocal();render()}},()=>{});
      d.doc('config/feed').onSnapshot(s=>{if(s.exists){const x=s.data()||{};FEED=Array.isArray(x.items)?x.items:[];renderFeed()}},()=>{});
    }catch(err){}
  }).catch(()=>{});
}
