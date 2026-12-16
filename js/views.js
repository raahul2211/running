// Views: every render function, Wrapped player and slide images, tab routing.
/* ================= render: hero ================= */
const PHL={return:'Return',base:'Base',bs:'Broad Street block',recover:'Recover',bridge:'Summer base',marathon:'Marathon block'};
const PH=w=>w.race?'Race week':w.ph==='marathon'&&w.wo<=2?'Taper':PHL[w.ph];
function tgt(s,P){
  if(!s.pk)return null;
  if(s.pk==='E')return[`${pace(P.E[0])}–${pace(P.E[1])}`,'easy pace /mi'];
  const v={M:PL.L.MP,T:P.T,I:P.I,TEN:P.TEN,K5:P.k5/3.107,HALF:P.half/13.11}[s.pk];
  return[pace(v),{M:'marathon pace /mi',T:'tempo pace /mi',I:'interval pace /mi',TEN:'10-mile pace /mi',K5:'5K pace /mi',HALF:'half pace /mi'}[s.pk]];
}
/* ================= render: goal ================= */
function renderGoal(){
  const F=PL.F,P=PL.P,g=goal(),Vg=goalV(g),V0=F.hist[0].V,now=TODAY<pd(S.start)?pd(S.anchorD):TODAY;
  $('gseg').innerHTML=Object.entries(GOALS).map(([k,x])=>`<button aria-pressed="${S.goal===k}" data-goal="${k}">${esc(x.l)}</button>`).join('');
  const need=Vg-F.V,req=vReq(now),gap=F.V-req;
  $('glede').textContent=`You're starting from a ${S.anchorT} 5K estimate, which is ${ttime(predict(42195,V0))} marathon fitness. ${g.l} needs a VDOT of ${Vg.toFixed(1)} by November: +${(Vg-V0).toFixed(1)} from where you started. For scale, your 3:42 PR was about ${vdot(42195,ptime(S.pr)||13320).toFixed(1)}.`;
  $('gkp').innerHTML=`<div class="acc"><b data-count="${F.V.toFixed(1)}" data-dec="1">${F.V.toFixed(1)}</b><span>VDOT now</span></div><div><b data-count="${Vg.toFixed(1)}" data-dec="1">${Vg.toFixed(1)}</b><span>needed for ${esc(g.l)}</span></div><div><b>${gap>=0?'+':''}${gap.toFixed(1)}</b><span>${gap>=0?'ahead of':'behind'} today's path</span></div>`;
  $('glede').textContent+=' '+(need<=0?`Current fitness already predicts ${ttime(P.mar)}. Raise the goal.`:gap>=0?'On the path. Keep stacking boring weeks.':`${(-gap).toFixed(1)} VDOT behind today's path. Log a race or time trial before reading too much into it.`);
  drawTraj();
  const cps=[{n:'Jan time trial',d:iso(addD(monday(pd(S.start)),15)),mi:3.1},...planRaces().filter(r=>r.id!=='philly'&&r.mode==='race').map(r=>({n:r.n,d:r.d,mi:r.mi})),{n:S.raceName,d:S.race,mi:26.2}].sort((a,b)=>a.d<b.d?-1:1);
  $('cps').innerHTML=`<thead><tr><th>Checkpoint</th><th>Date</th><th class="n">On track</th><th class="n">You</th></tr></thead><tbody>`+cps.map(c=>{
    const tg=predict(c.mi*MI,vReq(pd(c.d)));const lg=LOGS.find(l=>l.date===c.d&&(l.k==='race'||l.k==='tt')&&+l.sec);
    const you=lg?`<span class="${+lg.sec<=tg?'ok':'bad'}">${ttime(+lg.sec)}</span>`:'<span class="mu">–</span>';
    return`<tr><td>${esc(c.n)}</td><td>${fd(pd(c.d),{month:'short',day:'numeric'})}</td><td class="n">${ttime(tg)}</td><td class="n">${you}</td></tr>`}).join('')+'</tbody>';
}
function drawTraj(){
  const el=$('traj'),W=Math.max(280,el.clientWidth||600),H=Math.round(Math.min(300,Math.max(220,W*.45))),pl=34,pr=40,pt=14,pb=28;
  const F=PL.F,d0=pd(S.anchorD),d1=pd(S.race),T=dayDiff(d0,d1);
  const Vs=[F.hist[0].V,...F.hist.map(h=>h.V),goalV(GOALS.s320)];
  const lo=Math.floor(Math.min(...Vs)-1),hi=Math.ceil(Math.max(...Vs)+1);
  const x=d=>pl+(W-pl-pr)*Math.max(0,Math.min(1,dayDiff(d0,d)/T)),y=v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo));
  let s=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Fitness path to goal">`;
  s+=`<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--or)" stop-opacity=".22"/><stop offset="1" stop-color="var(--or)" stop-opacity="0"/></linearGradient></defs>`;
  for(let v=Math.ceil(lo/4)*4;v<=hi;v+=4)s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--ln)"/><text x="${pl-6}" y="${y(v)+4}" font-size="11" text-anchor="end" fill="var(--mu)">${v}</text>`;
  for(let m=0;m<12;m++){const d=new Date(d0.getFullYear(),d0.getMonth()+m+1,1,12);if(d>d1)break;if(m%2)continue;s+=`<text x="${x(d)}" y="${H-8}" font-size="11" text-anchor="middle" fill="var(--mu)">${fd(d,{month:'short'})}</text>`}
  for(const [k,g] of Object.entries(GOALS)){
    const pts=[];for(let i=0;i<=48;i++){const d=addD(d0,T*i/48);pts.push([x(d),y(vReq(d,g))])}
    const path='M'+pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join('L');const sel=k===S.goal;
    if(sel)s+=`<path d="${path}L${W-pr},${H-pb}L${pl},${H-pb}Z" fill="url(#ga)"/>`;
    s+=`<path d="${path}" fill="none" stroke="${sel?'var(--or)':'var(--mu)'}" stroke-width="${sel?3:1.5}" ${sel?'pathLength="1" class="draw"':'stroke-dasharray="4 5" opacity=".6"'} stroke-linecap="round"/>`;
    s+=`<text x="${W-pr+6}" y="${pts[48][1]+4}" font-size="12" font-weight="${sel?700:500}" fill="${sel?'var(--or)':'var(--mu)'}">${esc(g.short)}</text>`;
  }
  for(const r of planRaces())if(r.id!=='philly')s+=`<rect x="${x(pd(r.d))-4}" y="${H-pb-4}" width="8" height="8" transform="rotate(45 ${x(pd(r.d))} ${H-pb})" fill="var(--or)" opacity=".8"><title>${esc(r.n)}</title></rect>`;
  if(TODAY>d0&&TODAY<d1)s+=`<line x1="${x(TODAY)}" x2="${x(TODAY)}" y1="${pt}" y2="${H-pb}" stroke="var(--ink)" stroke-dasharray="2 4" opacity=".5"/>`;
  const hp=F.hist.map(h=>[x(pd(h.date)),y(h.V)]);
  if(hp.length>1)s+=`<path d="M${hp.map(p=>p.join(',')).join('L')}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  s+=hp.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--sf)" stroke="var(--ink)" stroke-width="2.5"><title>${esc(F.hist[i].why)}</title></circle>`).join('');
  s+=`<line id="tl" x1="0" x2="0" y1="${pt}" y2="${H-pb}" stroke="var(--or)" opacity="0"/><circle id="tc" r="5" fill="var(--or)" opacity="0"/></svg><div class="tipb" id="tb"></div>`;
  el.innerHTML=s;
  const svg=el.querySelector('svg'),tb=$('tb'),tl=$('tl'),tc=$('tc');
  const mv=e=>{const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*(W/r.width);const f=Math.max(0,Math.min(1,(px-pl)/(W-pl-pr)));const d=addD(d0,Math.round(T*f));const v=vReq(d);const xx=x(d),yy=y(v);
    tl.setAttribute('x1',xx);tl.setAttribute('x2',xx);tl.setAttribute('opacity',.6);tc.setAttribute('cx',xx);tc.setAttribute('cy',yy);tc.setAttribute('opacity',1);
    tb.textContent=`${fd(d,{month:'short',day:'numeric'})}: VDOT ${v.toFixed(1)} · 5K ${ttime(predict(5000,v))}`;tb.style.left=(xx/W*r.width)+'px';tb.style.top=(yy/H*r.height)+'px';tb.style.opacity=1};
  svg.addEventListener('pointermove',mv);svg.addEventListener('pointerdown',mv);svg.addEventListener('pointerleave',()=>{tb.style.opacity=0;tl.setAttribute('opacity',0);tc.setAttribute('opacity',0)});
}

/* ================= render: stress test ================= */
function renderStress(){
  const V0=PL.F.hist[0].V,g=goal();
  const items=[
    ['The starting number is a guess','high',`Your 24:30 is an estimate, and the Christmas Run (30:33 at a friend's pace, sub-6 last 0.2) tells us you had a lot left, not how much. Start too fast and you get the old burnout; start too slow and the first month feels pointless.`,`Paces start from 24:30. The Jan 19 time trial replaces it with a real number, and Cupid's Chase checks it again in February. Easy runs have a pace ceiling either way.`],
    ['3:20 is a very big ask','high',`From ${V0.toFixed(1)}: beating 3:42 needs +${(goalV(GOALS.pr)-V0).toFixed(1)} VDOT, sub 3:30 needs +${(goalV(GOALS.s330)-V0).toFixed(1)}, 3:20 needs +${(goalV(GOALS.s320)-V0).toFixed(1)} in 11 months. ${goalV(GOALS.s320)-V0>12?'+12 or more is rare.':'Returning runners gain fast early and weight coming off helps every pace, so this is ambitious but realistic if the Jan 19 trial backs up the 24:30.'}`,`Default goal is sub 3:30 with 3:20 shown as the stretch. Checkpoints say at each race whether you're on the path, so the goal gets picked by data at Broad Street, not by hope now.`],
    ['Peak mileage was too low for the goal','med','The first version peaked at 48 miles. That fits beating 3:42, not sub 3:30.',`Peak now follows the goal: 48 / 52 / 56. Currently ${peakMi()} mi. Override in Settings.`],
    ['Six races in spring','med','Cupid, Shamrock, maybe Love Run, Hot Chocolate, Broad Street. Racing every other weekend quietly replaces training.','A 5K weekend turns Tuesday easy. The half runs as a long run. Time trials drop when a race is within 10 days.'],
    ['"I\'m good at pushing myself"','high','Pushing is the exact habit that burned you out last time: every run near tempo.','Easy runs faster than the ceiling get flagged. Workouts only count if effort stayed on target. Training load warns above 1.5×.'],
    ['Philly summer','med','July and August long runs in humidity will be slow, and it can feel like fitness is sliding.','Easy and long runs never move your fitness score. Run summer by effort; only workouts and races reset paces.'],
    ['Logging gaps','med','The plan only adapts to what it sees. Strava wants a subscription for its connector, and unlogged weeks are invisible.','Drop a Garmin CSV, Strava export or GPX files in the Lab, or let the GitHub version sync nightly. Screenshots in chat still work.'],
    ['Three weeks abroad right before day one','med','Malaysia and Vietnam end Jan 3, week one starts Jan 4. Jet lag plus heat plus wedding food is a recipe for a rough first week.','Chapter 0 is optional runs only, nothing graded. Week one starts at 14 mi and the time trial waits until Jan 19, two weeks after you land.'],
    ['Lifting creep','low','Heavy summer lifting plus rising miles can turn legs to concrete.','Lifting caps at 4 × 5 in summer, drops to maintenance in the block and stops two weeks out.']
  ];
  $('st').innerHTML=items.map((x,i)=>`<div class="card rv"><span class="sev">${{high:'Big risk',med:'Real risk',low:'Minor'}[x[1]]}</span><h3>${esc(x[0])}</h3><p class="sm" style="margin:0">${esc(x[2])}</p><div class="fix"><b>Built in:</b> ${esc(x[3])}</div></div>`+(i===3?`<figure class="photo rv" style="min-height:300px"><img src="photos/flop.jpg" alt="Truffle flopped flat on the sidewalk, refusing to walk" loading="lazy"><figcaption>What the old plan felt like by March.</figcaption></figure>`:'')).join('');
}

