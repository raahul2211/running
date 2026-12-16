// Plan engine: settings, VDOT math, races, fitness timeline, week assembly, weekly grading.
/* ================= basics ================= */
const GOALS={pr:{l:'Beat 3:42',t:13319,peak:48,short:'PR'},s330:{l:'Sub 3:30',t:12599,peak:52,short:'3:30'},s320:{l:'3:20',t:12000,peak:56,short:'3:20'}};
const DEF={start:'2027-01-04',race:'2027-11-21',raceName:'Philadelphia Marathon',anchorT:'24:30',anchorDist:5000,anchorD:'2026-12-15',pr:'3:42:00',goal:'s330',peak:'',maxhr:'',races:{}};
let S={...DEF},LOGS=[],OWN=[],SYNC=[],PLACE0=null,db=null,selW=null,openDay=null,PL=null,editing=null;
const LS='marathon27v3';
try{const j=JSON.parse(localStorage.getItem(LS)||localStorage.getItem('marathon27v2')||'null');if(j){S={...DEF,...(j.s||{})};OWN=Array.isArray(j.logs)?j.logs:[];LOGS=OWN}}catch(e){}
const saveLocal=()=>{try{localStorage.setItem(LS,JSON.stringify({s:S,logs:OWN}))}catch(e){}};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d,12)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const monday=d=>addD(d,-((d.getDay()+6)%7));
const TODAY=(()=>{const t=new Date();t.setHours(12,0,0,0);return t})();
const TISO=iso(TODAY);
const fd=(d,o)=>d.toLocaleDateString('en-US',o||{weekday:'short',month:'short',day:'numeric'});
const dayDiff=(a,b)=>Math.round((b-a)/864e5);
const MI=1609.344;
const r5=x=>Math.round(x*2)/2;
const pace=s=>{if(!isFinite(s)||s<=0)return '–';s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const ttime=s=>{if(!isFinite(s))return '–';s=Math.round(Math.abs(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const ptime=v=>{if(v==null||v==='')return null;const p=String(v).trim().split(':').map(Number);if(!p.length||p.some(n=>isNaN(n)))return null;return p.reduce((a,b)=>a*60+b,0)};
const PH_IMG={rest:'sleep',long:'trail',easy:'coat',race:'medal',q:'gameface',strength:'gameface',pain:'flop',done:'armsup',treat:'treat',empty:'ball'};
let tTimer;
const toast=(m,img)=>{const t=$('toast');t.innerHTML=(img?`<img src="photos/${img}.jpg" alt="">`:'')+`<span>${esc(m)}</span>`;t.hidden=false;clearTimeout(tTimer);tTimer=setTimeout(()=>t.hidden=true,3600)};

/* ================= VDOT ================= */
const vo2=v=>-4.6+0.182258*v+0.000104*v*v;
const pct=t=>0.8+0.1894393*Math.exp(-0.012778*t)+0.2989558*Math.exp(-0.1932605*t);
const vdot=(m,s)=>{const t=s/60;return vo2(m/t)/pct(t)};
const vel=VO=>(-0.182258+Math.sqrt(0.182258*0.182258+4*0.000104*(4.6+VO)))/(2*0.000104);
const paceAt=(f,V)=>MI/vel(f*V)*60;
const predict=(m,V)=>{let lo=m/450*60,hi=m/40*60;for(let k=0;k<60;k++){const mid=(lo+hi)/2;if(vdot(m,mid)>V)lo=mid;else hi=mid}return (lo+hi)/2};
const paces=V=>{const mar=predict(42195,V),ten=predict(10*MI,V);return{V,E:[paceAt(.70,V),paceAt(.62,V)],M:mar/(42195/MI),T:paceAt(.88,V),I:paceAt(.975,V),TEN:ten/10,k5:predict(5000,V),ten,half:predict(21097.5,V),mar}};
const goal=()=>GOALS[S.goal]||GOALS.s330;
const goalV=g=>vdot(42195,(g||goal()).t);
const peakMi=()=>+S.peak>=30?+S.peak:goal().peak;

const LBL={easy:'Easy',long:'Long run',tempo:'Tempo',intervals:'Intervals',mp:'Marathon pace',hills:'Hills',fartlek:'Fartlek',tt:'Time trial',race:'Race',cross:'Cross-train',strength:'Strength',rest:'Rest'};
const QUAL=['tempo','intervals','mp','hills','fartlek','tt'];
const TGT={tempo:7,intervals:8,mp:6,tt:9,race:9};
const FRAC={tempo:.88,intervals:.975};
const RUNK=['easy','long','tempo','intervals','mp','hills','fartlek','tt','race'];

/* ================= effort + heat ================= */
// Effort comes from what you logged. If it's missing, it's estimated from heart rate as a share of max HR.
// Max HR: Settings value, else the highest max HR seen across at least 5 synced runs. No max HR, no estimate.
let HMX=null;
function hrMax(){const s=+S.maxhr;if(s>=150&&s<=225)return s;const xs=LOGS.map(l=>+l.maxhr).filter(x=>x>=140&&x<=225).sort((a,b)=>b-a);return xs.length>=5?xs[0]:null}
const HRZ=[[.68,3],[.75,4],[.80,5],[.85,6],[.89,7],[.93,8]];
function estRpe(l){const mx=HMX||hrMax(),h=+l.hr;if(!mx||!(h>60))return null;const f=h/mx;for(const [t,r] of HRZ)if(f<t)return r;return 9}
const effort=l=>+l.rpe||estRpe(l)||0;
const effortTxt=l=>+l.rpe?String(l.rpe):estRpe(l)?'~'+estRpe(l):'';
// Heat: temperature + dew point (F) rule of thumb. 100 or under costs nothing; 180 costs about 10%.
const HEAT=[[100,0],[110,.005],[120,.01],[130,.02],[140,.03],[150,.045],[160,.06],[170,.08],[180,.10]];
function heatAdj(l){const w=l&&l.wx;if(!w)return 0;const s=+w.t+ +w.dp;if(!isFinite(s)||s<=100)return 0;if(s>=180)return .1;for(let i=1;i<HEAT.length;i++){const [a,x]=HEAT[i-1],[b,y]=HEAT[i];if(s<=b)return x+(y-x)*(s-a)/(b-a)}return .1}
const adjPace=(p,l)=>p/(1+heatAdj(l));

/* ================= races ================= */
const RACES=[
 {id:'cupid',n:"Cupid's Chase 5K",d:'2027-02-13',mi:3.1,where:'University City',st:'reg',plan:true,mode:'race',note:"You're registered, team Walentines. First real check after the Jan 19 trial."},
 {id:'shamrock',n:'Philly Shamrock Run 5K',d:'2027-03-13',mi:3.1,where:'Navy Yard last year',st:'want',plan:true,mode:'race',url:'https://runtheday.com',note:'Flat and fast. Early-bird pricing ended Dec 7.'},
 {id:'love',n:'Saucony Philly Love Run Half',d:'2027-03-21',mi:13.1,where:'Eakins Oval',st:'idea',plan:false,mode:'workout',url:'https://www.letsdothis.com/us/e/2027-saucony-philly-love-run-267580',note:'Run it as a long run with a fast finish, 8 days after Shamrock. Sells out every year. One listing says Mar 28: confirm before booking.'},
 {id:'hotchoc',n:'Hot Chocolate 5K',d:'2027-04-03',mi:3.1,where:'Eakins Oval',st:'reg',plan:true,mode:'race',url:'https://hotchocolate15k.com/city/philadelphia/',note:"You're registered for the 5K. Worth asking about switching to the 15K: it lands 4 weeks before Broad Street."},
 {id:'bs',n:'Broad Street Run',d:'2027-05-02',mi:10,where:'North Philly to Navy Yard',st:'lottery',plan:true,mode:'race',url:'https://www.broadstreetrun.com',est:true,note:'Spring A race. The lottery ran Feb 1 to 13 last year; set a reminder.'},
 {id:'philly10k',n:'The Philly 10K',d:null,when:'Aug 2027',mi:6.2,where:'South Philly',st:'idea',plan:false,mode:'race',url:'https://runsignup.com/Race/PA/Philadelphia/ThePhilly10K',note:'2026 was Aug 23. A summer fitness check if the heat cooperates.'},
 {id:'labor',n:'Philadelphia Labor Day 10 Mile',d:'2027-09-06',mi:10,where:'Eakins Oval',st:'idea',plan:false,mode:'workout',url:'https://www.letsdothis.com/us/e/philadelphia-labor-day-5k-10k-10-mile-september-2027-255819',note:'A Monday. Only as a marathon-pace workout: the PDR half is 13 days later.'},
 {id:'pdr',n:'Philadelphia Distance Run',d:'2027-09-19',mi:13.1,where:'Ben Franklin Parkway',st:'want',plan:true,mode:'race',url:'https://runsignup.com/Race/Info/PA/Philadelphia/PhiladelphiaDistanceRun',note:'Fast, flat half 9 weeks out. This result sets your marathon pace.'},
 {id:'bridge',n:'Run the Bridge 10K',d:'2027-11-07',mi:6.2,where:'Ben Franklin Bridge',st:'skip',plan:false,mode:'race',url:'https://runsignup.com/runthebridge',est:true,note:'Usually the first Sunday of November: 2 weeks before the marathon. Skip this year.'},
 {id:'rocky',n:'Rocky Run',d:'2027-11-13',mi:3.1,where:'Art Museum',st:'skip',plan:false,mode:'race',url:'https://www.rockybalboarun.com',note:"8 days before the marathon. Cheer, don't race."},
 {id:'philly',n:'Philadelphia Marathon',d:null,mi:26.2,where:'Ben Franklin Parkway',st:'goal',plan:true,mode:'race',url:'https://www.philadelphiamarathon.com',note:'The goal. 2027 registration is open.'}
];
const STL={reg:'Registered',want:'Planning to enter',lottery:'Lottery',idea:'Suggested',skip:'Not this year',goal:'Goal race'};
const race=r=>{const o=S.races&&S.races[r.id]||{};const x={...r,...o};if(r.id==='philly'){x.d=S.race;x.n=S.raceName||r.n}return x};
const allRaces=()=>RACES.map(race);
const planRaces=()=>allRaces().filter(r=>r.d&&r.plan&&r.st!=='skip');
const extraRaces=()=>planRaces().filter(r=>!['bs','pdr','philly'].includes(r.id));

/* ================= fitness ================= */
function fitness(){
  let V=vdot(+S.anchorDist||5000,ptime(S.anchorT)||1833);
  const hist=[{date:S.anchorD,V,d:0,why:`Starting point: ${S.anchorT} 5K`}];
  const L=LOGS.filter(l=>l.date>S.anchorD&&RUNK.includes(l.k)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.at||0)-(b.at||0));
  for(const l of L){
    const prev=V;let why='';const r=effort(l),ha=heatAdj(l),hs=ha>.004?` (heat-adjusted ${(ha*100).toFixed(1)}%)`:'';
    if((l.k==='tt'||l.k==='race')&&+l.mi>=3&&+l.sec>0){
      const imp=vdot(+l.mi*MI,+l.sec/(1+ha));
      if(r>=8){V=imp;why=`${l.k==='race'?'Race':'Time trial'}: ${l.mi} mi in ${ttime(+l.sec)}${hs}`}
      else if(imp>V){V=imp;why=`${l.mi} mi in ${ttime(+l.sec)} without going all out`}
    }else if(TGT[l.k]&&+l.wp>0){
      const VO=vo2(MI/(adjPace(+l.wp,l)/60));
      const fr=l.k==='mp'?vo2(MI/(predict(42195,V)/(42195/MI)/60))/V:FRAC[l.k];
      const imp=VO/fr,t=TGT[l.k],rr=r||t,k={tempo:.35,intervals:.3,mp:.25}[l.k];
      if(imp>V&&rr<=t){V+=Math.min(.8,k*(imp-V));why=`${LBL[l.k]} at ${pace(+l.wp)} felt ${rr} of 10${hs}`}
      else if(rr>=t+2&&imp<=V+.2){V-=.3;why=`${LBL[l.k]} felt ${rr} of 10, harder than it should`}
      else if(imp<V&&rr>=t){V-=Math.min(.6,k*(V-imp));why=`${LBL[l.k]} came in at ${pace(+l.wp)}, slower than target`}
    }
    if(Math.abs(V-prev)>.05)hist.push({date:l.date,V,d:V-prev,why});
  }
  return{V,hist};
}
/* required path: concave climb from start fitness to goal by race day */
const TAU=110;
function vReq(date,g){const d0=pd(S.anchorD),T=dayDiff(d0,pd(S.race)),t=Math.max(0,Math.min(T,dayDiff(d0,date)));const V0=vdot(+S.anchorDist||5000,ptime(S.anchorT)||1833),Vg=goalV(g);return V0+(Vg-V0)*(1-Math.exp(-t/TAU))/(1-Math.exp(-T/TAU))}

/* ================= skeleton ================= */
function skeleton(){
  const s0=monday(pd(S.start)),wk=d=>Math.round((monday(pd(d))-s0)/6048e5);
  const bsR=race(RACES.find(r=>r.id==='bs')),pdrR=race(RACES.find(r=>r.id==='pdr'));
  const bsOn=bsR.plan&&bsR.st!=='skip',hOn=pdrR.plan&&pdrR.st!=='skip';
  const R=Math.max(18,wk(S.race)),bsW=bsOn?wk(bsR.d):-99,hW=hOn?wk(pdrR.d):-99;
  const ws=[];
  for(let i=0;i<=R;i++){
    const wo=R-i,b=bsW-i;let ph;
    if(i<2)ph='return';else if(wo<=17)ph='marathon';else if(bsOn&&b>=0&&b<=8)ph='bs';else if(bsOn&&b<0&&b>=-2)ph='recover';else if(bsOn&&b>8)ph='base';else if(bsOn)ph='bridge';else ph='base';
    ws.push({i,wo,b,ph,mon:addD(s0,i*7),half:i===hW&&ph==='marathon'&&wo>=5&&wo<=12,bsR,pdrR});
  }
  const RAMP={base:[18,26,7,10],bridge:[22,32,8,13]};
  for(const p of ['base','bridge']){const g=ws.filter(w=>w.ph===p);g.forEach((w,k)=>{const [a,z,la,lz]=RAMP[p];const t=g.length>1?k/(g.length-1):1;w.cut=(k+1)%4===0;w.mi=(a+(z-a)*t)*(w.cut?.8:1);w.long=(la+(lz-la)*t)*(w.cut?.75:1)})}
  const BSM={8:[26,9],7:[28,10],6:[30,11],5:[24,8],4:[30,11],3:[32,12],2:[32,12],1:[26,9],0:[24,0]};
  const MM={17:[32,12],16:[34,13],15:[36,14],14:[30,11],13:[38,15],12:[40,16],11:[42,17],10:[34,13],9:[44,18],8:[40,15],7:[46,18],6:[38,14],5:[48,20],4:[44,16],3:[48,20],2:[38,13],1:[30,10],0:[42,0]};
  const sc=peakMi()/48;
  ws.forEach(w=>{
    if(w.ph==='return'){w.mi=[14,16][w.i];w.long=[5,6][w.i]}
    if(w.ph==='bs'){[w.mi,w.long]=BSM[w.b];w.cut=w.b===5;w.race=w.b===0}
    if(w.ph==='recover'){w.mi=w.b===-1?16:20;w.long=w.b===-1?6:8}
    if(w.ph==='marathon'){[w.mi,w.long]=MM[w.wo];w.cut=[14,10,6].includes(w.wo);w.race=w.wo===0;if(!w.race)w.mi=Math.round(w.mi*(w.wo<=2?1+(sc-1)*.5:sc))}
  });
  return ws;
}

/* ================= workout library ================= */
function lib(P){
  const E=`${pace(P.E[0])} to ${pace(P.E[1])}`;
  const gM=goal().t/(42195/MI);
  const MP=(P.M-gM)/gM<.02?gM:P.M;
  const fuel=mi=>mi>=12?['Gel or chews every 40 to 45 min, water when you pass it. Practice what you will race with.']:[];
  const strides=n=>n?[`Then ${n} strides: 20 sec quick and relaxed, walk back to full recovery. Not sprints.`]:[];
  const L={MP,
    easy:(mi,st=0,lbl='')=>({k:'easy',mi,pk:'E',w:{e:mi,st},t:lbl?`${mi} mi ${lbl}`:`${mi} mi easy${st?` + ${st} strides`:''}`,steps:[`${mi} mi at ${E}/mi. Full sentences the whole way.`,...strides(st),...(lbl==='medium-long'?['Your midweek endurance run. Same easy effort, just longer.']:[])]}),
    long:(mi,fin)=>{const f=fin&&fin[1];const key=f?fin[0]:null;const fp=key==='M'?MP:P.TEN;
      return{k:'long',mi,pk:f?key:'E',w:{e:mi-(f||0),f:f?[f,key]:null},when:'8:00 am',t:f?`${mi} mi long, last ${f} at ${key==='M'?'marathon':'10-mile'} pace`:`${mi} mi long`,
      steps:[f?`${mi-f} mi at ${E}/mi.`:`${mi} mi at ${E}/mi. Same feel as an easy run, just longer.`,...(f?[`Last ${f} mi at ${pace(fp)}/mi. Finish strong on tired legs.`]:[]),...fuel(mi),'Treat after. Non-negotiable.']}},
    tt:()=>({k:'tt',mi:5,pk:'K5',w:{wu:1.5,main:[[1,3.1,'mi','K5']],cd:1},t:'5K time trial',steps:['1.5 mi easy, then 4 strides.',`3.1 mi hard and even. Open around ${pace(P.k5/3.107)}/mi, hold mile 2, empty it in mile 3.`,'1 mi easy cool down.','Log only the 3.1 mi trial with effort 9 if you emptied it. This resets every pace in the plan.']}),
    hills:()=>({k:'hills',mi:5,pk:null,w:{wu:1.5,hills:8,cd:1.5},t:'8 × 45 sec hills',steps:['1.5 mi easy to a steady hill: Lemon Hill or the Art Museum drive.','8 × 45 sec uphill at 8 of 10 effort. Tall posture, quick feet. Jog back down.','1.5 mi easy home.']}),
    fartlek:()=>({k:'fartlek',mi:5,pk:'I',w:{wu:1.5,main:[[10,1,'min','I']],rec:'1m',cd:1},t:'Fartlek 10 × 1 min',steps:['1.5 mi easy.',`10 × 1 min hard, about ${pace(P.I)}/mi feel, 1 min easy jog between. By feel, not the watch.`,'1 mi easy.']}),
    cruise:(n,len)=>({k:'tempo',mi:r5(2+n*len+(n-1)*.2),pk:'T',w:{wu:1,main:[[n,len,'mi','T']],rec:'1m',cd:1},t:`${n} × ${len} mi at tempo`,steps:['1 mi easy + 4 strides.',`${n} × ${len} mi at ${pace(P.T)}/mi with 1 min easy jog between.`,'1 mi easy.','Last rep should match the first. Fading means you started too fast.']}),
    tempo:len=>({k:'tempo',mi:2+len,pk:'T',w:{wu:1,main:[[1,len,'mi','T']],cd:1},t:`${len} mi tempo`,steps:['1 mi easy + 4 strides.',`${len} mi at ${pace(P.T)}/mi. Comfortably hard, 3 or 4 words at a time.`,'1 mi easy.']}),
    ints:(n,m)=>({k:'intervals',mi:r5(2+n*m/MI+n*.25),pk:'I',w:{wu:1,main:[[n,m/1000,'km','I']],rec:'2m',cd:1},t:`${n} × ${m} m`,steps:['1 mi easy + 4 strides.',`${n} × ${m} m at ${pace(P.I)}/mi, about ${ttime(m/MI*P.I)} each. 2 to 3 min easy jog between.`,'1 mi easy.','Run reps by time if GPS jumps around between buildings.']}),
    mp:len=>({k:'mp',mi:len+2,pk:'M',w:{wu:1,main:[[1,len,'mi','M']],cd:1},t:`${len} mi at marathon pace`,steps:['1 mi easy.',`${len} mi at ${pace(MP)}/mi${MP===gM?', goal pace. You earned it.':'. Earned pace, not goal pace: it moves as you get fitter.'}`,...(len>=6?['Practice race-day fuel: one gel in the middle.']:[]),'1 mi easy.']}),
    ten:len=>({k:'tempo',mi:len+2,pk:'TEN',w:{wu:1,main:[[1,len,'mi','TEN']],cd:1},t:`${len} mi at 10-mile pace`,steps:['1 mi easy + 4 strides.',`${len} mi at ${pace(P.TEN)}/mi, your Broad Street pace.`,'1 mi easy.']}),
    race:(r)=>{const dist=r.mi,gt=predict(dist*MI,vReq(pd(r.d))),now=predict(dist*MI,P.V);const short=dist<=6.3;
      const wk=r.mode==='workout';
      const steps=wk?(dist>12?[`Run it as a long run, not a race. First ${r5(dist-3)} mi at ${E}/mi.`,`Last 3 mi at ${pace(P.T)}/mi. Bank the medal, skip the all-out.`,...fuel(dist)]:[`Marathon-pace workout: ${pace(MP)}/mi for the middle ${r5(dist-2)} mi.`,'Easy first and last mile. Do not race it.']):
        short?['1.5 mi easy warm-up, 4 strides, then the start corral.',`Mile 1 controlled at about ${pace(now/dist+6)}/mi. Mile 2 hold. Mile 3 go.`,`Current fitness says ${ttime(now)}. On-track for ${goal().l} says ${ttime(gt)}.`,'Log it with effort 9 if you raced it. It resets every pace.']:
        dist>20?[`Miles 1 to 3 slower than ${pace(MP)}/mi. Let the crowd go.`,`Settle into ${pace(MP)}/mi through 20. Gel every 40 to 45 min, water at most stations.`,'After 20, whatever is left. This is the part the long runs were for.']:
        [`Current fitness says ${ttime(now)}. On-track for ${goal().l} says ${ttime(gt)}.`,`Open ${dist>11?'2':'1'} mi a touch slower than ${pace(now/dist)}/mi, settle, then race the last 3.`,...fuel(dist),dist>12?'Log it with effort 9. A half this late sets your marathon pace.':'Log it with effort 9. It resets every pace for the summer.'];
      return{k:'race',mi:+(dist+(short?2.5:wk||dist>20?0:1)).toFixed(1),pk:short?'K5':dist>20?'M':dist>12?'HALF':'TEN',when:'7:00 am',t:r.n+(wk?' (as training)':''),steps,raceId:r.id}}
  };
  return L;
}
function tue(w,L,ctx){
  if(ctx.shortRace)return {...L.easy(4,6),t:'4 mi easy + 6 strides',steps:[...L.easy(4,6).steps,'Race this weekend, so no workout. Legs fresh.']};
  if(w.ph==='return')return L.easy(w.i===0?3:4,6);
  const ttOk=!ctx.raceNear;
  if(w.i===2&&ttOk)return L.tt();
  if(w.half)return L.easy(5,6);
  if(w.cut&&(w.ph==='bridge'||w.ph==='bs')&&ttOk)return L.tt();
  if(w.cut||w.i===2)return L.easy(4,6);
  if(w.ph==='base'||w.ph==='bridge')return [L.hills,L.fartlek,()=>L.cruise(3,1)][w.i%3]();
  if(w.ph==='bs')return ({8:()=>L.ints(6,800),7:()=>L.tempo(3),6:()=>L.ints(5,1000),4:()=>L.ints(4,1200),3:()=>L.tempo(4),2:()=>L.cruise(3,1.5),1:()=>L.ten(3)}[w.b]||(()=>L.easy(4,6)))();
  if(w.ph==='recover')return L.easy(4,6);
  const M={17:()=>L.cruise(3,1),16:()=>L.mp(4),15:()=>L.ints(5,1000),13:()=>L.tempo(4),12:()=>L.mp(6),11:()=>L.cruise(4,1.5),9:()=>L.mp(8),8:()=>L.tempo(5),7:()=>L.mp(8),5:()=>L.mp(10),4:()=>L.cruise(2,3),3:()=>L.mp(6),2:()=>L.mp(5),1:()=>L.mp(3)};
  return (M[w.wo]||(()=>L.easy(5,6)))();
}
const finish=w=>{const m={13:2,11:3,7:4,4:6},b={6:2,3:3};if(w.ph==='marathon'&&m[w.wo])return['M',m[w.wo]];if(w.ph==='bs'&&b[w.b])return['TEN',b[w.b]];return null};

/* ================= strength ================= */
const EX={A:[{k:'sq',n:'Goblet or Smith squat',ld:1},{k:'rdl',n:'Dumbbell Romanian deadlift',ld:1},{k:'bss',n:'Bulgarian split squat',ld:1},{k:'calf',n:'Single-leg calf raise',ld:1},{k:'bug',n:'Dead bug',r:'8 each side'}],
          B:[{k:'bench',n:'Dumbbell bench press',ld:1},{k:'row',n:'One-arm dumbbell row',ld:1},{k:'lat',n:'Lat pulldown',ld:1},{k:'step',n:'Step-up',ld:1},{k:'pallof',n:'Pallof press',r:'10 each side'},{k:'side',n:'Side plank',r:'30 sec each side'}]};
const MODE={learn:['3 × 10','Light. Learn the movement with about 4 reps left in the tank.'],build:['3 × 8','Moderate. Stop each set with 2 to 3 good reps left.'],strength:['4 × 5','Heavy but clean, 2 reps left. Rest 2 min between sets.'],maintain:['3 × 5','Keep summer loads, fewer sets. Crisp, not grinding.'],light:['2 × 5','Light and quick. Leave fresher than you came.']};
function liftMode(w){
  if(w.ph==='return')return{A:'learn',B:'learn'};if(w.ph==='base')return{A:'build',B:'build'};
  if(w.ph==='bs')return w.b<=1?{B:'light'}:{A:'build',B:'build'};if(w.ph==='recover')return{A:'light',B:'light'};
  if(w.ph==='bridge')return{A:'strength',B:'strength'};
  if(w.wo<=1)return{};if(w.wo===2)return{B:'light'};if(w.wo<=6)return{A:'light',B:'light'};return{A:'maintain',B:'maintain'};
}
function liftSug(tpl){
  const last=LOGS.filter(l=>l.k==='strength'&&l.tpl===tpl&&l.loads).sort((a,b)=>a.date<b.date?1:-1)[0];
  const out={};if(!last)return out;
  for(const [k,v] of Object.entries(last.loads)){const n=+v;if(!n)continue;out[k]={last:n,next:last.rating==='easy'?n+5:last.rating==='hard'?Math.max(0,n-5):n}}
  return out;
}

/* ================= week assembly ================= */
const isRun=s=>RUNK.includes(s.k);
const REST={k:'rest',t:'Rest',steps:['Full day off. Walk Truffle, stretch, meal prep for the week.']};
function assemble(w,Wm,Lm,L,pain){
  const d=[[],[],[],[],[],[],[]],lm=liftMode(w);
  const A=m=>({k:'strength',tpl:'A',mode:m,t:'Strength A: legs',when:'6:00 pm'});
  const B=m=>({k:'strength',tpl:'B',mode:m,t:'Strength B: upper and core',when:'6:00 pm'});
  if(w.race&&w.ph==='marathon'){
    d[0].push(L.easy(4));d[1].push(L.mp(2));d[2].push(L.easy(4,4));d[3].push({k:'rest',t:'No run, no lift',steps:['Race week. Legs up, carbs up from Friday.']});
    d[4].push(L.easy(3,4,'shakeout + 4 strides'));d[5].push(L.easy(2,0,'shakeout'));d[6].push(L.race(race(RACES.find(r=>r.id==='philly'))));return d;
  }
  if(w.race&&w.ph==='bs'){
    d[0].push(L.easy(4));d[1].push(L.ten(2));d[2].push(L.easy(4));d[3].push(B('light'));d[4].push(L.easy(3,4,'shakeout + 4 strides'));d[5].push(REST);d[6].push(L.race(w.bsR));return d;
  }
  const end=addD(w.mon,6),tueD=addD(w.mon,1);
  const wr=extraRaces().filter(r=>{const x=pd(r.d);return x>=w.mon&&x<=end});
  const ctx={shortRace:wr.some(r=>r.mode==='race'&&r.mi<=6.3),raceNear:planRaces().some(r=>r.mode==='race'&&Math.abs(dayDiff(tueD,pd(r.d)))<=10)};
  const q=pain?{...L.easy(4,0,'easy, workout swapped'),steps:['Pain was flagged in the last 7 days, so no workout. Easy and short, stop if it changes your stride.']}:tue(w,L,ctx);
  const half=w.half;let Lr=half?0:Lm;if(pain)Lr=Math.min(Lr,8);
  const satRace=wr.find(r=>(pd(r.d).getDay()+6)%7>=5);
  if(satRace)Lr=0;
  const raceMi=wr.reduce((a,r)=>a+r.mi+(r.mi<=6.3?2.5:0),0);
  let rem=Wm-q.mi-Lr-(half?16:0)-raceMi;
  if(!half&&!satRace&&rem<6){Lr=Math.max(4,Lr-(6-rem));rem=Wm-q.mi-Lr-raceMi}
  const slots=Wm>=22&&rem>=8?[0,2,4]:rem>=5.5?[0,2]:[0];
  const sh=slots.length===3?(w.ph==='marathon'?[.3,.42,.28]:[.34,.36,.3]):slots.length===2?[.5,.5]:[1];
  d[1].push(q);
  slots.forEach((di,k)=>{const m=Math.max(3,r5(rem*sh[k]));d[di].push(di===2&&w.ph==='marathon'&&m>=7?L.easy(m,0,'medium-long'):L.easy(m,di===slots[slots.length-1]&&!QUAL.includes(q.k)&&!/strides/.test(q.t)?4:0))});
  if(half){d[5].push(L.easy(3,4,'shakeout + 4 strides'));d[6].push(L.race(w.pdrR))}
  else if(Lr>0)d[5].push(L.long(r5(Lr),finish(w)));
  for(const r of wr){
    const di=(pd(r.d).getDay()+6)%7,rs=L.race(r);
    if(di===6){d[5]=d[5].filter(s=>s.k!=='long');if(!d[5].some(isRun))d[5].push(L.easy(2.5,4,'shakeout + 4 strides'));d[6]=[rs]}
    else if(di===5){d[5]=d[5].filter(s=>s.k!=='long');d[5].push(rs)}
    else{d[di]=d[di].filter(s=>!isRun(s));d[di].unshift(rs)}
  }
  if(lm.A)d[1].push(A(lm.A));
  if(lm.B&&!d[3].some(s=>s.k==='race'))d[3].push(B(lm.B));
  if(!d[3].length)d[3].push({k:'rest',t:'No run',steps:['Thursdays stay run-free.']});
  if(!d[4].length)d[4].push({k:'cross',t:'Optional: 25 min bike or StairMaster',steps:['Easy, 3 of 10. Skip it if anything aches. It never makes up for a missed run.']});
  if(!d[6].length)d[6].push(REST);
  d.forEach(x=>{if(!x.length)x.push({k:'rest',t:'Rest',steps:['Dropped this week while volume is cut back. Walk if you want to move.']})});
  return d;
}

/* ================= grading + build ================= */
function grade(planned,wl,logged){
  if(!wl.length)return{s:'none',why:['Nothing logged, so it wasn\'t graded.']};
  const c=planned?logged/planned:1,why=[`${logged.toFixed(1)} of ${planned} planned miles (${Math.round(c*100)}%)`];
  const pain=wl.some(l=>l.pain);
  const er=wl.filter(l=>(l.k==='easy'||l.k==='long')&&effort(l)),ea=er.length?er.reduce((a,l)=>a+effort(l),0)/er.length:0;
  const rough=wl.filter(l=>l.feel==='rough').length;
  if(pain)why.push('Pain flagged');if(ea>5)why.push(`Easy runs averaged ${ea.toFixed(1)} of 10 effort${er.some(l=>!+l.rpe)?' (some estimated from heart rate)':''}`);if(rough>=2)why.push(`${rough} rough days`);
  return{s:pain||c<.7?'red':c<.9||ea>5||rough>=2?'yellow':'green',why,c};
}
function build(){
  HMX=hrMax();
  const F=fitness(),P=paces(F.V),L=lib(P),sk=skeleton();
  const runs=LOGS.filter(l=>RUNK.includes(l.k));
  const painRecent=runs.some(l=>{const g=dayDiff(pd(l.date),TODAY);return l.pain&&g>=0&&g<=7});
  let f=1,cap=null,hold=null;
  const weeks=sk.map(w=>{
    const end=addD(w.mon,6),isCur=w.mon<=TODAY&&TODAY<=end;
    let Wm=w.race?w.mi:w.mi*f;const why=[];
    if(!w.race&&cap!=null){cap=Math.max(cap,Math.round(w.mi*.6))}
    if(!w.race&&cap!=null&&Wm>cap){Wm=cap;why.push(`Capped at ${cap} mi based on what you ran last week`)}
    if(!w.race&&hold!=null&&Wm>hold){Wm=hold;why.push(`Held at ${hold} mi after last week's grade`)}
    if(f<.99&&!w.race)why.push(`Running at ${Math.round(f*100)}% of the written plan`);
    const pain=painRecent&&(isCur||(w.mon>TODAY&&w.mon<=addD(TODAY,7)));if(pain)why.push('Pain flagged: workout and long run eased');
    const days=assemble(w,Wm,w.long*Math.max(.75,Math.min(1,f)),L,pain);
    const planned=r5(days.flat().filter(isRun).reduce((a,s)=>a+s.mi,0));
    const wl=runs.filter(l=>{const d=pd(l.date);return d>=w.mon&&d<=end});
    const logged=wl.reduce((a,l)=>a+(+l.mi||0),0);
    let g=null;cap=null;hold=null;
    if(end<TODAY){g=grade(planned,wl,logged);if(g.s==='green')f=Math.min(1,f+.07);else if(g.s==='red')f=Math.max(.6,f*.85);else if(g.s==='yellow')hold=planned;if(wl.length)cap=Math.ceil(logged*1.15)+2}
    return{...w,end,isCur,days,planned,logged,wl,g,why,hasRace:days.flat().some(s=>s.k==='race')};
  });
  return{F,P,L,weeks,painRecent};
}


/* ================= race odds ================= */
// A model, not a promise. Race-day fitness = fitness now + the rest of your goal path's gain, scaled by how much
// of the plan you've actually run (last 6 graded weeks; 85% assumed until there are graded weeks).
// Spread widens with time to race and with fewer real tests (time trials, races).
const normCdf=x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989423*Math.exp(-x*x/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p};
function odds(pl){
  pl=pl||PL;const T=dayDiff(TODAY,pd(S.race));if(T<0||!pl)return null;
  const graded=pl.weeks.filter(w=>w.g&&w.g.s!=='none'&&w.planned>0).slice(-6);
  const comp=graded.length?Math.max(.4,Math.min(1.05,graded.reduce((a,w)=>a+w.logged,0)/graded.reduce((a,w)=>a+w.planned,0))):.85;
  const from=TODAY<pd(S.anchorD)?pd(S.anchorD):TODAY;
  const gain=Math.max(0,vReq(pd(S.race))-vReq(from));
  const tests=LOGS.filter(l=>(l.k==='tt'||l.k==='race')&&l.date>S.anchorD&&effort(l)>=8).length;
  const span=Math.max(1,dayDiff(pd(S.anchorD),pd(S.race)));
  const sd=Math.sqrt(.8**2+(2.2*Math.sqrt(T/span))**2+(tests<2?1:0)**2+(tests<1?.8:0)**2);
  const mu=pl.F.V+gain*comp;
  const p=t=>1-normCdf((vdot(42195,t)-mu)/sd);
  return{mu,sd,comp,graded:graded.length,tests,T,gain,
    goals:Object.entries(GOALS).map(([k,g])=>({k,l:g.l,t:g.t,p:p(g.t)})),
    median:predict(42195,mu),lo:predict(42195,mu+1.2816*sd),hi:predict(42195,mu-1.2816*sd)};
}
