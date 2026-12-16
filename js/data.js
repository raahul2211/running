// Data: travel chapter, places, per-run tidbits, feed, file import, export, storage, Strava connector.
/* ================= v3: travel ================= */
const TRIP=[
 {id:'phl',c:'Philadelphia',s:'2026-12-15',e:'2026-12-16',tz:0,run:'30 min easy before you pack. Shoes go in the bag first.',spot:'banks',img:'coat'},
 {id:'fly',c:'Flying out',s:'2026-12-17',e:'2026-12-18',tz:null,run:'No run. Walk the terminal, water every hour, calf raises in the aisle.',img:'nap',fly:true},
 {id:'kl',c:'Kuala Lumpur',s:'2026-12-19',e:'2026-12-25',tz:13,run:'KLCC Park has a soft jogging loop of about 1.3 km. Go before 7:30 am, it gets hot fast. Wedding days are off days.',spot:'klcc',img:'bandana'},
 {id:'han',c:'Hanoi',s:'2026-12-26',e:'2026-12-28',tz:12,run:'Hoan Kiem Lake is a short walk from Ma May St. One lap is about 1.75 km, and half the city exercises there at dawn.',spot:'hoankiem',img:'tree'},
 {id:'hl',c:'Ha Long Bay',s:'2026-12-29',e:'2026-12-29',tz:12,run:'On the boat. Rest day, deck stretches count.',img:'sit'},
 {id:'hoi',c:'Hoi An',s:'2026-12-30',e:'2026-12-31',tz:12,run:'Flat morning loops along the river, or the road out to An Bang Beach.',spot:'anbang',img:'park'},
 {id:'sgn',c:'Saigon',s:'2027-01-01',e:'2027-01-01',tz:12,run:'The Bach Dang riverfront is right outside Hotel Grand Saigon. Short and easy.',spot:'saigon',img:'selfie'},
 {id:'home',c:'Kuala Lumpur, then home',s:'2027-01-02',e:'2027-01-03',tz:13,run:'Travel days. A walk counts. The flight home isn\'t in your inbox yet, so the plan assumes you\'re back for Jan 4.',img:'nap',fly:true}
];
const tripAt=ds=>TRIP.find(t=>ds>=t.s&&ds<=t.e);