/* ================= render: coach ================= */
function renderCoach(){
  const P=PL.P,graded=PL.weeks.filter(w=>w.g&&w.g.s!=='none'),last=graded[graded.length-1];
  const cur=PL.weeks.find(w=>w.isCur)||PL.weeks.find(w=>w.mon>TODAY);
  const NAME={green:['On track',''],yellow:['Hold','yellow'],red:['Pull back','red']};
  let h='';
  if(!last)h=`<span class="pill">Waiting on data</span><div class="stat" style="margin-top:8px">Log your runs</div><p class="mu" style="margin:6px 0 0">Every finished week gets graded on miles, effort and pain, and the next one adjusts.</p>`;
  else{const n=NAME[last.g.s];h=`<span class="pill ${n[1]}">Week ${last.i+1}</span><div class="stat" style="margin-top:8px">${n[0]}</div><ul>${last.g.why.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`}
  if(cur&&cur.why.length)h+=`<p class="sm" style="margin:12px 0 0"><b>Week ${cur.i+1} adjustments:</b> ${esc(cur.why.join('. '))}.</p>`;
  const recent=LOGS.filter(l=>l.k==='easy'&&+l.mi>0&&+l.sec>0&&dayDiff(pd(l.date),TODAY)<=14);
  const fast=recent.filter(l=>+l.sec/+l.mi<P.E[0]-5);
  if(fast.length>=2&&fast.length*2>=recent.length)h+=`<p class="sm" style="margin:12px 0 0;color:var(--amb)"><b>${fast.length} of ${recent.length} easy runs</b> were faster than ${pace(P.E[0])}. That's the old burnout pattern.</p>`;
  const ac=acwr();if(ac&&!ac.cal&&ac.r>1.5)h+=`<p class="sm" style="margin:12px 0 0;color:var(--amb)"><b>Load is ${ac.r.toFixed(2)}× your average.</b> Make the next two days genuinely easy.</p>`;
  if(PL.painRecent)h+=`<p class="sm" style="margin:12px 0 0;color:var(--red)"><b>Pain flagged.</b> Workouts are easy until a week passes clean. Still there in 3 days, get it looked at.</p>`;
  $('status').innerHTML=h;
  const gM=goal().t/(42195/MI);
  const rows=[['E',`${pace(P.E[0])}–${pace(P.E[1])}`,'Easy and long runs. Most of your miles.',''],['M',pace(PL.L.MP),'Marathon pace you train at.',`goal ${pace(gM)}`],['10',pace(P.TEN),'Broad Street pace.',''],['T',pace(P.T),'Tempo and cruise intervals.',''],['I',pace(P.I),'800 to 1200 m reps.','']];
  $('paces').innerHTML=rows.map(r=>`<div><span class="k">${r[0]}</span><span class="sm">${esc(r[2])}</span><span class="v">${esc(r[1])}${r[3]?`<small>${esc(r[3])}</small>`:''}</span></div>`).join('');
  $('pnote').textContent=`Per mile, from VDOT ${PL.F.V.toFixed(1)}. Recalculates with every race, time trial or workout you log.`;
}

/* ================= render: week ================= */
function sessHTML(s,date){
  const P=PL.P;
  if(s.k==='rest')return`<div class="ses"><span class="tag">Rest</span><h3>${esc(s.t)}</h3><p class="sm mu" style="margin:4px 0 0">${esc(s.steps[0])}</p></div>`;
  const cls=s.k==='long'?'long':QUAL.includes(s.k)||s.k==='race'?'q':'';
  let h=`<div class="ses"><span class="tag ${cls}">${esc(LBL[s.k])}</span><h3>${esc(s.t)}</h3><div class="sm mu">${esc(s.when||(s.k==='cross'?'Optional':'6:30 am'))}${s.mi?` · ${s.mi} mi total`:''}</div>`;
  if(s.k==='strength'){
    const m=MODE[s.mode],sug=liftSug(s.tpl),sets=m[0].split(' ')[0];
    h+=`<p class="sm" style="margin:8px 0 0">${esc(m[1])} About 35 minutes, Pottruck or the building gym.</p><table class="lifts">${EX[s.tpl].map(e=>`<tr><td>${esc(e.n)}${e.ld&&sug[e.k]?`<small>Try ${sug[e.k].next} lb (last ${sug[e.k].last})</small>`:''}</td><td>${e.ld?esc(m[0]):`${sets} × ${esc(e.r)}`}</td></tr>`).join('')}</table>`;
  }else if(s.steps)h+=`<ol class="steps">${s.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
  const lg=LOGS.filter(l=>l.date===date&&(s.k==='strength'?l.k==='strength'&&l.tpl===s.tpl:RUNK.includes(l.k)||l.k==='cross'));
  if(lg.length)h+=lg.map(l=>logBox(l,s,P)).join('');
  else h+=`<button class="btn ghost" data-log="${esc(date)}" data-ks="${esc(s.k)}" data-tpl="${esc(s.tpl||'')}">Log this</button>`;
  return h+'</div>';
}
function logBox(l,s,P){
  if(l.k==='strength')return`<div class="logged"><div><div class="nums"><div><b>${esc({easy:'Easy',right:'Right',hard:'Hard'}[l.rating]||'Done')}</b><span>felt</span></div></div>${l.note?`<p>${esc(l.note)}</p>`:''}</div><button class="btn ghost" data-edit="${esc(l.id)}" style="min-height:36px;padding:4px 12px">Edit</button></div>`;
  const pc=+l.mi&&+l.sec?+l.sec/+l.mi:null;let verdict='';
  if((l.k==='easy'||l.k==='long')&&pc)verdict=pc<P.E[0]-5?'Faster than easy. Slow it down next time, that\'s where burnout starts.':'In the easy zone.';
  if(+l.wp&&s&&s.pk&&s.pk!=='E'){const t={M:PL.L.MP,T:P.T,I:P.I,TEN:P.TEN}[s.pk];if(t){const df=+l.wp-t;verdict=Math.abs(df)<=8?'Work pace on target.':df<0?`Work pace ${Math.round(-df)} sec/mi fast.`:`Work pace ${Math.round(df)} sec/mi slow.`}}
  if(!effort(l))verdict+=(verdict?' ':'')+'Add an effort score so the coach can grade it.';
  return`<div class="logged"><div><div class="nums">${+l.mi?`<div><b>${esc(l.mi)}</b><span>miles</span></div>`:''}${+l.sec?`<div><b>${ttime(+l.sec)}</b><span>time</span></div>`:''}${pc?`<div><b>${pace(pc)}</b><span>avg /mi</span></div>`:''}${+l.wp?`<div><b>${pace(+l.wp)}</b><span>work /mi</span></div>`:''}${+l.hr?`<div><b>${esc(l.hr)}</b><span>avg HR</span></div>`:''}${effortTxt(l)?`<div><b>${esc(effortTxt(l))}</b><span>effort${+l.rpe?'':' (from HR)'}</span></div>`:''}</div>${verdict?`<p>${esc(verdict)}</p>`:''}${l.pain?'<p style="color:var(--red)">Pain flagged.</p>':''}${l.note?`<p class="mu">${esc(l.note)}</p>`:''}<button class="btn ghost" data-edit="${esc(l.id)}" style="min-height:36px;padding:4px 12px;margin-top:8px">Edit</button></div>${l.poly?routeSVG(l.poly,'rt'):''}</div>`;
}
function renderWeek(){
  const w=PL.weeks[selW];
  $('wkt').textContent=`Week ${w.i+1} of ${PL.weeks.length}: ${PH(w)}${w.cut?' (cutback)':''}`;
  $('wks').textContent=`${fd(w.mon,{month:'short',day:'numeric'})} to ${fd(w.end,{month:'short',day:'numeric'})}`;
  const G={green:'On track',yellow:'Hold',red:'Pull back',none:'Not logged'};
  $('wkb').innerHTML=`<span><b>${w.planned}</b> mi planned</span><span><b>${w.logged.toFixed(1)}</b> mi logged</span>${w.g?`<span>Grade: <b>${G[w.g.s]}</b></span>`:''}${w.why.length?`<span>${esc(w.why.join('. '))}</span>`:''}`;
  requestAnimationFrame(()=>{$('wkpi').style.width=Math.min(100,w.planned?w.logged/w.planned*100:0)+'%'});
  const DN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  $('days').innerHTML=w.days.map((ss,di)=>{
    const date=addD(w.mon,di),ds=iso(date),runs=ss.filter(isRun);
    const lg=LOGS.some(l=>l.date===ds&&RUNK.includes(l.k));
    const st=lg?'done':runs.length&&date<TODAY&&ds!==TISO?'miss':ds===TISO?'now':'';
    const main=ss.filter(s=>s.k!=='rest'&&s.k!=='cross');
    const title=main.length?main.map(s=>s.t).join(' + '):ss[0].t;
    const t0=runs[0]&&tgt(runs[0],PL.P);
    const sub=runs.length?`${runs.reduce((a,s)=>a+s.mi,0)} mi`+(t0?` · ${t0[0]}/mi`:''):ss.some(s=>s.k==='cross')?'Optional':'';
    const open=openDay===ds,isRace=ss.some(s=>s.k==='race');
    return`<div class="day ${ds===TISO?'today-d':''} ${main.length?'':'restd'} ${isRace?'racd':''}"><button aria-expanded="${open}" data-day="${ds}"><span class="dt">${DN[di]}<b>${date.getDate()}</b></span><span class="ti">${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="ic ${st}" aria-label="${st==='done'?'Logged':st==='miss'?'Not logged':''}">${st==='done'?'✓':st==='miss'?'–':''}</span></button>${open?`<div class="det">${ss.map(s=>sessHTML(s,ds)).join('')}</div>`:''}</div>`;
  }).join('');
}

/* ================= render: races ================= */
function renderRaces(){
  const rs=allRaces().sort((a,b)=>(a.d||'2027-08-15')<(b.d||'2027-08-15')?-1:1);
  $('rlist').innerHTML=rs.map(r=>{
    const d=r.d?pd(r.d):null,past=d&&d<TODAY;
    return`<div class="race"><div class="dd">${d?`<span>${fd(d,{month:'short'}).toUpperCase()}</span><b>${d.getDate()}</b><span>${fd(d,{weekday:'short'})}</span>`:`<span>${esc(r.when||'TBD')}</span>`}</div><div>
    <h3>${esc(r.n)} <span class="sp ${r.st}">${esc(STL[r.st]||r.st)}</span>${r.est?' <span class="sp">est.</span>':''}</h3>
    <p class="mu">${r.mi} mi · ${esc(r.where||'')}${r.mode==='workout'?' · run as training':''}${r.d&&r.id!=='philly'?` · on-track time ${ttime(predict(r.mi*MI,vReq(pd(r.d))))}`:''}</p>
    <p>${esc(r.note)}</p>
    ${r.id==='philly'?`<div class="ra">${r.url?`<a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">Register ↗</a>`:''}</div>`:`<div class="ra">
      ${r.url&&r.st!=='reg'?`<a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">${r.st==='lottery'?'Lottery':'Sign up'} ↗</a>`:r.url?`<a class="btn ghost" href="${esc(r.url)}" target="_blank" rel="noopener">Race site ↗</a>`:''}
      <select data-rst="${r.id}" aria-label="Status for ${esc(r.n)}">${Object.entries(STL).filter(([k])=>k!=='goal').map(([k,v])=>`<option value="${k}" ${r.st===k?'selected':''}>${v}</option>`).join('')}</select>
      ${r.d?`<label class="chk"><input type="checkbox" data-rplan="${r.id}" ${r.plan&&r.st!=='skip'?'checked':''} ${past?'disabled':''}> In plan</label>`:''}
    </div>`}</div></div>`}).join('');
  const reg=rs.filter(r=>r.st==='reg'),pl=planRaces();
  $('rsum').innerHTML=`<b style="font:800 24px Archivo;font-stretch:76%">${reg.length} registered, ${pl.length} in the plan</b><ul><li>Found in your email: Cupid's Chase confirmation (Feb 13) and Hot Chocolate 5K entry (Apr 3), plus the Christmas Run, which doesn't count as a test since you ran it at a friend's pace.</li><li>Broad Street is a lottery, not a signup.</li><li>Dates marked est. aren't announced yet. Prices and dates change, so check the race site before paying.</li></ul>`;
}

