/* ===== Whitetail hunt score (research-based) =====
   Whitetail scoring depends on what you're after: does for meat, any deer, or a mature buck.
   Each target has its own weights (CONFIG.targets). The moon is a small tie-breaker you can
   turn up or down. The research behind every number is in SCORE_RESEARCH.md.
   Other species (turkey, hogs, ducks) keep their simpler scores from CONFIG.species. */

/* ---------- Rut calendar from the hunter's own mean conception (breeding) date ---------- */
const Rut = {
  // S.rutDate is "MM-DD" (no year: breeding dates don't move year to year for an area).
  set(){ return /^\d{2}-\d{2}$/.test(S.rutDate||''); },
  // Days from the nearest breeding date to time t (negative = before it). null if not set.
  days(t){ if (!this.set()) return null;
    const [m,d]=S.rutDate.split('-').map(Number), y=new Date(t).getFullYear();
    let best=null; for (const yy of [y-1,y,y+1]){ const c=new Date(yy,m-1,d,12).getTime(), n=(t-c)/DAY; if (best==null||Math.abs(n)<Math.abs(best)) best=n; }
    return best; },
  label(){ if (!this.set()) return ''; const [m,d]=S.rutDate.split('-').map(Number); return new Date(2001,m-1,d).toLocaleDateString([], {month:'long',day:'numeric'}); },
  // Phases, in days from the breeding date. Hunter-observable rut activity peaks about
  // two weeks before the mean conception date (MDWFP).
  PHASES:[
    {id:'early', a:-999, b:-35, name:'Early season'},
    {id:'pre',   a:-35,  b:-21, name:'Pre-rut'},
    {id:'seek',  a:-21,  b:0,   name:'Seeking and chasing (peak rut activity)'},
    {id:'lock',  a:0,    b:10,  name:'Breeding (lockdown)'},
    {id:'post',  a:10,   b:35,  name:'Post-rut'},
    {id:'late',  a:35,   b:999, name:'Late season'}],
  phase(t){ const n=this.days(t); if (n==null) return null; return {...this.PHASES.find(p=>n>=p.a&&n<p.b), n}; },
  // Buck daytime activity through the rut (0..1). Piecewise-linear.
  buckCurve(n){ const P=[[-60,.2],[-35,.35],[-21,.75],[-14,1],[0,1],[3,.65],[10,.55],[21,.55],[28,.7],[35,.45],[60,.3]];
    if (n<=P[0][0]) return P[0][1]; if (n>=P[P.length-1][0]) return P[P.length-1][1];
    for (let i=1;i<P.length;i++) if (n<=P[i][0]){ const [x0,y0]=P[i-1],[x1,y1]=P[i]; return y0+(y1-y0)*(n-x0)/(x1-x0); } },
  // Does move more right around their own conception (about half make short trips out of
  // their home range, Auburn). A smaller, tighter bump.
  doeCurve(n){ const a=Math.abs(n); return a<=5?1:a>=21?.4:1-.6*(a-5)/16; }
};

/* The "Rutting Moon" (Alsheimer and Laroche): the second full moon after the autumn equinox.
   Shown for believers next to the biological calendar. Not used in the score. */
function ruttingMoon(year){
  let t=new Date(year,8,22,12).getTime(), found=0, prev=Astro.illum(t).phase;
  for (let i=1;i<90;i++){ const tt=t+i*DAY, p=Astro.illum(tt).phase;
    if (prev<.5 && p>=.5){ found++; if (found===2){ // refine to the nearest day
      const a=Math.abs(Astro.illum(tt-DAY).phase-.5), b=Math.abs(p-.5); return b<=a?tt:tt-DAY; } }
    prev=p; }
  return null;
}

/* ---------- Normal high temperature for the date ----------
   NOAA's 1991-2020 U.S. Climate Normals (public domain), bundled in data/normals as 2-degree tiles
   of weather stations with 12 monthly normal highs. Treeline blends the 3 nearest stations and
   smooths between months to get a normal high for every day of the year. */