/* ================= v3: places ================= */
const PLACES=[
 ['artmuseum','Art Museum steps','Philly',39.9656,-75.1810],['boathouse','Boathouse Row','Philly',39.9692,-75.1874],['kelly','Kelly Drive','Philly',39.9850,-75.1990],['mlk','MLK Drive','Philly',39.9790,-75.1985],
 ['banks','Schuylkill Banks','Philly',39.9530,-75.1805],['pennpark','Penn Park','Philly',39.9495,-75.1865],['campus','Penn campus','Philly',39.9522,-75.1932],['clark','Clark Park','Philly',39.9485,-75.2100],
 ['ritt','Rittenhouse Square','Philly',39.9496,-75.1718],['lemon','Lemon Hill','Philly',39.9725,-75.1860],['wiss','Wissahickon','Philly',40.0550,-75.2190],['navy','Navy Yard','Philly',39.8930,-75.1760],
 ['pottruck','Pottruck treadmill','Philly',null,null],['klcc','KLCC Park','Kuala Lumpur',3.1550,101.7140],['perdana','Perdana Botanical Garden','Kuala Lumpur',3.1440,101.6850],
 ['hoankiem','Hoan Kiem Lake','Hanoi',21.0285,105.8522],['hoian','Hoi An riverside','Hoi An',15.8770,108.3270],['anbang','An Bang Beach','Hoi An',15.9140,108.3380],
 ['saigon','Bach Dang riverfront','Saigon',10.7740,106.7060],['taodan','Tao Dan Park','Saigon',10.7745,106.6920]
].map(p=>({id:p[0],n:p[1],city:p[2],lat:p[3],lng:p[4]}));
const hav=(a,b,c,d)=>{const R=6371e3,r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
function placeOf(l){
  if(l.place){const p=PLACES.find(x=>x.id===l.place);if(p)return p}
  if(l.lat==null||l.lng==null)return null;
  let best=null,bd=1e12;for(const p of PLACES){if(p.lat==null)continue;const d=hav(l.lat,l.lng,p.lat,p.lng);if(d<bd){bd=d;best=p}}
  if(bd<=2200)return best;
  const city=bd<40000?best.city:null;return{id:'new:'+(city||'x'),n:city?`Somewhere new in ${city}`:'Somewhere new',city:city||'Elsewhere'};
}

/* ================= v3: on-this-run tidbits ================= */
const EQ=[[95,'Philly to New York'],[140,'Philly to DC'],[305,'Philly to Pittsburgh'],[310,'Philly to Boston'],[760,'Philly to Chicago'],[1750,'Philly to Denver']];
const ord=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');
const hsh=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
let TID={};
function computeTid(src){
  const out={},runs=(src||LOGS).filter(l=>RUNK.includes(l.k)&&+l.mi>0).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.at||0)-(b.at||0));
  let cum=0,longest=0,best=Infinity,tr=0,n=0,topEl=0;const pc={};
  const P=PL?PL.P:paces(vdot(5000,1470));
  for(const l of runs){
    const mi=+l.mi;n++;const prev=cum;cum+=mi;const c=[];const pa=+l.sec?+l.sec/mi:null;
    for(const m of [50,100,150,200,250,300,400,500,600,750,1000,1250,1500,1750,2000])if(prev<m&&cum>=m){const eq=[...EQ].reverse().find(e=>e[0]<=cum);c.push([10,`The season odometer just passed ${m} mi.${eq?` That's farther than ${eq[1]}.`:''}`])}
    if(n>3&&mi>longest)c.push([9,`Longest run of the season so far, by ${(mi-longest).toFixed(1)} mi.`]);
    if(n>3&&pa&&mi>=3&&pa<best)c.push([8,`Fastest average pace of the season on a run of 3+ miles: ${pace(pa)}/mi.`]);
    const tp=tripAt(l.date);if(tp&&tp.tz)c.push([7,`${tp.c} is ${tp.tz} hours ahead of Philly. Back on Market St it was still yesterday.`]);
    const p=placeOf(l);if(p){pc[p.id]=(pc[p.id]||0)+1;const k=pc[p.id];if(k===1&&!String(p.id).startsWith('new:'))c.push([6,`First run at ${p.n}. New pin on the map.`]);else if([5,10,25,50,100].includes(k))c.push([6,`Run number ${k} at ${p.n}. That's a regular.`])}
    if(l.truffle){tr++;c.push([6,`Truffle's ${ord(tr)} run of the season. Head of motivation, on duty.`])}
    if(l.fade!=null&&+l.mi>=10)c.push([+l.fade<5?7:5,+l.fade<5?`Heart rate and pace stayed together: ${l.fade}% drift over ${l.mi} mi. That's a durable engine.`:`${l.fade}% drift in the second half. Slower start or earlier fuel next long run.`]);
    if(heatAdj(l)>.02&&pa)c.push([7,`Hot one: ${l.wx.t}°F with a ${l.wx.dp}°F dew point. That ${pace(pa)}/mi was worth about ${pace(pa/(1+heatAdj(l)))}/mi in cool air.`]);
    if(+l.elev>=300&&+l.elev>topEl)c.push([5,`${Math.round(+l.elev)} ft of climbing, ${(+l.elev/5280*100).toFixed(1)}% of the way to a Mile High.`]);
    const top=c.sort((a,b)=>b[0]-a[0])[0];
    if(top)out[l.id]=top[1];
    else{
      const nx=planRaces().filter(r=>r.d>l.date).sort((a,b)=>a.d<b.d?-1:1)[0];
      const opts=[`${mi} mi is ${Math.round(mi*17.6)} football fields, goal line to goal line.`,
        `About ${(mi*100/190).toFixed(1)} lattes of energy, at roughly 100 calories a mile.`,
        mi<10?`That's ${Math.round(mi*10)}% of Broad Street.`:`${Math.round(mi/26.2*100)}% of a marathon in one go.`,
        `Season total: ${cum.toFixed(1)} mi, ${(cum/26.2).toFixed(1)} marathons end to end.`,
        mi<8.4?`${Math.round(mi/8.4*100)}% of a Kelly and MLK Drive loop.`:`More than a full Kelly and MLK loop (about 8.4 mi).`];
      if(nx)opts.push(`${dayDiff(pd(l.date),pd(nx.d))} days to ${nx.n} after this one.`);
      if(pa&&(l.k==='easy'||l.k==='long'))opts.push(pa<P.E[0]-5?`Averaged ${pace(pa)}/mi, faster than the easy ceiling. The coach noticed.`:`Averaged ${pace(pa)}/mi, inside the easy zone. Exactly the job.`);
      out[l.id]=opts[hsh(l.id)%opts.length];
    }
    longest=Math.max(longest,mi);topEl=Math.max(topEl,+l.elev||0);if(pa&&mi>=3)best=Math.min(best,pa);
  }
  return out;
}

/* ================= v3: feed ================= */
let FEED=[];
function feedItems(){
  const out=[];
  const nx=allRaces().filter(r=>r.d&&r.d>=TISO&&r.st!=='skip'&&(r.st==='reg'||r.id==='philly')).sort((a,b)=>a.d<b.d?-1:1)[0];
  if(nx)out.push({ic:'⏱',t:`${dayDiff(TODAY,pd(nx.d))} days to ${nx.n}`,b:nx.st==='reg'?'Registered.':'The goal.'});
  const bs=race(RACES.find(r=>r.id==='bs'));
  if(bs.st==='lottery'&&TISO<'2027-02-14')out.push({ic:'BS',t:'Broad Street lottery',b:'Opened Feb 1 and closed Feb 13 last year. Watch for the 2027 dates.'});
  allRaces().filter(r=>r.st==='want'&&r.d&&r.d>=TISO).forEach(r=>out.push({ic:'＋',t:`Not registered yet: ${r.n}`,b:`${fd(pd(r.d),{month:'short',day:'numeric'})}. You marked it as planning to enter.`,url:r.url}));
  const db=(FEED||[]).filter(f=>f&&f.t).sort((a,b)=>(b.d||'')<(a.d||'')?-1:1).map(f=>({ic:f.ic||'✉',t:f.t,b:f.b||'',d:f.d}));
  let lb=null;try{lb=localStorage.getItem('r262_backup')}catch(e){}
  if(OWN.length>=5&&(!lb||dayDiff(pd(lb),TODAY)>14))out.push({ic:'💾',t:'Back up your log',b:lb?`Last backup ${fd(pd(lb),{month:'short',day:'numeric'})}. Log tab, Export, Full backup.`:'Effort scores and tags live in this browser. Log tab, Export, Full backup.'});
  return[...db,...out].slice(0,7);
}

/* ================= v3: import ================= */
function parseCSV(t){const rows=[];let row=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===','){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=c}if(f||row.length){row.push(f);rows.push(row)}return rows.filter(r=>r.some(x=>x.trim()))}
const num=v=>{const n=parseFloat(String(v??'').replace(/,/g,''));return isFinite(n)?n:null};
const rpeFrom=s=>{const m=String(s||'').match(/\b(?:effort|rpe)\s*[:=]?\s*(10|[1-9])\b/i)||String(s||'').match(/\be(10|[1-9])\b/i);return m?+m[1]:null};
function kindFrom(text,date,mi){
  const s=String(text||'').toLowerCase();
  if(/\brace\b|5k race|half marathon|marathon\b/.test(s)&&!/pace/.test(s))return'race';
  if(/time ?trial|\btt\b/.test(s))return'tt';if(/tempo|cruise|threshold/.test(s))return'tempo';if(/interval|repeat|\b\d+ ?x ?\d+/.test(s))return'intervals';
  if(/\bmp\b|marathon pace/.test(s))return'mp';if(/hill/.test(s))return'hills';if(/fartlek/.test(s))return'fartlek';if(/\blong\b/.test(s))return'long';
  const d=pd(date),w=PL.weeks.find(x=>x.mon<=d&&d<=x.end),p=w&&w.days[(d.getDay()+6)%7].find(isRun);
  if(p&&Math.abs(p.mi-mi)<=Math.max(1.5,p.mi*.3))return p.k;return mi>=9?'long':'easy';
}
function fromGarmin(rows,units){
  const h=rows[0].map(x=>x.trim()),ix=n=>h.findIndex(x=>x.toLowerCase()===n.toLowerCase()),out=[];
  const iT=ix('Activity Type'),iD=ix('Date'),iTi=ix('Title'),iDi=ix('Distance'),iTm=ix('Time')>=0?ix('Time'):ix('Moving Time'),iHR=ix('Avg HR'),iA=ix('Total Ascent');
  if(iD<0||iDi<0)return null;
  for(const r of rows.slice(1)){
    const type=iT>=0?r[iT]:'Running';if(!/run/i.test(type))continue;
    const date=String(r[iD]).slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
    let mi=num(r[iDi]);if(!mi)continue;if(units==='km')mi=mi/1.609344;
    const sec=ptime(String(r[iTm]||'').split('.')[0]);let el=num(r[iA]);if(el!=null&&units==='km')el*=3.28084;
    const title=iTi>=0?r[iTi]:'';
    out.push({date,mi:+mi.toFixed(2),sec:sec||null,hr:Math.round(num(r[iHR]))||null,elev:el,note:title.slice(0,80),rpe:rpeFrom(title),src:'garmin',_t:title});
  }return out;
}
function fromStrava(rows){
  const h=rows[0].map(x=>x.trim()),out=[];const all=n=>h.reduce((a,x,i)=>x===n?a.concat(i):a,[]);
  const iD=h.indexOf('Activity Date'),iN=h.indexOf('Activity Name'),iT=h.indexOf('Activity Type'),iDe=h.indexOf('Activity Description');
  const dist=all('Distance'),iMv=h.indexOf('Moving Time'),iEl=all('Elapsed Time'),iHR=h.indexOf('Average Heart Rate'),iG=h.indexOf('Elevation Gain'),iId=h.indexOf('Activity ID');
  if(iD<0||!dist.length)return null;
  for(const r of rows.slice(1)){
    if(iT>=0&&!/run/i.test(r[iT]))continue;
    const t=new Date(String(r[iD]).replace(/,(\s*\d{1,2}:)/,'$1')+' UTC');if(isNaN(t))continue;
    const date=iso(t);
    let m=null;for(const i of dist.slice().reverse()){const v=num(r[i]);if(v!=null&&v>0){m=v;break}}if(!m)continue;
    const meters=dist.length>1&&num(r[dist[dist.length-1]])>100?num(r[dist[dist.length-1]]):m*1000;
    const sec=num(r[iMv])||num(r[iEl[iEl.length-1]]);const text=(r[iN]||'')+' '+(iDe>=0?r[iDe]:'');
    out.push({date,mi:+(meters/MI).toFixed(2),sec:sec?Math.round(sec):null,hr:Math.round(num(r[iHR]))||null,elev:num(r[iG])!=null?num(r[iG])*3.28084:null,note:String(r[iN]||'').slice(0,80),rpe:rpeFrom(text),src:'strava',stravaId:iId>=0?String(r[iId]):undefined,_t:text});
  }return out;
}
function encPoly(pts){let o='',pl=0,pg=0;const enc=v=>{v=v<0?~(v<<1):v<<1;let s='';while(v>=0x20){s+=String.fromCharCode((0x20|(v&0x1f))+63);v>>=5}return s+String.fromCharCode(v+63)};for(const [la,lg] of pts){const a=Math.round(la*1e5),b=Math.round(lg*1e5);o+=enc(a-pl)+enc(b-pg);pl=a;pg=b}return o}
function fromGPX(text){
  const doc=new DOMParser().parseFromString(text,'application/xml');const pts=[...doc.getElementsByTagName('trkpt')];if(pts.length<2)return null;
  let d=0,el=0,prevE=null,hrs=[];const P=pts.map(p=>{const e=p.getElementsByTagName('ele')[0],t=p.getElementsByTagName('time')[0];const hr=[...p.getElementsByTagName('*')].find(x=>/(^|:)hr$/i.test(x.tagName));if(hr)hrs.push(+hr.textContent);return{la:+p.getAttribute('lat'),lg:+p.getAttribute('lon'),e:e?+e.textContent:null,t:t?Date.parse(t.textContent):null}});
  for(let i=1;i<P.length;i++){d+=hav(P[i-1].la,P[i-1].lg,P[i].la,P[i].lg);}
  for(const p of P){if(p.e==null)continue;if(prevE==null){prevE=p.e;continue}const df=p.e-prevE;if(df>1.5){el+=df;prevE=p.e}else if(df<-1.5)prevE=p.e}
  const t0=P.find(p=>p.t),t1=[...P].reverse().find(p=>p.t);const sec=t0&&t1?Math.round((t1.t-t0.t)/1000):null;
  const step=Math.max(1,Math.floor(P.length/300)),poly=encPoly(P.filter((_,i)=>i%step===0||i===P.length-1).map(p=>[p.la,p.lg]));
  const name=(doc.getElementsByTagName('name')[0]||{}).textContent||'';
  const date=t0?iso(new Date(t0.t)):TISO;
  let shape=null;try{const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+hav(P[i-1].la,P[i-1].lg,P[i].la,P[i].lg));const o=P[0],kx=111320*Math.cos(o.la*Math.PI/180),stp=Math.max(1,d/119);let nx=0,last=null;shape=[];
    P.forEach((p,i)=>{if(cum[i]>=nx){let pc=null;if(last!=null&&p.t&&P[last].t&&cum[i]>cum[last])pc=Math.round(((p.t-P[last].t)/1000)/((cum[i]-cum[last])/MI));if(pc&&(pc<180||pc>1800))pc=null;shape.push([Math.round((p.lg-o.lg)*kx),Math.round((p.la-o.la)*110540),pc]);last=i;nx+=stp}});if(shape.length<10)shape=null}catch(e){shape=null}
  return[{date,mi:+(d/MI).toFixed(2),sec,hr:hrs.length?Math.round(hrs.reduce((a,b)=>a+b,0)/hrs.length):null,elev:Math.round(el*3.28084),poly,shape,lat:+P[0].la.toFixed(4),lng:+P[0].lg.toFixed(4),note:name.slice(0,80),rpe:rpeFrom(name),src:'gpx',_t:name}];
}
async function importFiles(files){
  const msg=$('impmsg'),from=$('impfrom').value,units=$('impunits')?$('impunits').value:'mi';let got=[],bad=[];
  for(const f of files){
    try{const t=await f.text();let r=null;
      if(/\.gpx$/i.test(f.name)||/<gpx[\s>]/.test(t.slice(0,500)))r=fromGPX(t);
      else if(/\.json$/i.test(f.name)){const j=JSON.parse(t);if(j&&Array.isArray(j.logs)){await putMany(j.logs.map(l=>({...l})),true);if(j.settings){S={...DEF,...j.settings};fillSettings();await saveS()}toast('Backup restored.','armsup');continue}}
      else{const rows=parseCSV(t);if(rows.length>1){const h=rows[0].join('|');r=/Activity Date/.test(h)?fromStrava(rows):fromGarmin(rows,units)}}
      if(r)got=got.concat(r);else bad.push(f.name)}catch(e){bad.push(f.name)}
  }
  got=got.filter(a=>a.date>=from&&a.mi>0);
  let add=0,merged=0;const batch=[];
  for(const a of got){
    const k=kindFrom(a._t,a.date,a.mi);delete a._t;
    const ex=OWN.concat(batch).find(l=>l.date===a.date&&RUNK.includes(l.k)&&Math.abs((+l.mi||0)-a.mi)<.35);
    if(ex){const o={...ex};for(const key of ['sec','hr','elev','poly','shape','lat','lng','stravaId'])if(o[key]==null&&a[key]!=null)o[key]=a[key];if(o.rpe==null&&a.rpe)o.rpe=a.rpe;if(JSON.stringify(o)!==JSON.stringify(ex)){if(batch.includes(ex))Object.assign(ex,o);else batch.push(o);merged++}continue}
    batch.push({...a,k,id:'i'+hsh(a.date+a.mi+(a.sec||'')+a.src).toString(36)});add++;
  }
  if(batch.length)await putMany(batch);
  const noE=batch.filter(l=>!l.rpe).length;
  msg.innerHTML=`${got.length?`Read ${got.length} run${got.length>1?'s':''}: <b>${add} new, ${merged} updated</b>.`:'No runs found in that file.'}${noE?` ${noE} without an effort score: add one in Log so the coach can grade them.`:''}${bad.length?` Couldn't read ${esc(bad.join(', '))}.`:''}`;
  if(add||merged)toast(`Imported ${add} run${add===1?'':'s'}. Plan recalculated.`,'armsup');
}