/* ================= render: season ================= */
function renderSeason(){
  const ws=PL.weeks,max=Math.max(...ws.map(w=>Math.max(w.planned,w.logged)));
  $('cols').innerHTML=ws.map(w=>`<button class="col ${w.ph} ${w.i===selW?'sel':''} ${w.isCur?'cur':''} ${w.end<TODAY?'done':'fut'} ${w.hasRace?'rc':''}" style="--i:${w.i}" data-w="${w.i}" aria-label="Week ${w.i+1}, ${esc(PH(w))}, ${w.planned} miles planned, ${w.logged.toFixed(1)} logged"><span class="b" style="height:${w.planned/max*100}%"></span>${w.logged?`<span class="l" style="height:${Math.min(w.logged,max)/max*100}%"></span>`:''}</button>`).join('');
  let lastM=-1;$('mo').innerHTML=ws.map(w=>{const m=w.mon.getMonth();const s=m!==lastM?fd(w.mon,{month:'short'}):'';lastM=m;return`<span>${s}</span>`}).join('');
  const groups=[];ws.forEach(w=>{const n=PH(w);const g=groups[groups.length-1];if(g&&g.n===n)g.e=w;else groups.push({n,ph:w.ph,s:w,e:w})});
  const WHY={'Return':'Back from travel. Easy miles and strides, learn the lifts.','Base':'Build to 26 mi. Hills, fartlek, first cruise intervals. Time trial Jan 19, Cupid\'s Chase Feb 13.','Broad Street block':'Intervals and 10-mile-pace tempo, long runs to 12. Shamrock and Hot Chocolate as checks.','Recover':'Two easy weeks after Broad Street.','Summer base':'Mileage to 32, heaviest lifting of the year. Run by effort in the heat.','Marathon block':`18 weeks. Tempo and marathon-pace runs alternate, long runs to 20, peak ${peakMi()} mi. PDR half 9 weeks out.`,'Taper':'Volume drops, pace stays. Lifting stops.'};
  $('road').innerHTML=groups.filter(g=>g.n!=='Race week').map(g=>`<div class="${g.ph}"><i></i><span><b>${esc(g.n)}</b> <span class="sm mu">${fd(g.s.mon,{month:'short',day:'numeric'})} to ${fd(g.e.end,{month:'short',day:'numeric'})}</span><br><span class="sm">${esc(WHY[g.n]||'')}</span></span></div>`).join('');
}

/* ================= data lab ================= */
const estSec=l=>+l.sec||(+l.mi?+l.mi*PL.P.E[0]:0);
const dayLoad=l=>RUNK.includes(l.k)&&effort(l)?estSec(l)/60*effort(l):0;
function acwr(){
  const runs=LOGS.filter(l=>RUNK.includes(l.k)&&effort(l));if(runs.length<3)return null;const first=runs.reduce((m,l)=>l.date<m?l.date:m,'9999');if(dayDiff(pd(first),TODAY)<21)return{cal:true};
  const sum=(a,b)=>runs.filter(l=>{const g=dayDiff(pd(l.date),TODAY);return g>=a&&g<b}).reduce((s,l)=>s+dayLoad(l),0);
  const a=sum(0,7)/7,c=sum(0,28)/28;return c>0?{r:a/c,a,c}:null;
}
const emptyBox=(t,img='ball')=>`<div class="empty"><img src="photos/${img}.jpg" alt="" loading="lazy"><span>${esc(t)}</span></div>`;
function renderLab(){
  const ac=acwr();
  if(!ac)$('load').innerHTML=emptyBox('Shows up after 3 runs with an effort score.');
  else if(ac.cal)$('load').innerHTML=emptyBox('Calibrating: needs 3 weeks of logged runs before the ratio means anything.','trail');
  else{const z=ac.r<.8?['Undertrained','var(--mu)']:ac.r<=1.3?['Sweet spot','var(--bl)']:ac.r<=1.5?['Pushing it','var(--amb)']:['Injury zone','var(--red)'];
    const wks=[];for(let k=11;k>=0;k--){const a=addD(monday(TODAY),-7*k);wks.push({a,v:LOGS.filter(l=>{const d=pd(l.date);return d>=a&&d<=addD(a,6)}).reduce((s,l)=>s+dayLoad(l),0)})}
    const mx=Math.max(1,...wks.map(w=>w.v));
    $('load').innerHTML=`<div class="big" style="color:${z[1]}">${ac.r.toFixed(2)}×</div><div class="sm" style="font-weight:600;color:${z[1]}">${z[0]}</div><div style="display:flex;align-items:flex-end;gap:4px;height:80px;margin-top:12px">${wks.map((w,i)=>`<i title="${fd(w.a,{month:'short',day:'numeric'})}: ${Math.round(w.v)}" style="flex:1;height:${Math.max(2,w.v/mx*100)}%;background:${i===11?'var(--bl)':'var(--b2)'};border-radius:3px;display:block;transform-origin:bottom;animation:grow .8s var(--ease) ${i*40}ms both"></i>`).join('')}</div><div class="sm mu" style="margin-top:4px">Weekly load, last 12 weeks</div>`}
  const r28=LOGS.filter(l=>RUNK.includes(l.k)&&effort(l)&&dayDiff(pd(l.date),TODAY)<28&&dayDiff(pd(l.date),TODAY)>=0);
  if(r28.length<2)$('mix').innerHTML=emptyBox('Needs a couple of runs with effort scores.');
  else{let e=0,m=0,h=0;r28.forEach(l=>{const t=estSec(l)/60,x=effort(l);x<=4?e+=t:x<=6?m+=t:h+=t});const T=e+m+h||1;const pe=e/T*100,pm=m/T*100,ph=h/T*100;
    $('mix').innerHTML=`<div class="big">${Math.round(pe)}%<span class="sm mu" style="font:500 14px Archivo"> easy</span></div><div class="zn"><i style="width:${pe}%;background:var(--b2)"></i><i style="width:${pm}%;background:var(--bl)"></i><i style="width:${ph}%;background:var(--deep)"></i></div><div class="sm mu">Easy ${Math.round(pe)}% · moderate ${Math.round(pm)}% · hard ${Math.round(ph)}%. ${pe<70?'Too much in the middle. Slow the easy days down.':'Good shape.'}</div>`}
  const ef=LOGS.filter(l=>(l.k==='easy'||l.k==='long')&&+l.hr>60&&+l.sec&&+l.mi).sort((a,b)=>a.date<b.date?-1:1).map(l=>({d:l.date,v:(+l.mi*MI/(+l.sec/60))/+l.hr}));
  if(ef.length<3)$('eff').innerHTML=emptyBox('Needs 3 easy runs with heart rate. Garmin import fills this in.','trail');
  else{const W=320,H=120,mn=Math.min(...ef.map(e=>e.v))*.98,mx=Math.max(...ef.map(e=>e.v))*1.02;const px=i=>10+(W-20)*i/(ef.length-1),py=v=>H-10-(H-20)*(v-mn)/(mx-mn||1);
    const ch=((ef[ef.length-1].v-ef[0].v)/ef[0].v*100);
    $('eff').innerHTML=`<div class="big">${ef[ef.length-1].v.toFixed(2)}<span class="sm mu" style="font:500 14px Archivo"> m/beat · ${ch>=0?'+':''}${ch.toFixed(1)}%</span></div><svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:8px"><path d="M${ef.map((e,i)=>px(i)+','+py(e.v)).join('L')}" fill="none" stroke="var(--bl)" stroke-width="2.5" pathLength="1" class="draw"/>${ef.map((e,i)=>`<circle cx="${px(i)}" cy="${py(e.v)}" r="3" fill="var(--bl)"><title>${esc(e.d)}: ${e.v.toFixed(2)}</title></circle>`).join('')}</svg>`}
  const s0=monday(pd(S.start));
  if(TODAY<s0)$('heat').innerHTML=emptyBox('Starts filling on Jan 4.','sleep');
  else{const days=Math.min(dayDiff(s0,TODAY)+1,7*30);const st=addD(TODAY,-(days-1));const mx=Math.max(1,...LOGS.map(l=>+l.mi||0));let cells='';let streak=0,cnt=0;
    for(let k=0;k<days;k++){const d=addD(st,k),ds=iso(d);const mi=LOGS.filter(l=>l.date===ds&&RUNK.includes(l.k)).reduce((a,l)=>a+(+l.mi||0),0);if(mi)cnt++;cells+=`<i title="${ds}: ${mi||0} mi" style="${mi?`background:color-mix(in srgb,var(--bl) ${30+70*mi/mx}%,var(--ln))`:''}"></i>`}
    for(let k=0;;k++){const ds=iso(addD(TODAY,-k));const ss=PL.weeks.flatMap(w=>w.days.map((x,i)=>[iso(addD(w.mon,i)),x])).find(z=>z[0]===ds);if(!ss)break;const need=ss[1].some(isRun);if(!need)continue;if(LOGS.some(l=>l.date===ds&&RUNK.includes(l.k)))streak++;else if(k>0)break;if(k>200)break}
    $('heat').innerHTML=`<div class="big">${cnt}<span class="sm mu" style="font:500 14px Archivo"> run days · ${streak} planned runs in a row</span></div><div class="heat">${cells}</div>`}
  const pr=LOGS.filter(l=>l.poly||l.shape);
  if(!pr.length)$('routes').innerHTML=emptyBox('Synced Garmin runs and GPX imports get drawn here. Tap one to replay it.','creek');
  else $('routes').innerHTML=`<div class="routes">${pr.slice(-60).reverse().map(l=>thumbBtn(l)).join('')}</div>`;
}
function decodePoly(str){let i=0,lat=0,lng=0;const out=[];while(i<str.length){let b,sh=0,r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32&&i<str.length);lat+=r&1?~(r>>1):r>>1;sh=0;r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5}while(b>=32&&i<str.length);lng+=r&1?~(r>>1):r>>1;out.push([lat/1e5,lng/1e5])}return out}
function routeSVG(poly,cls){try{const p=decodePoly(String(poly));if(p.length<2)return'';const k=Math.cos(p[0][0]*Math.PI/180);const xs=p.map(q=>q[1]*k),ys=p.map(q=>-q[0]);const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0||1e-6,h=Math.max(...ys)-y0||1e-6,s=88/Math.max(w,h);const ox=(100-w*s)/2,oy=(100-h*s)/2;
  return`<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="M${p.map((q,i)=>((xs[i]-x0)*s+ox).toFixed(1)+','+((ys[i]-y0)*s+oy).toFixed(1)).join('L')}" pathLength="1" class="draw"/></svg>`}catch(e){return''}}