const Normals = (() => {
  const KEY=KEYP+'normals2';
  let n=null; try{ n=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){}
  const near=()=>n && Math.abs(n.lat-S.location.lat)<.15 && Math.abs(n.lon-S.location.lon)<.15;
  const doy=t=>{ const d=new Date(t), s=new Date(d.getFullYear(),0,1); return Math.min(365,Math.floor((d-s)/DAY)); };
  const km=(a,b,c,d)=>{ const R=6371, x=(d-b)*Math.PI/180*Math.cos((a+c)/2*Math.PI/180), y=(c-a)*Math.PI/180; return R*Math.hypot(x,y); };
  // Monthly values sit at mid-month; days in between are smoothed with a cosine blend.
  const daily=m=>{ const mid=[15,45,74,105,135,166,196,227,258,288,319,349], out=[];
    for (let d=0; d<366; d++){ let i=mid.findIndex(x=>x>d); if (i<0) i=12; const i0=(i+11)%12, i1=i%12;
      const d0=i===0?mid[11]-365:mid[i0], d1=i===12?mid[0]+365:mid[i1], f=(d-d0)/(d1-d0), w=(1-Math.cos(f*Math.PI))/2;
      out.push(Math.round((m[i0]*(1-w)+m[i1]*w)*10)/10); }
    return out; };
  async function load(){
    if (near() && Date.now()-n.at<365*DAY) return;
    try{ const {lat,lon}=S.location, ta=Math.floor(lat/2)*2, to=Math.floor(lon/2)*2, st=[];
      for (const da of [-2,0,2]) for (const dob of [-2,0,2]){
        try{ const r=await fetch(`data/normals/${ta+da}_${to+dob}.json`); if (r.ok) st.push(...await r.json()); }catch(e){} }
      const best=st.map(s=>({s,d:km(lat,lon,s[0],s[1])})).sort((a,b)=>a.d-b.d).slice(0,3).filter(x=>x.d<150);
      if (!best.length) return;
      const w=best.map(x=>1/Math.max(1,x.d)**2), W=w.reduce((a,b)=>a+b,0);
      const m=[...Array(12)].map((_,i)=>best.reduce((a,x,j)=>a+x.s[2][i]*w[j],0)/W);
      n={lat,lon,at:Date.now(),km:Math.round(best[0].d),hi:daily(m)};
      try{ localStorage.setItem(KEY,JSON.stringify(n)); }catch(e){}
    }catch(e){}
  }
  return {load, hi:t=>near()?n.hi[doy(t)]:null, km:()=>near()?n.km:null};
})();
// Forecast high for the day that starts at d0 (memoized per load).
const dayHigh = (() => { let key='', m={}; return d0=>{ const k=Weather.updated+'|'+Weather.status; if (k!==key){ key=k; m={}; }
  if (!(d0 in m)){ const H=Weather.range(d0,d0+DAY).filter(x=>x.temp!=null); m[d0]=H.length>=18?Math.max(...H.map(x=>x.temp)):null; } return m[d0]; }; })();

/* During peak rut activity, bucks cruise at midday too, so midday isn't a lull for buck hunters. */
const baseLight=Factors.light;
Factors.light=function(c,sp){ const r=baseLight(c,sp);
  if (sp.whitetail && sp.target!=='doe' && r.v>0 && r.v<.6){ const ph=Rut.phase(c.t); if (ph&&ph.id==='seek') return {v:.6, why:'Midday during peak rut activity: bucks cruise all day'}; }
  return r; };