/* ================= v3: export ================= */
async function saveFile(name,mime,data){
  const blob=data instanceof Blob?data:new Blob([data],{type:mime});
  try{if(window.claude&&typeof window.claude.use==='function'){const d=await window.claude.use('downloads');if(d&&typeof d.save==='function'){await d.save({filename:name,data:blob});return true}}}catch(e){}
  try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);return true}catch(e){return false}
}
const csvq=v=>{const s=v==null?'':String(v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function runsCSV(list){
  const H=['date','type','miles','time','pace_per_mi','work_pace','avg_hr','effort','feel','pain','place','with_truffle','elev_ft','source','note','on_this_run'];
  const rows=list.filter(l=>l.k!=='strength').sort((a,b)=>a.date<b.date?-1:1).map(l=>{const p=placeOf(l);return[l.date,LBL[l.k]||l.k,l.mi||'',+l.sec?ttime(+l.sec):'',+l.sec&&+l.mi?pace(+l.sec/+l.mi):'',+l.wp?pace(+l.wp):'',l.hr||'',l.rpe||'',l.feel||'',l.pain?'yes':'',p?p.n:'',l.truffle?'yes':'',l.elev?Math.round(l.elev):'',l.src||'manual',l.note||'',TID[l.id]||'']});
  return[H,...rows].map(r=>r.map(csvq).join(',')).join('\n');
}
function planICS(){
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Road to 26.2//EN','CALSCALE:GREGORIAN'];const st=iso(new Date()).replace(/-/g,'')+'T000000Z';
  PL.weeks.forEach(w=>w.days.forEach((ss,di)=>{const d=addD(w.mon,di);if(d<TODAY)return;const r=ss.filter(s=>isRun(s)||s.k==='strength');if(!r.length)return;const ds=iso(d).replace(/-/g,''),nd=iso(addD(d,1)).replace(/-/g,'');
    const sum=r.map(s=>s.t).join(' + ').replace(/[,;]/g,'\\$&');const desc=r.map(s=>(s.steps||[]).join(' ')).join(' ').replace(/[,;\\]/g,'\\$&').slice(0,900);
    L.push('BEGIN:VEVENT',`UID:r262-${ds}@road`,`DTSTAMP:${st}`,`DTSTART;VALUE=DATE:${ds}`,`DTEND;VALUE=DATE:${nd}`,`SUMMARY:${sum}`,`DESCRIPTION:${desc}`,'END:VEVENT')}));
  L.push('END:VCALENDAR');return L.join('\r\n');
}
async function exportChapter(id){
  const c=chapters().find(x=>x.id===id);if(!c)return;const runs=chapterRuns(c);
  await saveFile(`road-to-26-${c.n.toLowerCase().replace(/[^a-z0-9]+/g,'-')}${DEMO?'-demo':''}.csv`,'text/csv',runsCSV(runs));toast('Chapter exported.','medal');
}

/* ================= storage ================= */
async function putLog(o){
  o.id=o.id||('r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));o.at=Date.now();
  OWN=OWN.filter(l=>l.id!==o.id).concat(o);saveLocal();render();
  if(db){try{await db.doc('runs/'+o.id).set(o)}catch(err){toast('Saved on this device only. Cloud save failed.')}}
}
async function putMany(arr){const t=Date.now();arr.forEach((o,i)=>{o.id=o.id||('r'+t.toString(36)+i);o.at=o.at||t+i;OWN=OWN.filter(l=>l.id!==o.id).concat(o)});saveLocal();render();if(db){for(const o of arr){try{await db.doc('runs/'+o.id).set(o)}catch(e){}}}}
async function delLog(id){OWN=OWN.filter(l=>l.id!==id);saveLocal();render();if(db){try{await db.doc('runs/'+id).delete()}catch(err){toast('Couldn\'t delete from the cloud.')}}}
async function saveS(msg){saveLocal();render();if(msg)toast(msg);if(db){try{await db.doc('config/settings').set(S)}catch(err){toast('Saved on this device only.')}}}
function fillSettings(){$('sStart').value=S.start;$('sRace').value=S.race;$('sName').value=S.raceName;$('sPR').value=S.pr||'';$('sAT').value=S.anchorT;$('sAD').value=S.anchorD;$('sPeak').value=S.peak||'';$('sMaxHR').value=S.maxhr||''}
$('sf').addEventListener('submit',e=>{
  e.preventDefault();
  const pr=$('sPR').value.trim(),at=$('sAT').value.trim(),pk=$('sPeak').value.trim(),mh=$('sMaxHR').value.trim();
  if(mh&&!(+mh>=150&&+mh<=225)){toast('Max heart rate between 150 and 225, or leave blank.');return}
  if(pr&&!(ptime(pr)>7200)){toast('PR should look like 3:42:00.');return}
  if(!(ptime(at)>600)){toast('5K should look like 30:33.');return}
  if(pk&&!(+pk>=30&&+pk<=80)){toast('Peak miles between 30 and 80, or leave blank.');return}
  const st=$('sStart').value,rc=$('sRace').value;
  if(!st||!rc||(pd(rc)-pd(st))/6048e5<18){toast('Leave at least 18 weeks between start and race.');return}
  S={...S,start:st,race:rc,raceName:$('sName').value.trim()||'Marathon',pr,anchorT:at,anchorD:$('sAD').value||S.anchorD,peak:pk,maxhr:mh};
  selW=null;saveS('Settings saved.');
});

/* ================= Strava ================= */
async function syncStrava(){
  const st=$('syncs');st.textContent='Connecting to Strava...';
  let m=null;try{m=window.claude&&window.claude.use?await window.claude.use('mcp'):null}catch(e){}
  if(!m){st.textContent='The Strava connector isn\'t on this account. It needs a Strava subscription; the file import above does the same job.';return}
  try{
    let res;
    if(typeof m.callTool==='function')res=await m.callTool('Strava','list_activities',{});
    else{const sv=await m.server('Strava');res=await sv.list_activities({})}
    let p=res&&('payload' in res)?res.payload:res;
    if(typeof p==='string'){try{p=JSON.parse(p)}catch(e){}}
    const arr=Array.isArray(p)?p:p&&(p.activities||p.data||p.items||p.results)||[];
    let add=0,merged=0;
    for(const a of arr){
      const type=String(a.sport_type||a.type||'');if(!/run/i.test(type))continue;
      const date=String(a.start_date_local||a.start_date||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
      const mi=Math.round((+a.distance||0)/MI*100)/100;if(!mi)continue;
      const sid=String(a.id||''),poly=(a.map&&(a.map.summary_polyline||a.map.polyline))||a.summary_polyline||null;
      const sec=+a.moving_time||+a.elapsed_time||null,hr=Math.round(+a.average_heartrate)||null;
      const ex=LOGS.find(l=>l.stravaId===sid)||LOGS.find(l=>l.date===date&&!l.stravaId&&RUNK.includes(l.k)&&Math.abs((+l.mi||0)-mi)<.4);
      if(ex){const o={...ex,stravaId:sid,poly:ex.poly||poly,hr:ex.hr||hr,sec:ex.sec||sec};if(JSON.stringify(o)!==JSON.stringify(ex)){await putLog(o);merged++}continue}
      const d=pd(date),w=PL.weeks.find(x=>x.mon<=d&&d<=x.end),ps=w&&w.days[(d.getDay()+6)%7].find(isRun);
      const k=/race/i.test(String(a.workout_type))||String(a.workout_type)==='1'?'race':ps?ps.k:mi>=9?'long':'easy';
      await putLog({date,k,mi,sec,hr,rpe:null,src:'strava',stravaId:sid,poly,note:String(a.name||'').slice(0,80)});add++;
    }
    st.textContent=`Synced: ${add} new run${add===1?'':'s'}, ${merged} updated. Strava runs come in without an effort score: tap Edit to add one so the coach can grade them.`;
    if(add||merged)toast('Strava synced.','armsup');
  }catch(e){const c=e&&(e.code||e.message)||'error';st.textContent=`Strava sync didn't work (${String(c).slice(0,80)}). If Strava isn't connected to your Claude account, connect it and try again.`}
}
$('sync').onclick=syncStrava;