/* ================= history ================= */
let armed=null;
function renderHist(){
  const ls=[...LOGS].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0)).slice(0,40);
  $('hist').innerHTML=ls.length?ls.map(l=>`<div class="h">${thumbBtn(l)}<span><b>${fd(pd(l.date),{month:'short',day:'numeric'})}</b> · ${esc(LBL[l.k]||l.k)}${l.k==='strength'?` ${esc(l.tpl||'')}`:''}${l.src?' · '+esc({strava:'Strava',garmin:'Garmin',gpx:'GPX',sync:'Synced'}[l.src]||l.src):''}${placeOf(l)?' · '+esc(placeOf(l).n):''}${l.truffle?' · with Truffle':''}<br><span class="sm mu">${l.k==='strength'?esc({easy:'Felt easy',right:'Felt right',hard:'Felt hard'}[l.rating]||''):`${+l.mi?esc(l.mi)+' mi':''}${+l.sec?' in '+ttime(+l.sec):''}${effortTxt(l)?' · effort '+esc(effortTxt(l)):' · needs effort'}${heatAdj(l)>.004?` · ${esc(l.wx.t)}°F`:''}${l.pain?' · pain':''}`}</span>${TID[l.id]?`<div class="tl">${esc(TID[l.id])}</div>`:''}</span><span style="display:flex;gap:6px"><button data-edit="${esc(l.id)}">Edit</button><button data-del="${esc(l.id)}" class="${armed===l.id?'arm':''}">${armed===l.id?'Tap again':'Delete'}</button></span></div>`).join(''):emptyBox('Nothing logged yet. Truffle is waiting by the door.');
}

/* ================= v3: render today ================= */
const TCAP={armsup:'Post-run victory pose',ball:'Fetch intervals',bed:'Taper week energy','bandana-read':'Reviewing the training plan',bandana:'Broncos country',coat:'Winter base, dressed for it',coffee:'Pre-run coffee stop',creek:'Ice bath advocate',fence:'Scouting the route',flop:'Refusing the last mile',gameface:'Race-day face',jersey:'Number 1 fan',latte:'Post-run latte',ledge:'Hill repeats',loveday:'Love Run scouting',lovenight:'Night shift',medal:'Medal inspector',nap:'Jet lag protocol',nose:'Up close, checking your splits',park:'Park loop regular',podium:'Podium finish',robot:'Pacer bot',selfie:'Training partners',sit:'Waiting for the start',sleep:'Recovery specialist',trail:'Trail scout',treat:'Paid in treats',tree:'Tree check at mile 2'};
const imgFor=s=>!s?'sleep':s.k==='race'?'medal':s.k==='long'?'trail':QUAL.includes(s.k)?'gameface':s.k==='easy'?'coat':'sleep';
function renderToday(){
  const P=PL.P,start=pd(S.start),rd=pd(S.race),dd=d=>dayDiff(TODAY,d);
  const items=[];
  const tp=tripAt(TISO);
  if(dd(start)>0)items.push([dd(start),'days to day one']);
  const nx=planRaces().filter(r=>r.id!=='philly'&&dd(pd(r.d))>=0).sort((a,b)=>a.d<b.d?-1:1)[0];
  if(nx)items.push([dd(pd(nx.d)),'days to '+nx.n.replace('Saucony ','')]);
  if(dd(rd)>=0)items.push([dd(rd),'days to Philly']);
  const tot=LOGS.filter(l=>RUNK.includes(l.k)&&l.date>='2026-12-15').reduce((a,l)=>a+(+l.mi||0),0);
  if(tot>0)items.push([Math.round(tot),'miles this season']);
  $('cnt').innerHTML=items.map((x,k)=>`<div class="${k?'':'hot'}"><b data-count="${x[0]}">${x[0]}</b><span>${esc(x[1])}</span></div>`).join('');
  $('kick').textContent=tp&&tp.tz?`${tp.c} · ${tp.tz} hrs ahead of Philly`:tp&&tp.fly?'In transit':'Raahul + Truffle · Philadelphia';
  $('hsub').textContent=`${S.raceName}, ${fd(rd,{month:'short',day:'numeric'})}. Goal: ${goal().l}. Right now you're on pace for ${ttime(P.mar)}.`;
  const el=$('today');
  if(TODAY<start){
    const t=tp||TRIP[0];
    el.innerHTML=`<div><div class="lb">Chapter 0 · ${esc(t.c)}${t.tz?` · Philly is ${t.tz} hours behind`:''}</div><div class="tt">${t.fly?'Travel day':'Optional: 20 to 30 min easy'}</div>
    <p style="margin:0;max-width:56ch">${esc(t.run)}</p>
    <div class="pace" style="margin-top:12px"><div><b>${pace(P.E[1])}</b><span>or slower /mi</span></div><div><b>0</b><span>runs required</span></div></div>
    <div class="acts">${t.fly?'':`<button class="btn" data-log="${TISO}" data-place="${esc(t.spot||'')}">Log a run</button>`}<button class="btn ghost" data-tab="plan" data-anchor="passport">The trip</button></div></div><img src="photos/${t.img}.jpg" alt="Truffle">`;
    return;
  }
  if(TODAY>rd){el.innerHTML=`<div><div class="lb">Season done</div><div class="tt">Go play your Wrapped.</div><div class="acts"><button class="btn" data-tab="wrapped">Wrapped</button></div></div><img src="photos/podium.jpg" alt="">`;return}
  const w=PL.weeks.find(x=>x.isCur);let di=(TODAY.getDay()+6)%7,lbl='Today';
  let ss=w?w.days[di]:[];const loggedToday=LOGS.some(l=>l.date===TISO&&RUNK.includes(l.k));
  let main=ss.find(isRun);
  if(!main||loggedToday){lbl=loggedToday?'Done today. Next up':'Next run';
    for(let k=1;k<10;k++){const d=addD(TODAY,k),ww=PL.weeks.find(x=>x.mon<=d&&d<=x.end);if(!ww)break;const m=ww.days[(d.getDay()+6)%7].find(isRun);if(m){main=m;ss=ww.days[(d.getDay()+6)%7];lbl+=', '+fd(d,{weekday:'long'});break}}
  }else lbl+=', '+fd(TODAY,{weekday:'long',month:'short',day:'numeric'});
  if(!main){el.innerHTML='<div class="tt">Rest</div>';return}
  const t=tgt(main,P),lift=ss.find(s=>s.k==='strength'),im=PL.painRecent?'flop':loggedToday?'armsup':imgFor(main);
  el.innerHTML=`<div><div class="lb">${esc(lbl)}</div><div class="tt">${esc(main.t)}</div>
  <div class="pace">${t?`<div><b>${esc(t[0])}</b><span>${esc(t[1])}</span></div>`:''}<div><b>${main.mi}</b><span>miles total</span></div><div><b>${esc(main.when||'6:30 am')}</b><span>start</span></div></div>
  ${lift?`<div class="also">Plus ${esc(lift.t)}, after work.</div>`:''}
  <div class="acts"><button class="btn" data-log="today">Log it</button><button class="btn ghost" data-go="cur">Full session</button></div></div><img src="photos/${im}.jpg" alt="Truffle">`;
}
function renderDeck(){
  const out=[];
  for(let k=0;k<21&&out.length<3;k++){const d=addD(TODAY,k),ds=iso(d);
    if(d<pd(S.start)){const t=tripAt(ds);if(t&&!t.fly&&k>0&&!out.some(o=>o.c===t.c))out.push({d,t:`${t.c}: optional easy`,s:t.tz?`${t.tz} hrs ahead`:'Before you fly',c:t.c});continue}
    const w=PL.weeks.find(x=>x.mon<=d&&d<=x.end);if(!w)break;const m=w.days[(d.getDay()+6)%7].find(isRun);
    if(m&&!(k===0&&LOGS.some(l=>l.date===ds&&RUNK.includes(l.k)))){const t=tgt(m,PL.P);out.push({d,t:m.t,s:t?`${t[0]} /mi`:''})}}
  $('deck').innerHTML=out.length?out.map(o=>`<div><span>${fd(o.d,{weekday:'short',month:'short',day:'numeric'})}</span><b>${esc(o.t)}</b><span>${esc(o.s)}</span></div>`).join(''):'<div><b>Nothing scheduled</b></div>';
}
function renderFeed(){
  $('feed').innerHTML=feedItems().map(f=>`<div><i>${esc(String(f.ic).slice(0,2))}</i><span><b>${esc(f.t)}</b>${f.b?`<small>${esc(f.b)}</small>`:''}${f.url?`<small><a href="${esc(f.url)}" target="_blank" rel="noopener">Sign up ↗</a></small>`:''}</span></div>`).join('')||'<div><i>☕</i><span>All quiet.</span></div>';
}
function renderLatest(){
  const l=[...LOGS].filter(x=>RUNK.includes(x.k)&&+x.mi).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0))[0];
  if(!l){$('latest').innerHTML=`<h3>On this run</h3>${emptyBox('Every run you log gets its own line here: a milestone, a fun equivalence, a first at a new spot. Your first one is waiting.','robot')}`;return}
  const p=placeOf(l),pa=+l.sec?+l.sec/+l.mi:null;
  $('latest').innerHTML=`<div class="runcard">${l.poly||l.shape?thumbBtn(l):`<img src="photos/${l.truffle?'trail':'latte'}.jpg" alt="" style="width:110px;height:110px;border-radius:16px;object-fit:cover">`}<div><div class="sm mu">Latest run · ${fd(pd(l.date),{weekday:'short',month:'short',day:'numeric'})}${p?` · ${esc(p.n)}`:''}${l.truffle?' · with Truffle':''}</div><h3 style="margin:4px 0 8px">${esc(l.mi)} mi ${esc((LBL[l.k]||'').toLowerCase())}</h3><div class="nums">${+l.sec?`<div><b>${ttime(+l.sec)}</b><span>time</span></div>`:''}${pa?`<div><b>${pace(pa)}</b><span>avg /mi</span></div>`:''}${+l.hr?`<div><b>${esc(l.hr)}</b><span>avg HR</span></div>`:''}${effortTxt(l)?`<div><b>${esc(effortTxt(l))}</b><span>effort${+l.rpe?'':' (from HR)'}</span></div>`:''}</div></div></div>${heatLine(l)}${TID[l.id]?`<div class="tid"><b>On this run:</b> ${esc(TID[l.id])}</div>`:''}`;
}
let stripDone=false;
function renderStrip(){if(stripDone)return;stripDone=true;$('strip').innerHTML=Object.entries(TCAP).map(([k,v])=>`<figure><img src="photos/${k}.jpg" alt="Truffle: ${esc(v)}" loading="lazy"><figcaption>${esc(v)}</figcaption></figure>`).join('')}
function renderPassport(){
  const logs=LOGS.filter(l=>RUNK.includes(l.k)&&l.date>='2026-12-15'&&l.date<S.start);
  const mi=logs.reduce((a,l)=>a+(+l.mi||0),0);
  const h=`<h2 class="rv">Chapter 0: Passport miles</h2><p class="lede rv">Dec 15 to Jan 3, pulled from your flight and hotel emails. Every run here is optional and nothing gets graded. ${logs.length?`So far: ${mi.toFixed(1)} mi in ${logs.length} run${logs.length>1?'s':''}.`:'Log any you do and they show up in Wrapped.'}</p>
  <div class="card rv pp">${TRIP.map(t=>{const now=TISO>=t.s&&TISO<=t.e;const lg=logs.filter(l=>l.date>=t.s&&l.date<=t.e);return`<div class="${now?'now':''}"><b>${fd(pd(t.s),{month:'short',day:'numeric'})}${t.e!==t.s?'<br>to '+fd(pd(t.e),{month:'short',day:'numeric'}):''}</b><span><span class="city">${esc(t.c)}</span>${t.tz?` <span class="sp">+${t.tz} hrs</span>`:''}<small>${esc(t.run)}</small>${lg.length?`<small style="color:var(--ori);font-weight:700">${lg.reduce((a,l)=>a+(+l.mi||0),0).toFixed(1)} mi logged here</small>`:''}</span>${t.fly?'<span></span>':`<button class="btn ghost sm" data-log="${TISO>=t.s&&TISO<=t.e?TISO:t.s}" data-place="${esc(t.spot||'')}">Log</button>`}</div>`}).join('')}</div>`;
  $('passport').innerHTML=TODAY<addD(pd(S.start),14)?h:'';
}