/* ---------- Whitetail factors. Each returns v (0..1), why (plain English), and an evidence grade. ---------- */
Object.assign(Factors, {
  rut(c,sp){ const ph=Rut.phase(c.t);
    if (!ph) return {v:.5, why:'Set your area\'s breeding date in Setup to use this', grade:'Strong'};
    const n=Math.round(ph.n), when=n<0?`${-n} days before your breeding date`:n>0?`${n} days after your breeding date`:'your breeding date';
    if (sp.target==='doe'){ const v=Rut.doeCurve(ph.n);
      return {v, why: v>=.9?`Does near breeding wander more (${when})`:v>=.6?`Close to the doe breeding window (${when})`:`Outside the doe breeding window (${when})`, grade:'Moderate'}; }
    const v=Rut.buckCurve(ph.n), W={early:'Early season: bucks on food and bed patterns',pre:'Pre-rut: scrapes and rubs, buck daylight movement rising',seek:'Peak rut activity: bucks cruising in daylight',lock:'Lockdown: many bucks are with does',post:ph.n>=24&&ph.n<=32?'Second rut: unbred does cycle again':'Post-rut: bucks resting and feeding',late:'Late season: bucks recovering on food'};
    return {v, why:`${W[ph.id]} (${when})`, grade:'Strong'}; },
  season(c,sp){ const n=Rut.days(c.t);
    if (n==null) return {v:.6, why:'Set your area\'s breeding date in Setup to use this', grade:'Moderate'};
    if (n<-40) return {v:1, why:'Early season: unpressured deer, and adult does stand out from small fawns', grade:'Moderate'};
    if (n<-21) return {v:.75, why:'Before the rut: does still on steady food patterns', grade:'Moderate'};
    if (n<21)  return {v:.5, why:'Rut: bucks push does around, so doe patterns get less predictable', grade:'Moderate'};
    if (n<45)  return {v:.75, why:'After the rut: does settling back onto food', grade:'Moderate'};
    return {v:.95, why:'Late season: food-focused does, and cold weather is easy on the meat', grade:'Moderate'}; },
  temp(c,sp){
    const hi=sp.whitetail&&c.day?dayHigh(c.day.d0):null, nh=hi!=null?Normals.hi(c.day.d0+12*HOUR):null;
    let r;
    if (hi!=null && nh!=null){ const d=hi-nh, a=Math.round(Math.abs(d));
      r = d<=-10?{v:1,why:`Today's high is ${a}° below normal`}:d<=-4?{v:.85,why:`Today's high is ${a}° below normal`}:d<4?{v:.6,why:'Today\'s high is about normal'}:d<10?{v:.4,why:`Today's high is ${a}° above normal`}:{v:.2,why:`Today's high is ${a}° above normal`}; }
    else { const d=c.tDelta;
      r = d==null?{v:.55,why:'No temperature trend'}:d<=-8?{v:1,why:'Much colder than yesterday'}:d<=-3?{v:.85,why:'Cooler than yesterday'}:d<3?{v:.6,why:'About the same as yesterday'}:d<8?{v:.4,why:'Warmer than yesterday'}:{v:.25,why:'Much warmer than yesterday'}; }
    if (sp.whitetail && c.temp!=null && c.temp>=80 && r.v>.2) r={v:.2, why:`${Math.round(c.temp)}°F: deer wait for dark when it's hot`};
    else if (sp.whitetail && c.temp!=null && c.temp>=72 && r.v>.45) r={v:.45, why:`${Math.round(c.temp)}°F: warm for daytime movement`};
    return {...r, grade:'Moderate'}; },
  hpress(c,sp){
    const d=new Date(c.t), wd=d.getDay(), m=d.getMonth(), dd=d.getDate();
    const thanks = m===10 && wd>=4 && wd<=5 && (wd===4?dd>=22&&dd<=28:dd>=23&&dd<=29);   // Thanksgiving and the Friday after
    const xmas = (m===11 && dd>=24) || (m===0 && dd<=1);
    const WD=[[.35,'Sunday: the most-pressured day in the studies'],[.55,'Monday: deer still wary after the weekend'],[.75,'Tuesday: deer settling after the weekend'],[.9,'Wednesday: weekend pressure has mostly worn off'],[1,'Thursday: low hunting pressure'],[1,'Friday: low hunting pressure before the weekend'],[.5,'Saturday: weekend hunting pressure']];
    let [wv,why]=thanks||xmas?[.45,'Holiday: lots of hunters in the woods']:WD[wd];
    // Your own pressure: how long since you last sat (any stand) before this time.
    const last=S.log.filter(e=>e.t<c.t-6*HOUR).reduce((a,e)=>Math.max(a,e.t),0), ago=last?(c.t-last)/DAY:null;
    let rv=1; if (ago!=null){ rv=ago<1.5?.35:ago<2.5?.55:ago<4.5?.8:1; if (rv<1) why+=`. You sat ${Math.max(1,Math.round(ago))} day${Math.round(ago)>1?'s':''} ago: bucks avoid hunted spots for 3–5 days`; }
    const k=sp.target==='buck'?.45:.25;
    return {v:(1-k)*wv+k*rv, why, grade:'Moderate'}; }
});
const FACTOR_GRADE={light:'Strong',rut:'Strong',season:'Moderate',temp:'Moderate',hpress:'Moderate',wind:'Weak',rain:'Weak',pressure:'Weak',solunar:'Folk'};
Object.assign(FACTOR_LABELS,{temp:'Temperature',rut:'Rut phase',season:'Season timing',hpress:'Hunting pressure',solunar:'Moon (solunar)',pressure:'Barometer'});

/* ---------- Calibration: after about 15 sits, nudge the weights toward what your journal shows ---------- */
const Calib = {
  MIN:15,
  seenFor(e,tg=S.deerTarget){ return tg==='doe'?(+e.does||0):tg==='buck'?(+e.bucks||0):Screens.journal.seen(e); },
  // Returns {n, mult:{k:x}} or null if there aren't enough sits with factor data yet.
  compute(){ const L=S.log.filter(e=>e.fx); if (L.length<this.MIN) return {n:L.length, mult:null};
    const ys=L.map(e=>this.seenFor(e)), my=ys.reduce((a,b)=>a+b,0)/ys.length, vy=ys.reduce((a,y)=>a+(y-my)**2,0);
    const mult={}; if (vy===0) return {n:L.length, mult:null};
    for (const k of Object.keys(L[0].fx)){ const xs=L.map(e=>e.fx[k]??.5), mx=xs.reduce((a,b)=>a+b,0)/xs.length, vx=xs.reduce((a,x)=>a+(x-mx)**2,0);
      if (vx<1e-3) continue; const r=xs.reduce((a,x,i)=>a+(x-mx)*(ys[i]-my),0)/Math.sqrt(vx*vy);
      // Shrink toward no change with few sits; never more than ±30%.
      const shrink=Math.min(1,(L.length-this.MIN+5)/30); mult[k]=Math.max(.7,Math.min(1.3,1+.6*r*shrink)); }
    return {n:L.length, mult}; }
};

/* ---------- The score spec for the current settings ---------- */
function huntSpec(){
  const sp=CONFIG.species[S.species]||CONFIG.species.deer; if (S.species!=='deer') return sp;
  const tg=CONFIG.targets[S.deerTarget]?S.deerTarget:'doe', T=CONFIG.targets[tg], m=Math.max(0,Math.min(15,+S.moonW||0))/100;
  const key=[tg,m,S.calib!==false,S.log.length].join('|');
  if (huntSpec.k===key) return huntSpec.v;
  let w={}; for (const k in T.w) w[k]=T.w[k]/100*(1-m); if (m>0) w.solunar=m;
  const C=S.calib!==false?Calib.compute():null;
  if (C&&C.mult){ for (const k in w) if (C.mult[k]) w[k]*=C.mult[k]; const s=Object.values(w).reduce((a,b)=>a+b,0); for (const k in w) w[k]/=s; }
  huntSpec.k=key; huntSpec.v={...sp, label:`Whitetail · ${T.label}`, w, target:tg, whitetail:true, calibrated:!!(C&&C.mult)};
  return huntSpec.v;
}