/* ================= v3: lab extras ================= */
function renderTotals(){
  const runs=LOGS.filter(l=>RUNK.includes(l.k)&&+l.mi&&l.date>='2026-12-15');
  const mi=runs.reduce((a,l)=>a+ +l.mi,0),hrs=runs.reduce((a,l)=>a+estSec(l),0)/3600,el=runs.reduce((a,l)=>a+(+l.elev||0),0);
  $('tot').innerHTML=`<div class="acc"><b data-count="${mi.toFixed(1)}" data-dec="1">${mi.toFixed(1)}</b><span>miles</span></div><div><b data-count="${runs.length}">${runs.length}</b><span>runs</span></div><div><b data-count="${hrs.toFixed(1)}" data-dec="1">${hrs.toFixed(1)}</b><span>hours${runs.some(l=>!+l.sec)?' (some estimated)':''}</span></div>`;
  const rec=[];
  const lg=runs.reduce((m,l)=>+l.mi>(m?+m.mi:0)?l:m,null);if(lg)rec.push(['Longest run',`${lg.mi} mi`,lg.date]);
  const ft=runs.filter(l=>+l.sec&&+l.mi>=3).reduce((m,l)=>!m||+l.sec/+l.mi<+m.sec/+m.mi?l:m,null);if(ft)rec.push(['Fastest pace, 3+ mi',`${pace(+ft.sec/+ft.mi)}/mi`,ft.date]);
  const rc=runs.filter(l=>(l.k==='race'||l.k==='tt')&&+l.sec&&Math.abs(+l.mi-3.1)<.15).sort((a,b)=>+a.sec-+b.sec)[0];if(rc)rec.push(['Best 5K',ttime(+rc.sec),rc.date]);
  if(el)rec.push(['Total climbing',`${Math.round(el).toLocaleString()} ft`,'']);
  $('rec').innerHTML=rec.length?rec.map(r=>`<div><span>${esc(r[0])}${r[2]?`<br><span class="sm mu">${fd(pd(r[2]),{month:'short',day:'numeric'})}</span>`:''}</span><b>${esc(r[1])}</b></div>`).join(''):emptyBox('Records show up once runs come in.','medal');
}
function placeStats(runs){
  const m={};runs.forEach(l=>{const p=placeOf(l);if(!p)return;const x=m[p.id]||(m[p.id]={p,n:0,mi:0});x.n++;x.mi+=+l.mi||0});
  return Object.values(m).sort((a,b)=>b.n-a.n||b.mi-a.mi);
}
function renderPlaces(){
  const ps=placeStats(LOGS.filter(l=>RUNK.includes(l.k)));
  if(!ps.length){$('places').innerHTML=emptyBox('Import GPX or tag a spot when you log. Kelly Drive vs Penn Park: we will find out.','park');return}
  const mx=ps[0].n;
  $('places').innerHTML=ps.slice(0,8).map((x,i)=>`<div><span class="rk">${i+1}</span><span><b>${esc(x.p.n)}</b> <span class="sm mu">${esc(x.p.city)}</span><div class="bar" style="width:${x.n/mx*100}%;animation-delay:${i*80}ms"></div></span><span class="sm"><b>${x.n}</b> run${x.n>1?'s':''} · ${x.mi.toFixed(1)} mi</span></div>`).join('');
}

/* ================= v3: wrapped ================= */
function chapters(){
  const ws=PL.weeks,grp=f=>{const g=ws.filter(f);return g.length?{s:g[0].mon,e:g[g.length-1].end}:{}};
  return[
    {id:'c0',no:'Chapter 0',n:'Passport miles',s:pd('2026-12-15'),e:addD(pd(S.start),-1),img:'nap',sub:'Philly to Kuala Lumpur to Vietnam and back.'},
    {id:'c1',no:'Chapter 1',n:'Base',...grp(w=>w.ph==='return'||w.ph==='base'),img:'coat',sub:"Winter miles, the first time trial, Cupid's Chase."},
    {id:'c2',no:'Chapter 2',n:'Broad Street',...grp(w=>w.ph==='bs'),img:'medal',sub:'Shamrock, Hot Chocolate, 10 miles down Broad.'},
    {id:'c3',no:'Chapter 3',n:'Summer',...grp(w=>w.ph==='recover'||w.ph==='bridge'),img:'creek',sub:'Heat, humidity, heaviest lifting of the year.'},
    {id:'c4',no:'Chapter 4',n:'The block',...grp(w=>w.ph==='marathon'),img:'armsup',sub:`18 weeks to ${S.raceName}.`},
    {id:'all',no:'The season',n:'Road to 26.2',s:pd('2026-12-15'),e:pd(S.race),img:'podium',sub:'Everything, start line to finish line.'}
  ].filter(c=>c.s);
}
let DEMO=false;
function rng(seed){let s=hsh(seed)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function demoLogs(c){
  const R=rng('demo'+c.id),out=[],ph=PLACES.filter(p=>p.city==='Philly'&&p.lat);
  if(c.id==='c0'){TRIP.filter(t=>t.spot).forEach((t,i)=>{for(let k=0;k<(t.id==='kl'?3:1);k++){const mi=+(2+R()*2.5).toFixed(1);out.push({id:'d0'+i+k,date:iso(addD(pd(t.s),k*2)),k:'easy',mi,sec:Math.round(mi*(600+R()*60)),rpe:4,place:t.spot,truffle:false,demo:true})}});return out}
  const end=c.e<TODAY&&!DEMO?c.e:c.e;
  for(const w of PL.weeks){if(w.end<c.s||w.mon>end)continue;w.days.forEach((ss,di)=>{const d=addD(w.mon,di);if(d<c.s||d>end)return;ss.filter(isRun).forEach((s,j)=>{if(R()<.08)return;const mi=+(s.mi*(.92+R()*.12)).toFixed(1);const V=vReq(d)+(R()-.4)*.6,P=paces(V);
    let sec=s.k==='race'?Math.round(predict(s.mi>20?42195:(RACES.find(r=>r.id===s.raceId)||{mi:3.1}).mi*MI,V)):Math.round(mi*(s.k==='easy'||s.k==='long'?P.E[0]+10+R()*40:P.M));
    const mi2=s.k==='race'?((RACES.find(r=>r.id===s.raceId)||{mi:mi}).mi):mi;
    out.push({id:'d'+iso(d)+j,date:iso(d),k:s.k,mi:mi2,sec,rpe:s.k==='easy'?3+Math.round(R()):s.k==='long'?4+Math.round(R()):s.k==='race'?9:6+Math.round(R()*2),hr:s.k==='easy'?138+Math.round(R()*12):null,place:ph[Math.floor(R()*ph.length)].id,truffle:s.k==='easy'&&R()<.18,elev:Math.round(mi2*(20+R()*40)),demo:true})})})}
  return out;
}
const fmtR=(s,e)=>`${fd(s,{month:'short',day:'numeric'})} to ${fd(e,{month:'short',day:'numeric'})}`;
function chapterRuns(c){return(DEMO?demoLogs(c):LOGS).filter(l=>RUNK.includes(l.k)&&+l.mi&&l.date>=iso(c.s)&&l.date<=iso(c.e))}
function slides(c){
  const runs=chapterRuns(c),S1=[];if(!runs.length)return null;
  const mi=runs.reduce((a,l)=>a+ +l.mi,0),secs=runs.reduce((a,l)=>a+(+l.sec||+l.mi*PL.P.E[0]),0),hrs=secs/3600;
  S1.push({cls:'nv',img:c.img,lbl:c.no,h:c.n,p:`${fmtR(c.s,c.e)}. ${runs.length} runs. Let's look back.`});
  const eq=[...EQ].reverse().find(e=>e[0]<=mi);
  S1.push({cls:'or',lbl:'You ran',big:mi.toFixed(mi<100?1:0),unit:'miles',p:eq?(mi-eq[0]<5?`That's ${eq[1]}, almost to the mile.`:`That's farther than ${eq[1]}, with ${Math.round(mi-eq[0])} mi to spare.`):`That's ${Math.round(mi*17.6).toLocaleString()} football fields, goal line to goal line.`,beans:false});
  S1.push({cls:'nv',lbl:'Time on your feet',big:hrs.toFixed(1),unit:'hours',p:`About ${(hrs/3).toFixed(1)} Broncos games, if a broadcast runs 3 hours. ${(mi/26.2).toFixed(1)} marathons, end to end.`});
  const ps=placeStats(runs);
  if(ps.length)S1.push({cls:'cr',lbl:'Your top spots',h:ps[0].p.n,p:`${ps[0].n} runs there. Ranked by visits:`,list:ps.slice(0,5).map(x=>[x.p.n,`${x.n} · ${x.mi.toFixed(0)} mi`])});
  const best=[];const lg=runs.reduce((m,l)=>+l.mi>+m.mi?l:m);best.push(['Longest',`${lg.mi} mi`]);
  const ft=runs.filter(l=>+l.sec&&+l.mi>=3).sort((a,b)=>a.sec/a.mi-b.sec/b.mi)[0];if(ft)best.push(['Fastest pace',`${pace(ft.sec/ft.mi)}/mi`]);
  runs.filter(l=>l.k==='race'&&+l.sec).forEach(l=>{const r=RACES.find(x=>x.d===l.date||x.id==='philly'&&l.date===S.race);best.push([r?r.n.replace('Philly ','').replace('Saucony ',''):'Race',ttime(+l.sec)])});
  S1.push({cls:'nv',lbl:'Best efforts',h:'Your highlights',list:best.slice(0,5)});
  const rr=runs.filter(l=>effort(l));
  if(rr.length>=3){let e=0,T=0;rr.forEach(l=>{const t=+l.sec||+l.mi*600;T+=t;if(effort(l)<=4||l.k==='long'&&effort(l)<=5)e+=t});const pe=Math.round(e/T*100);
    const per=pe>=78?['The Disciplined Diesel','Easy days stayed easy. That is how marathons get built.']:pe>=65?['Mostly Patient','Easy most days, with a habit of pressing. Keep an eye on it.']:['The Tempo Junkie','Too many runs in the middle. The old burnout pattern. Slow the easy days down.'];
    S1.push({cls:'or',lbl:'Your running personality',h:per[0],p:`${pe}% of your time was easy. ${per[1]}`})}
  S1.push({cls:'es',lbl:'Coffee math',big:Math.round(mi*100/190),unit:'lattes',p:`Earned at roughly 100 calories a mile and 190 a latte. A ballpark, not a diet number.`,beans:true,img2:'latte'});
  const tr=runs.filter(l=>l.truffle);
  if(tr.length)S1.push({cls:'nv',img:'jersey',lbl:'Training partner',big:tr.length,unit:`run${tr.length>1?'s':''} with Truffle`,p:`${tr.reduce((a,l)=>a+ +l.mi,0).toFixed(1)} mi together. Zero complaints filed, several squirrels pursued.`});
  const save=LOGS;if(DEMO)LOGS=runs.concat(save);const F=fitness();LOGS=save;
  const at=d=>{let v=F.hist[0].V;for(const h of F.hist)if(h.date<=iso(d))v=h.V;return v};
  const v0=at(addD(c.s,-1)),v1=at(c.e<TODAY||DEMO?c.e:TODAY);
  if(Math.abs(v1-v0)>.05)S1.push({cls:'or',lbl:'Fitness',h:`${ttime(predict(42195,v0))} → ${ttime(predict(42195,v1))}`,p:`Predicted marathon, start of chapter to end. VDOT ${v0.toFixed(1)} to ${v1.toFixed(1)}, 5K ${ttime(predict(5000,v0))} to ${ttime(predict(5000,v1))}.`});
  const nx=chapters().find(x=>x.s>c.e&&x.id!=='all');
  S1.push({cls:'nv',img:'podium',lbl:'That was',h:c.n,p:nx?`Next up: ${nx.no.toLowerCase()}, ${nx.n}. ${nx.sub}`:'Finish line. Go get the medal photo with Truffle.',end:true});
  return S1;
}
function renderChapters(){
  $('chs').innerHTML=chapters().map(c=>{const runs=chapterRuns(c),started=TODAY>=c.s||DEMO,done=TODAY>c.e;
    const state=DEMO?'Demo':!started?`Opens ${fd(c.s,{month:'short',day:'numeric'})}`:runs.length?(done?'Complete':'In progress'):'No runs yet';
    return`<div class="ch"><img src="photos/${c.img}.jpg" alt="" loading="lazy"><span class="lock">${esc(state)}</span><div class="in"><div class="no">${esc(c.no)}</div><h3>${esc(c.n)}</h3><p>${esc(fmtR(c.s,c.e))}. ${esc(c.sub)}</p><div class="row">${runs.length?`<button class="btn sm" data-play="${c.id}">Play</button><button class="btn ghost sm" data-xch="${c.id}">Data</button>`:''}</div></div></div>`}).join('');
}
let WP={c:null,s:[],i:0,t0:0,raf:0,paused:false,el:0};
const DUR=6500;
function slideHTML(x){
  const beans=x.beans?`<div class="beans">${Array.from({length:14},(_,i)=>`<span style="left:${(i*37)%100}%;animation-duration:${5+(i%5)}s;animation-delay:-${i*.7}s"></span>`).join('')}</div>`:'';
  return`<div class="slide ${x.cls}">${x.img?`<div class="ph"><img src="photos/${x.img}.jpg" alt=""></div>`:''}${beans}${DEMO?'<span class="pill" style="align-self:flex-start;background:rgba(255,255,255,.2);color:#fff">Demo data</span>':''}<div class="lbl">${esc(x.lbl)}</div>${x.big!=null?`<div class="huge" data-count="${String(x.big).replace(/,/g,'')}" data-dec="${String(x.big).includes('.')?1:0}">${esc(x.big)}</div><div class="h" style="font-size:30px">${esc(x.unit||'')}</div>`:''}${x.h?`<div class="h">${esc(x.h)}</div>`:''}${x.p?`<p>${esc(x.p)}</p>`:''}${x.list?`<ol>${x.list.map((r,i)=>`<li><b>${i+1}</b><span>${esc(r[0])}</span><span>${esc(r[1])}</span></li>`).join('')}</ol>`:''}${x.end?`<div style="display:flex;gap:10px;margin-top:8px;position:relative;z-index:7"><button class="btn sm" data-xch="${WP.c.id}">Export this chapter</button><button class="btn ghost sm" data-replay="1" style="color:#fff;border-color:rgba(255,255,255,.4)">Replay</button></div>`:''}</div>`;
}
function wShow(i){
  WP.i=Math.max(0,Math.min(WP.s.length-1,i));
  $('wslide').innerHTML=slideHTML(WP.s[WP.i]);countUp($('wslide'));
  [...$('wbars').children].forEach((b,k)=>b.firstChild.style.width=k<WP.i?'100%':'0%');
  WP.el=0;WP.t0=performance.now();
}
function wTick(t){
  if($('wp').hidden)return;
  if(!WP.paused){WP.el+=t-WP.t0}WP.t0=t;
  const p=Math.min(1,WP.el/DUR),bar=$('wbars').children[WP.i];if(bar)bar.firstChild.style.width=p*100+'%';
  if(p>=1&&WP.i<WP.s.length-1)wShow(WP.i+1);
  WP.raf=requestAnimationFrame(wTick);
}
function wOpen(id){
  const c=chapters().find(x=>x.id===id);if(!c)return;const s=slides(c);if(!s){toast('No runs in this chapter yet.','ball');return}
  WP={c,s,i:0,t0:performance.now(),raf:0,paused:false,el:0};
  $('wbars').innerHTML=s.map(()=>'<i><b></b></i>').join('');$('wp').hidden=false;document.body.style.overflow='hidden';wShow(0);cancelAnimationFrame(WP.raf);WP.raf=requestAnimationFrame(wTick);
}
function wClose(){$('wp').hidden=true;document.body.style.overflow='';cancelAnimationFrame(WP.raf)}
/* PNG of a slide */
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
function wrapText(ctx,t,x,y,mw,lh){const w=String(t).split(' ');let line='',yy=y;for(const word of w){const tt=line?line+' '+word:word;if(ctx.measureText(tt).width>mw&&line){ctx.fillText(line,x,yy);line=word;yy+=lh}else line=tt}if(line)ctx.fillText(line,x,yy);return yy+lh}
async function slidePNG(x){
  try{await Promise.all(['900 100px Archivo','800 40px Archivo','400 40px Archivo'].map(f=>document.fonts.load(f)))}catch(e){}
  const W=1080,H=1920,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const BG={or:['#FF7A45','#FB4F14','#B8330A'],nv:['#1C3A70','#0E2148','#08142A'],cr:['#F5EEE4','#EFE3D3','#E9D8C3'],es:['#5A3B29','#3A271C','#2B1D14']}[x.cls]||['#08142A','#08142A','#08142A'];
  const gr=g.createLinearGradient(0,0,W,H);BG.forEach((c,i)=>gr.addColorStop(i/2,c));g.fillStyle=gr;g.fillRect(0,0,W,H);
  if(x.img){const im=await loadImg(`photos/${x.img}.jpg`);if(im){const s=Math.max(W/im.width,H/im.height);g.globalAlpha=.5;g.drawImage(im,(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s);g.globalAlpha=1;const f=g.createLinearGradient(0,0,0,H);f.addColorStop(0,'rgba(8,20,42,.2)');f.addColorStop(.75,'rgba(8,20,42,.92)');g.fillStyle=f;g.fillRect(0,0,W,H)}}
  const ink=x.cls==='cr'?'#14213D':'#F7F0E6',acc=x.cls==='cr'?'#C2410C':'#FFB08C',F='Archivo, "Helvetica Neue", Arial, sans-serif';
  let y=560;g.textBaseline='alphabetic';
  g.fillStyle=acc;g.font=`800 46px ${F}`;g.fillText(x.lbl,90,y);y+=40;
  g.fillStyle=ink;
  try{g.fontStretch='condensed'}catch(e){}
  if(x.big!=null){g.font=`900 300px ${F}`;y+=260;g.fillText(String(x.big),80,y);y+=110;g.font=`800 78px ${F}`;g.fillText(x.unit||'',90,y);y+=60}
  if(x.h){g.font=`900 104px ${F}`;y+=110;y=wrapText(g,x.h,90,y,900,104)}
  try{g.fontStretch='normal'}catch(e){}
  if(x.p){g.font=`400 46px ${F}`;g.fillStyle=x.cls==='cr'?'#3A271C':'#EDE1D2';y+=20;y=wrapText(g,x.p,90,y,880,64)}
  if(x.list){y+=20;x.list.forEach((r,i)=>{g.fillStyle=acc;g.font=`900 60px ${F}`;g.fillText(String(i+1),90,y);g.fillStyle=ink;g.font=`500 46px ${F}`;g.fillText(r[0].slice(0,26),170,y);g.textAlign='right';g.fillText(r[1],990,y);g.textAlign='left';y+=84})}
  g.fillStyle=acc;g.font=`800 36px ${F}`;g.fillText('ROAD TO 26.2  ·  RAAHUL + TRUFFLE',90,H-110);
  if(DEMO){g.fillStyle=ink;g.font=`500 32px ${F}`;g.fillText('Demo data',90,H-60)}
  return new Promise(r=>cv.toBlob(b=>r(b),'image/png'));
}

/* ================= v3: routing ================= */
const TABS=['today','plan','races','lab','wrapped','log'];let curTab=null;
function go(t,anchor){
  if(!TABS.includes(t))t='today';const i=TABS.indexOf(t),j=curTab?TABS.indexOf(curTab):i;
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('on','fr','fl'));
  $('v-'+t).classList.add('on',...(curTab&&curTab!==t?[i>j?'fr':'fl']:[]));curTab=t;
  document.querySelectorAll('nav.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===t?'page':'false'));
  $('pip').style.transform=`translateX(${i*100}%)`;
  if(location.hash!=='#'+t)try{history.replaceState(null,'','#'+t)}catch(e){location.hash=t}
  if(anchor&&$(anchor))setTimeout(()=>$(anchor).scrollIntoView({behavior:RM?'auto':'smooth',block:'start'}),60);else window.scrollTo(0,0);
  if(t==='plan')drawTraj();fx();vid();
}
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h!==curTab)go(h)});

/* ================= v3: render all ================= */
function mergeLogs(){const ids=new Set(OWN.map(l=>l.id));LOGS=OWN.concat(SYNC.filter(s=>!ids.has(s.id)&&!OWN.some(l=>l.date===s.date&&RUNK.includes(l.k)&&Math.abs((+l.mi||0)-(+s.mi||0))<.35)))}
function render(){
  mergeLogs();PL=build();TID=computeTid();
  if(selW==null||selW>=PL.weeks.length){const c=PL.weeks.find(w=>w.isCur);selW=c?c.i:TODAY<pd(S.start)?0:PL.weeks.length-1}
  renderToday();renderDeck();renderFeed();renderLatest();renderStrip();renderPassport();
  renderGoal();renderStress();renderCoach();renderWeek();renderRaces();renderSeason();
  renderLab();renderTotals();renderPlaces();renderChapters();renderHist();renderOdds();renderFade();renderWx();renderSim();fx();
}