/* ---------- Season plan and the solunar panel (shown on the Forecast screen) ---------- */
const SeasonGuide = {
  TIPS:{
    doe:{
      early:['This is the best doe window: deer haven\'t been pressured for a year, and adult does are easy to tell from small fawns.','Hunt food: acorns as they drop, food plots, and crop edges in the evening.','Shoot early and you have the whole season to fill the freezer.'],
      pre:['Does are still on steady food patterns. Evening food sits stay strong.','Bucks start pushing into doe areas, so a doe sit can turn up a buck too.'],
      seek:['Bucks chase does around, so doe patterns get less predictable.','Does near their own breeding date make short trips outside their home range.','Funnels between bedding and food still work.'],
      lock:['Many does are tended by a buck and stay tucked away.','Unbothered family groups on food are your best bet.'],
      post:['Does settle back onto food as the rut fades.','About 28 days after breeding, unbred does cycle again, so expect a little more buck traffic.'],
      late:['Food is everything now. Find the best remaining food and hunt it in the afternoon.','Cold weather is easy on the meat, and feeding patterns are easier to read.','Watch the cold snaps: they push deer to feed in daylight.']},
    buck:{
      early:['Bucks are on food and bed patterns, often in bachelor groups. Daylight sightings come mostly at last light.','Keep pressure low. A buck that hasn\'t been bumped is the easiest to pattern.'],
      pre:['Rubs and scrapes show up. Buck daylight movement starts rising.','Hunt between bedding and doe feeding areas.'],
      seek:['This is the window: bucks cruise in daylight and cover ground looking for does.','All-day sits pay off now. Midday can be as good as dawn and dusk.','In MSU\'s Mississippi collar work, bucks moved more in daylight during the rut and roughly doubled how far they traveled each day.'],
      lock:['Many bucks are holed up with a doe. Daylight sightings dip.','Hunt thick cover near doe bedding.'],
      post:['Bucks rest and feed to recover.','About 28 days after breeding, unbred does cycle again and some bucks start cruising again.'],
      late:['Bucks are worn down and food-focused. Hunt the best food on cold afternoons.','Keep your stands rested. Mature bucks shift to night quickly when pressured.']}},
  GOAL:{
    doe:['Hunt food sources in the afternoon and evening.','Go early (unpressured deer, adults easy to pick out) and late (cold weather, defined feeding).','More sits matter more than perfect timing: does follow food more than the calendar.'],
    any:['The rut ramp (about 3 weeks before your breeding date) gives the most daylight movement for any deer.','Early season food sits are the easiest overall.','Pressure works against everyone, so rest your stands.'],
    buck:['Plan your best days around the 3 weeks before your breeding date.','Rest each stand 3–5 days after you hunt it: GPS-collared bucks avoided hunted stands for days.','Low pressure all season matters more than any one day. Weekday sits beat weekend sits.']},
  card(){
    if (S.species!=='deer') return '';
    const sp=huntSpec(), tg=sp.target, ph=Rut.phase(Date.now()+UIx.dayOff*DAY), tips=this.TIPS[tg==='any'?'buck':tg];
    const chip=(k,l)=>`<button class="${tg===k?'on':''}" data-tg="${k}">${l}</button>`;
    return `<div class="card" id="seasoncard"><div class="hd"><h3>${ic('target')} Your season plan</h3>${q('target')}</div>
      <div class="seg seg3" style="margin:8px 0 10px">${chip('doe','Does')}${chip('any','Any deer')}${chip('buck','Mature buck')}</div>
      ${ph?`<div class="callout small"><b>${esc(ph.name)}</b> · ${ph.n<0?`${Math.round(-ph.n)} days before`:`${Math.round(ph.n)} days after`} your breeding date (${esc(Rut.label())})</div>
        <ul class="small" style="padding-left:20px;margin:8px 0">${(tg==='any'?[...this.TIPS.doe[ph.id].slice(0,1),...this.TIPS.buck[ph.id].slice(0,2)]:tips[ph.id]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`
        :`<div class="callout small"><b>Set your area's breeding date</b> so Treeline can follow your local rut. Mississippi dates differ by more than a month from one region to another.<button class="brass" data-setrut style="width:100%;margin-top:10px">Set my breeding date</button></div>`}
      <details style="margin-top:6px"><summary class="small"><b>How to plan the whole season</b></summary>
        <ul class="small" style="padding-left:20px;margin:8px 0">${this.GOAL[tg].map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>
      ${this.rutStrip()}
      ${(()=>{ const act=(S.foods||[]).filter(f=>Foods.active(f,Date.now())); return act.length?`<p class="small" style="margin:8px 0 0">${ic('tree',14)} Producing now: ${act.map(f=>`<b>${esc(f.name)}</b> (${esc(Foods.statusAt(f,Date.now()).toLowerCase())})`).join(', ')}</p>`:(tg!=='buck'&&(S.foods||[]).length===0?'<p class="tiny muted" style="margin:8px 0 0">Tip: mark food sources on the Stands map and update them as they start producing.</p>':''); })()}
      ${Rut.set()?`<button class="ghost tiny" data-setrut style="margin-top:8px;min-height:34px;padding:0 12px">Change breeding date or settings</button>`:''}
      ${sp.calibrated?'<div class="tiny muted" style="margin-top:8px">Weights are tuned to your journal. See Journal for details.</div>':''}</div>`; },
  // Rut calendar: about 4½ months of phases around your breeding date, built in HTML so the
  // text stays phone-sized at any width. Today sits above the bar; dates sit below it.
  rutStrip(){ if (!Rut.set()) return '';
    const now=Date.now()+UIx.dayOff*DAY, c=now-Rut.days(now)*DAY, a=c-70*DAY, b=c+70*DAY, pct=t=>(t-a)/(b-a)*100;
    const fmt=t=>new Date(t).toLocaleDateString([], {month:'short',day:'numeric'});
    const SHORT={early:'Early',pre:'Pre-rut',seek:'Peak rut',lock:'Lockdown',post:'Post-rut',late:'Late'};
    const segs=Rut.PHASES.map(p=>{ const s0=Math.max(a,c+p.a*DAY), e0=Math.min(b,c+p.b*DAY); if (e0<=s0) return '';
      const w=pct(e0)-pct(s0), cur=now>=c+p.a*DAY&&now<c+p.b*DAY;
      return `<div class="rs-seg rs-${p.id}${cur?' rs-cur':''}" style="width:${w}%" title="${esc(p.name)}: ${fmt(c+Math.max(p.a,-70)*DAY)} to ${fmt(c+Math.min(p.b,70)*DAY)}">${w>=11?`<span>${SHORT[p.id]}</span>`:''}</div>`; }).join('');
    // A label near either edge hugs that edge instead of centering, so it never gets cut off.
    const pin=(t,cls,label,row)=>{ const x=pct(t), al=x<18?'l':x>82?'r':'c';
      return `<div class="rs-pin ${cls} rs-${row}" style="left:${x}%"><i></i><span class="rs-lab rs-${al}">${label}</span></div>`; };
    const y=new Date(c).getFullYear(), rm=[y-1,y].map(ruttingMoon).find(t=>t&&t>a&&t<b);
    const lowRow='below2';   // its own row, so it can never collide with the breeding date label
    // Month ticks
    let ticks=''; const d=new Date(a); d.setDate(1); d.setMonth(d.getMonth()+1);
    for (; d.getTime()<b; d.setMonth(d.getMonth()+1)) ticks+=`<span style="left:${pct(d.getTime())}%">${d.toLocaleDateString([], {month:'short'})}</span>`;
    return `<div class="rutstrip" role="img" aria-label="Rut calendar around your breeding date of ${esc(Rut.label())}">
        <div class="rs-top">${pin(now,'rs-today',`${UIx.dayOff?'Selected day':'Today'} · ${fmt(now)}`,'above')}</div>
        <div class="rs-bar">${segs}</div>
        <div class="rs-ticks">${ticks}</div>
        <div class="rs-bottom ${lowRow==='below2'?'two':''}">${pin(c,'rs-breed',`<b>Breeding date</b> ${fmt(c)}`,'below')}${rm?pin(rm,'rs-moon',`Rutting Moon ${fmt(rm)}`,lowRow):''}</div>
      </div>
      <div class="legend tiny"><span><i class="sw rs-pre"></i>Pre-rut / post-rut</span><span><i class="sw rs-seek"></i>Peak rut activity</span><span><i class="sw rs-lock"></i>Lockdown</span><span><i class="sw rs-sw-moon"></i>Rutting Moon (folk timing)</span></div>`; },
  solunarPanel(){
    const rm=ruttingMoon(new Date(Date.now()-120*DAY).getFullYear()), mw=S.species==='deer'?Math.round(+S.moonW||0):null;
    return `<details class="solpanel" style="margin-top:12px"><summary class="small"><b>Does the moon matter? What hunters believe and what studies found</b></summary>
      <h4 class="small" style="margin:10px 0 4px">What hunters believe</h4><ul class="small" style="padding-left:20px;margin:0">
        <li>John Alden Knight laid out solunar theory in 1926 and published his tables in 1936. They ran in almost 100 newspapers, and many hunters still plan around them.</li>
        <li>The "Rutting Moon" theory (Charles Alsheimer and biologist Wayne Laroche): the second full moon after the fall equinox sets off peak rutting activity. It comes from their own long-running field observations, published yearly in Deer & Deer Hunting.${rm?` This season's Rutting Moon: <b>${new Date(rm).toLocaleDateString([], {month:'long',day:'numeric'})}</b>.`:''}</li>
        <li>Many hunters time sits to moon overhead or underfoot. In an MSU survey, 83% of hunters said the moon has some influence.</li></ul>
      <h4 class="small" style="margin:10px 0 4px">What studies found</h4><ul class="small" style="padding-left:20px;margin:0">
        <li>Mississippi State tracked 48 GPS-collared bucks in central Mississippi and didn't find the moon driving buck activity (Extension P4068).</li>
        <li>Penn State found moon phase made an insignificant difference: does moved only a few meters per hour more or less.</li>
        <li>Auburn found solunar tables matched buck activity mostly because their times overlap dawn and dusk, and called the charts potentially misleading.</li>
        <li>MDWFP's 40+ years of data show an area's breeding date stays about the same every year, while full moon dates shift by weeks from year to year.</li></ul>
      <p class="tiny muted" style="margin-top:8px">${mw!=null?`The moon counts <b>${mw}%</b> of your score. Change it in Setup (0 to 15).`:'Solunar periods are shown for reference.'}</p></details>`; }
};