/* ================= v4: heat, effort, replays ================= */
function heatLine(l){
  if(!l.wx)return'';const h=heatAdj(l),pa=+l.sec&&+l.mi?+l.sec/+l.mi:null;
  return`<div class="sm mu" style="margin-top:10px">Weather at the start: ${esc(l.wx.t)}°F, dew point ${esc(l.wx.dp)}°F.${h>.004&&pa?` Heat cost about ${(h*100).toFixed(1)}%, so ${pace(pa)}/mi was worth about <b style="color:var(--ori)">${pace(pa/(1+h))}/mi</b> in cool air.`:' No heat penalty.'}</div>`;
}
function shapePts(l){
  if(Array.isArray(l.shape)&&l.shape.length>=2)return l.shape.map(p=>({x:+p[0],y:+p[1],p:p[2]==null?null:+p[2]}));
  if(l.poly){const q=decodePoly(String(l.poly));if(q.length<2)return null;const k=111320*Math.cos(q[0][0]*Math.PI/180);return q.map(z=>({x:(z[1]-q[0][1])*k,y:(z[0]-q[0][0])*110540,p:null}))}
  return null;
}
function fitPts(pts,W,H,pad){const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const s=Math.min((W-2*pad)/(x1-x0||1),(H-2*pad)/(y1-y0||1));const ox=(W-(x1-x0)*s)/2,oy=(H-(y1-y0)*s)/2;return pts.map(p=>({...p,X:(p.x-x0)*s+ox,Y:H-((p.y-y0)*s+oy)}))}
function paceScale(pts){const ps=pts.map(p=>p.p).filter(x=>x>0&&x<1500).sort((a,b)=>a-b);if(ps.length<5)return null;return{lo:ps[Math.floor(ps.length*.05)],hi:ps[Math.floor(ps.length*.95)]}}
function paceColor(p,sc){if(!sc||!(p>0))return'var(--mu)';const t=Math.max(0,Math.min(1,(p-sc.lo)/((sc.hi-sc.lo)||1)));const a=[251,79,20],b=[92,124,192];return`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`}
function shapeSVG(l,cls){const pts=shapePts(l);if(!pts)return'';const f=fitPts(pts,100,100,6),sc=paceScale(pts);
  if(!sc)return`<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="M${f.map(p=>p.X.toFixed(1)+','+p.Y.toFixed(1)).join('L')}" pathLength="1" class="draw"/></svg>`;
  return`<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${f.slice(1).map((p,i)=>`<line x1="${f[i].X.toFixed(1)}" y1="${f[i].Y.toFixed(1)}" x2="${p.X.toFixed(1)}" y2="${p.Y.toFixed(1)}" stroke="${paceColor(p.p,sc)}" stroke-width="3" stroke-linecap="round"/>`).join('')}</svg>`}
function thumbBtn(l){const sv=l.shape||l.poly?shapeSVG(l,'rt'):'';return sv?`<button class="thumb" data-rr="${esc(l.id)}" aria-label="Replay the ${esc(l.mi)} mile run on ${esc(l.date)}" title="Replay">${sv}</button>`:'<span></span>'}
let RP={raf:0};
function openReplay(id){
  const l=LOGS.find(x=>x.id===id);if(!l)return;const raw=shapePts(l);if(!raw){toast('No route on this run.');return}
  const W=600,H=440,f=fitPts(raw,W,H,30),sc=paceScale(raw);
  const cum=[0];for(let i=1;i<f.length;i++)cum.push(cum[i-1]+Math.hypot(raw[i].x-raw[i-1].x,raw[i].y-raw[i-1].y));
  const scale=+l.mi?(+l.mi*MI)/(cum[cum.length-1]||1):1;
  const segs=f.slice(1).map((p,i)=>`<line data-i="${i}" x1="${f[i].X.toFixed(1)}" y1="${f[i].Y.toFixed(1)}" x2="${p.X.toFixed(1)}" y2="${p.Y.toFixed(1)}" stroke="${paceColor(p.p,sc)}" stroke-width="6" stroke-linecap="round" opacity="0"/>`).join('');
  const ghost=`<path d="M${f.map(p=>p.X.toFixed(1)+','+p.Y.toFixed(1)).join('L')}" fill="none" stroke="var(--ln)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot=l.truffle?`<text id="rpDot" font-size="26" text-anchor="middle" dominant-baseline="central">🐾</text>`:`<circle id="rpDot" r="9" fill="var(--or)" stroke="#fff" stroke-width="3"/>`;
  const p=placeOf(l);
  $('rpBody').innerHTML=`<div class="sm mu">${fd(pd(l.date),{weekday:'long',month:'short',day:'numeric'})}${p?' · '+esc(p.n):''}${l.truffle?' · with Truffle':''}</div><h3 style="margin:4px 0 10px">${esc(l.mi)} mi ${esc((LBL[l.k]||'').toLowerCase())}</h3>
    <svg viewBox="0 0 ${W} ${H}" class="rpsvg" role="img" aria-label="Animated route replay">${ghost}${segs}${dot}</svg>
    <div class="rpbar"><button class="btn sm" id="rpPlay">Pause</button><input type="range" id="rpScrub" min="0" max="${f.length-1}" value="0" aria-label="Scrub through the run"><div class="nums"><div><b id="rpMi">0.0</b><span>mi</span></div><div><b id="rpPace">–</b><span>pace /mi</span></div></div></div>
    ${sc?`<div class="rpleg"><span>Fast ${pace(sc.lo)}</span><i></i><span>${pace(sc.hi)} easy</span></div>`:'<p class="sm mu">No pace data on this route, so it is drawn in one color.</p>'}
    <p class="sm mu" style="margin:6px 0 0">${l.src==='sync'?'The first and last 400 m are cut off for privacy.':'Drawn from the GPS file.'}</p>`;
  const lines=[...$('rpBody').querySelectorAll('line[data-i]')],dotEl=$('rpDot');
  let k=0,playing=!RM,t0=performance.now(),dur=Math.min(9000,Math.max(4500,f.length*40));
  const show=i=>{k=Math.max(0,Math.min(f.length-1,Math.round(i)));lines.forEach((ln,j)=>ln.setAttribute('opacity',j<k?'1':'0'));const q=f[k];
    if(dotEl.tagName==='text'){dotEl.setAttribute('x',q.X);dotEl.setAttribute('y',q.Y)}else{dotEl.setAttribute('cx',q.X);dotEl.setAttribute('cy',q.Y)}
    $('rpMi').textContent=(cum[k]*scale/MI).toFixed(1);$('rpPace').textContent=raw[k].p?pace(raw[k].p):'–';$('rpScrub').value=k};
  const tick=t=>{if($('rp').hidden)return;if(playing){const pr=Math.min(1,(t-t0)/dur);show(pr*(f.length-1));if(pr>=1){playing=false;$('rpPlay').textContent='Replay'}}RP.raf=requestAnimationFrame(tick)};
  $('rpPlay').onclick=()=>{if(playing){playing=false;$('rpPlay').textContent='Play'}else{if(k>=f.length-1)k=0;t0=performance.now()-k/(f.length-1)*dur;playing=true;$('rpPlay').textContent='Pause'}};
  $('rpScrub').oninput=e=>{playing=false;$('rpPlay').textContent='Play';show(+e.target.value)};
  if(!playing){show(f.length-1);$('rpPlay').textContent='Replay'}else show(0);
  $('rp').hidden=false;document.body.style.overflow='hidden';cancelAnimationFrame(RP.raf);RP.raf=requestAnimationFrame(tick);
}
function closeReplay(){$('rp').hidden=true;document.body.style.overflow='';cancelAnimationFrame(RP.raf)}

/* ================= v4: long-run fade ================= */
function renderFade(){
  const lr=LOGS.filter(l=>RUNK.includes(l.k)&&l.fade!=null&&isFinite(+l.fade)).sort((a,b)=>a.date<b.date?-1:1);
  if(lr.length<2){$('fade').innerHTML=emptyBox('Needs 2 synced runs of 50+ minutes with heart rate. Garmin sync fills this in.','trail');return}
  const last=lr.slice(-3),avg=last.reduce((a,l)=>a+ +l.fade,0)/last.length;
  const z=avg<5?['Durable','var(--bl)','Pace and heart rate stay together late in long runs. That is marathon-ready aerobic fitness.']:avg<8?['Getting there','var(--amb)','Some drift in the second half. Keep long runs truly easy and it will come down.']:['Fading','var(--red)','Heart rate climbs a lot for the same pace late in long runs. More easy volume, fuel earlier, and check heat on these days.'];
  const W=320,H=130,mx=Math.max(12,...lr.map(l=>+l.fade)),mn=Math.min(-2,...lr.map(l=>+l.fade));const px=i=>12+(W-24)*i/Math.max(1,lr.length-1),py=v=>H-12-(H-24)*(v-mn)/(mx-mn);
  $('fade').innerHTML=`<div class="big" style="color:${z[1]}">${avg.toFixed(1)}%</div><div class="sm" style="font-weight:700;color:${z[1]}">${z[0]} · last ${last.length} runs</div>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:8px"><rect x="0" y="${py(5)}" width="${W}" height="${Math.max(0,py(mn)-py(5))}" fill="color-mix(in srgb,var(--bl) 10%,transparent)"/><line x1="0" x2="${W}" y1="${py(5)}" y2="${py(5)}" stroke="var(--mu)" stroke-dasharray="4 4"/><text x="${W-4}" y="${py(5)-4}" text-anchor="end" font-size="10" fill="var(--mu)">5%</text>
  <path d="M${lr.map((l,i)=>px(i)+','+py(+l.fade)).join('L')}" fill="none" stroke="${z[1]}" stroke-width="2.5" pathLength="1" class="draw"/>${lr.map((l,i)=>`<circle cx="${px(i)}" cy="${py(+l.fade)}" r="${l.k==='long'?4.5:3}" fill="${+l.fade<5?'var(--bl)':+l.fade<8?'var(--amb)':'var(--red)'}"><title>${esc(l.date)} · ${esc(l.mi)} mi · ${esc(l.fade)}%</title></circle>`).join('')}</svg>
  <p class="sm mu" style="margin:6px 0 0">${z[2]}</p>`;
}
function renderWx(){
  const w=LOGS.filter(l=>RUNK.includes(l.k)&&l.wx);
  if(!w.length){$('wxc').innerHTML=emptyBox('Synced runs get the temperature and dew point at the start. Heat-adjusted paces show up here.','creek');return}
  const hot=w.filter(l=>heatAdj(l)>.004).sort((a,b)=>heatAdj(b)-heatAdj(a));
  const worst=hot[0];
  $('wxc').innerHTML=`<div class="big">${hot.length}<span class="sm mu" style="font:500 14px Archivo"> of ${w.length} runs heat-adjusted</span></div>
  ${worst?`<p class="sm" style="margin:8px 0 0">Toughest: ${fd(pd(worst.date),{month:'short',day:'numeric'})}, ${esc(worst.wx.t)}°F with dew point ${esc(worst.wx.dp)}°F, about ${(heatAdj(worst)*100).toFixed(1)}% slower than cool air.</p>`:'<p class="sm mu" style="margin:8px 0 0">No heat penalty yet. Summer will change that.</p>'}
  <p class="sm mu" style="margin:6px 0 0">Rule of thumb: add temperature and dew point (°F). 100 or under costs nothing, 150 about 4.5%, 180 about 10%. Time trials, races and workouts count at their heat-adjusted pace.</p>`;
}

/* ================= v4: race odds ================= */
const pctTxt=p=>p>=.99?'>99%':p<.01?'<1%':Math.round(p*100)+'%';
function oddsHist(o){let h={};try{h=JSON.parse(localStorage.getItem('r262_odds')||'{}')}catch(e){}
  if(o&&!DEMO){h[TISO]=o.goals.map(g=>+g.p.toFixed(3));const ks=Object.keys(h).sort();ks.slice(0,Math.max(0,ks.length-400)).forEach(k=>delete h[k]);try{localStorage.setItem('r262_odds',JSON.stringify(h))}catch(e){}}
  return Object.entries(h).sort((a,b)=>a[0]<b[0]?-1:1)}
const boxW=(id,max)=>{const e=$(id);const w=(e&&e.clientWidth)||(typeof innerWidth==='number'?innerWidth:400)-40;return Math.round(Math.min(max,Math.max(300,w-40)))};
function renderOdds(){
  const o=odds();
  if(!o){$('oddsT').innerHTML='';$('odds').innerHTML='';return}
  const hist=oddsHist(o),gi=Object.keys(GOALS).indexOf(S.goal);
  $('oddsT').innerHTML=`<div class="top"><h3>Race odds today</h3><button class="btn ghost sm" data-tab="plan" data-anchor="oddsS">How</button></div>
    <div class="og">${o.goals.map(g=>`<div class="${g.k===S.goal?'on':''}"><b data-count="${Math.round(g.p*100)}">${pctTxt(g.p)}</b><span>${esc(g.l)}</span></div>`).join('')}</div>
    <p class="sm mu" style="margin:8px 0 0">Most likely finish ${ttime(o.median)}. 8 in 10 race days land between ${ttime(o.lo)} and ${ttime(o.hi)}.</p>`;
  // density over finish time
  const W=boxW('odds',680),H=200,t0=10800,t1=15600,tx=t=>24+(W-48)*(t-t0)/(t1-t0);
  const pts=[];for(let t=t0;t<=t1;t+=60){const v=vdot(42195,t),v2=vdot(42195,t+60),dv=v-v2;const z=(v-o.mu)/o.sd;pts.push([t,Math.exp(-z*z/2)*dv])}
  const mx=Math.max(...pts.map(p=>p[1]))||1,ty=y=>H-28-(H-56)*y/mx;
  const area=`M${tx(t0)},${H-28}L${pts.map(p=>tx(p[0]).toFixed(1)+','+ty(p[1]).toFixed(1)).join('L')}L${tx(t1)},${H-28}Z`;
  const lines=Object.entries(GOALS).map(([k,g])=>`<line x1="${tx(g.t)}" x2="${tx(g.t)}" y1="16" y2="${H-28}" stroke="${k===S.goal?'var(--or)':'var(--mu)'}" stroke-width="${k===S.goal?2:1}" stroke-dasharray="${k===S.goal?'':'4 4'}"/><text x="${tx(g.t)}" y="12" text-anchor="middle" font-size="11" font-weight="700" fill="${k===S.goal?'var(--ori)':'var(--mu)'}">${esc(g.short)}</text>`).join('');
  const ticks=[3,3.25,3.5,3.75,4,4.25].map(h=>{const t=h*3600;return`<text x="${tx(t)}" y="${H-10}" text-anchor="middle" font-size="11" fill="var(--mu)">${ttime(t).slice(0,4)}</text>`}).join('');
  const spark=hist.length>=2?(()=>{const sw=260,sh=50,xs=i=>4+(sw-8)*i/(hist.length-1),ys=v=>sh-4-(sh-8)*v;return`<svg viewBox="0 0 ${sw} ${sh}" style="width:100%;max-width:260px"><path d="M${hist.map((h,i)=>xs(i)+','+ys(h[1][gi]||0)).join('L')}" fill="none" stroke="var(--or)" stroke-width="2"/></svg>`})():'';
  $('odds').innerHTML=`<div class="og big3">${o.goals.map(g=>`<div class="${g.k===S.goal?'on':''}"><b>${pctTxt(g.p)}</b><span>${esc(g.l)}</span></div>`).join('')}</div>
  <svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:12px" role="img" aria-label="Likely finish times"><defs><linearGradient id="og" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--or)" stop-opacity=".55"/><stop offset="1" stop-color="var(--or)" stop-opacity=".05"/></linearGradient></defs><path d="${area}" fill="url(#og)" stroke="var(--or)" stroke-width="2"/>${lines}${ticks}</svg>
  ${spark?`<div class="sm mu" style="margin-top:6px">${esc(GOALS[S.goal].l)} odds, day by day</div>${spark}`:''}
  <details class="acc" style="margin-top:12px"><summary>How this is worked out</summary><div class="in sm"><ul>
    <li><b>Fitness now:</b> VDOT ${PL.F.V.toFixed(1)}, from your starting 5K and every real test since.</li>
    <li><b>Expected gain:</b> the rest of the ${esc(goal().l)} path (+${o.gain.toFixed(1)}), scaled by how much of the plan you've run: <b>${Math.round(o.comp*100)}%</b> ${o.graded?`over the last ${o.graded} graded week${o.graded>1?'s':''}`:'assumed until weeks are graded'}.</li>
    <li><b>Spread:</b> ±${o.sd.toFixed(1)} VDOT. Wider with ${o.T} days to go and ${o.tests} real test${o.tests===1?'':'s'} so far; it tightens as you race.</li>
    <li>A model, not a promise. Weather, pacing and fueling on the day aren't in it.</li></ul></div></details>`;
}

/* ================= v4: Philly course simulator ================= */
// Per-mile elevation change in feet. Approximate, from published course guides: miles 1 to 7 flat apart from a drop
// to the Delaware in mile 3, the 34th St climb in mile 8, down past the Zoo, the climb after mile 9, down to the river.
// Rolling but small 18 to 21. Drop the official course GPX to replace this with exact numbers.
const COURSE0={src:'Approximate, from course guides',d:[0,0,-21,0,0,0,0,75,-70,80,-80,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]};
let SIM={t:null,strat:'effort'};
function course(){try{const c=JSON.parse(localStorage.getItem('r262_course')||'null');if(c&&Array.isArray(c.d)&&c.d.length>=26)return c}catch(e){}return COURSE0}
function simSplits(T,strat){
  const c=course(),len=i=>i<26?1:.2188;
  const f=c.d.map((dz,i)=>{const G=dz*.3048/(1609.344*len(i))*100;let x=strat==='pace'?1:1+(G>0?.033*G:.018*G);if(strat==='neg')x*=i<13?1.006:.994;return x});
  const base=T/f.reduce((a,x,i)=>a+x*len(i),0);let cum=0;
  return c.d.map((dz,i)=>{const s=base*f[i]*len(i);cum+=s;return{mi:i<26?i+1:26.2,dz,split:s,pace:base*f[i],cum}});
}
function renderSim(){
  if(SIM.t==null)SIM.t=Math.floor(goal().t/30)*30;
  const sp=simSplits(SIM.t,SIM.strat),c=course(),avg=SIM.t/26.2188;
  const fr=LOGS.filter(l=>l.fade!=null&&+l.mi>=10).sort((a,b)=>a.date<b.date?-1:1).slice(-3);const fade=fr.length?fr.reduce((a,l)=>a+ +l.fade,0)/fr.length:null;
  const gels=[];let nx=40*60;sp.forEach(s=>{if(s.cum>=nx&&s.mi<26){gels.push(s.mi);nx+=40*60}});
  const W=boxW('sim',680),H=200,bw=(W-40)/27,mxA=Math.max(...sp.map(s=>Math.abs(s.pace-avg)))||1;
  let el=0;const prof=[0,...c.d.map(dz=>el+=dz)];const emn=Math.min(...prof),emx=Math.max(...prof);const ey=e=>H-48-(H-90)*(e-emn)/((emx-emn)||1);
  const bars=sp.map((s,i)=>{const x=20+i*bw,col=s.pace<avg-1?'var(--or)':s.pace>avg+1?'var(--bl)':'var(--b2)';return`<rect x="${x+1}" y="${H-36}" width="${Math.max(1,bw*(i<26?1:.22)-2)}" height="16" rx="3" fill="${col}"><title>Mile ${s.mi}: ${pace(s.pace)}/mi</title></rect>`}).join('');
  const line=`<path d="M${prof.map((e,i)=>(20+i*bw).toFixed(1)+','+ey(e).toFixed(1)).join('L')}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>`;
  const gelM=gels.map(m=>`<text x="${20+(m-.5)*bw}" y="${ey(prof[Math.round(m)])-10}" text-anchor="middle" font-size="15">⚡</text>`).join('');
  const mk=(W<420?[5,10,15,20,26]:[5,10,13,15,20,26]).map(m=>`<text x="${20+m*bw}" y="${H-4}" text-anchor="middle" font-size="11" fill="var(--mu)">${m===13?'13.1':m===26?'26.2':m}</text>`).join('');
  const half=sp[12].cum+sp[13].pace*.1;
  if(!$('simT'))$('sim').innerHTML=`<div class="simc">
    <label>Goal time <output id="simO"></output><input type="range" id="simT" min="11100" max="14400" step="30" value="${SIM.t}"></label>
    <div class="seg" id="simS">${[['effort','Even effort'],['pace','Even pace'],['neg','Negative split']].map(([k,l])=>`<button aria-pressed="${SIM.strat===k}" data-strat="${k}">${l}</button>`).join('')}</div></div><div id="simR"></div>
    <label class="drop" id="cdrop" style="margin-top:12px"><input type="file" id="cfile" accept=".gpx,application/gpx+xml"><b>Drop the official course GPX</b><br><span class="sm mu">Replaces the approximate climbs with exact elevation.</span></label>`;
  $('simO').textContent=ttime(SIM.t);$('simT').value=SIM.t;$('simS').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.strat===SIM.strat));
  $('simR').innerHTML=`<div class="kp" style="margin-top:14px"><div class="acc"><b>${pace(avg)}</b><span>average /mi</span></div><div><b>${ttime(half)}</b><span>halfway</span></div><div><b>${gels.length}</b><span>gels, every ~40 min</span></div></div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%" role="img" aria-label="Course elevation and split plan">${line}${bars}${gelM}${mk}</svg>
    <div class="sm mu" style="display:flex;gap:14px;flex-wrap:wrap;margin-top:4px"><span><i class="lg" style="background:var(--or)"></i>faster than average</span><span><i class="lg" style="background:var(--bl)"></i>slower (climbs)</span><span>⚡ gel</span><span>${esc(c.src)}, height exaggerated</span></div>
    ${fade!=null?`<p class="sm" style="margin:10px 0 0">${fade>5?`Your last long runs drifted <b>${fade.toFixed(1)}%</b> in the second half. Rough read: miles 21 to 26 could come in around ${Math.round(avg*(fade-5)/100)} sec/mi slower than these splits unless that comes down.`:`Your last long runs drifted <b>${fade.toFixed(1)}%</b>, inside the 5% line. Holding these splits late is realistic.`}</p>`:'<p class="sm mu" style="margin:10px 0 0">Once long runs sync with heart rate, this shows where you would likely fade.</p>'}
    <details class="acc" style="margin-top:12px"><summary>Mile by mile</summary><div class="in"><div style="overflow-x:auto"><table class="t"><thead><tr><th>Mile</th><th class="n">Climb</th><th class="n">Split</th><th class="n">Total</th></tr></thead><tbody>${sp.map(s=>`<tr><td>${s.mi}${gels.includes(s.mi)?' ⚡':''}</td><td class="n">${s.dz>0?'+':''}${s.dz} ft</td><td class="n">${ttime(s.split)}</td><td class="n">${ttime(s.cum)}</td></tr>`).join('')}</tbody></table></div></div></details>
    ${c===COURSE0?'':'<button type="button" class="btn ghost sm" id="creset" style="margin-top:10px">Go back to the approximate course</button>'}`;
}
function courseFromGPX(text){
  const doc=new DOMParser().parseFromString(text,'application/xml');const pts=[...doc.getElementsByTagName('trkpt'),...doc.getElementsByTagName('rtept')].map(p=>{const e=p.getElementsByTagName('ele')[0];return{la:+p.getAttribute('lat'),lg:+p.getAttribute('lon'),e:e?+e.textContent:null}}).filter(p=>p.e!=null&&isFinite(p.la));
  if(pts.length<50)return null;let d=0;const at=[];pts.forEach((p,i)=>{if(i)d+=hav(pts[i-1].la,pts[i-1].lg,p.la,p.lg);at.push([d,p.e])});
  if(d<40000||d>44000)return{err:`That route is ${(d/MI).toFixed(1)} mi, not a marathon.`};
  const eAt=m=>{let i=at.findIndex(a=>a[0]>=m);if(i<=0)return at[Math.max(0,i)][1];const [d0,e0]=at[i-1],[d1,e1]=at[i];return e0+(e1-e0)*(m-d0)/((d1-d0)||1)};
  const out=[];for(let k=0;k<27;k++){const a=k*MI,b=Math.min(d,(k+1)*MI);out.push(Math.round((eAt(b)-eAt(a))*3.28084))}
  return{src:'From your course GPX',d:out};
}
