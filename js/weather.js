/* ===== Weather, made readable =====
   Turns the raw hourly forecast into: current conditions, a plain-English summary of your sit,
   called-out events (fronts, rain, wind, frost), hourly cells, 3-day charts, and official
   National Weather Service alerts. Forecast numbers come from Weather (js/data.js). */
const WX = {
  inHg: hPa => hPa*0.02953,
  baro(hPa){ return hPa==null?'—':`${this.inHg(hPa).toFixed(2)} in`; },
  // 3-hour pressure change (hPa) in words. 1 hPa ≈ 0.03 inHg.
  trend(d){ if (d==null) return ''; return d<=-1.7?'falling fast':d<=-0.6?'falling':d>=1.7?'rising fast':d>=0.6?'rising':'steady'; },
  trendIn(d){ return d==null?'':`${d>0?'+':d<0?'−':''}${Math.abs(this.inHg(d)).toFixed(2)} in over 3 h`; },
  // WMO weather codes → words and an icon key
  sky(code,cloud,night){
    const c=code??(cloud==null?null:cloud<20?0:cloud<50?1:cloud<85?2:3);
    if (c==null) return {label:'—',k:'cloud'};
    if (c===0) return {label:night?'Clear':'Sunny',k:night?'moon':'sun'};
    if (c===1) return {label:night?'Mostly clear':'Mostly sunny',k:night?'moon':'sun'};
    if (c===2) return {label:'Partly cloudy',k:'pcloud'};
    if (c===3) return {label:'Overcast',k:'cloud'};
    if (c===45||c===48) return {label:'Fog',k:'fog'};
    if (c>=51&&c<=57) return {label:c>=56?'Freezing drizzle':'Drizzle',k:'rain'};
    if (c>=61&&c<=67) return {label:c>=66?'Freezing rain':c===65?'Heavy rain':c===61?'Light rain':'Rain',k:'rain'};
    if (c>=71&&c<=77) return {label:'Snow',k:'snow'};
    if (c>=80&&c<=82) return {label:c===82?'Heavy showers':'Showers',k:'rain'};
    if (c===85||c===86) return {label:'Snow showers',k:'snow'};
    if (c>=95) return {label:'Thunderstorms',k:'storm'};
    return {label:'—',k:'cloud'}; },
  _sun:{},
  isNight(t){ const d0=midnight(0)+Math.floor((t-midnight(0))/DAY)*DAY, k=`${d0}|${S.location.lat}|${S.location.lon}`;
    const d=this._sun[k]||(this._sun[k]=Astro.day(d0,S.location.lat,S.location.lon,S.legalMin,CONFIG.solunar)); return !(t>d.sunrise&&t<d.sunset); },
  // Small weather pictures (24×24, stroke icons in the app's style)
  icon(k,size=28){ const P={
      sun:'<circle cx="12" cy="12" r="4.5" fill="#d8b46a" stroke="#b8923f"/><path stroke="#b8923f" d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
      moon:'<path d="M15 3a8 8 0 1 0 6 12A7 7 0 0 1 15 3z" fill="#e8e0c8" stroke="#8a8370"/>',
      pcloud:'<circle cx="9" cy="9" r="3.5" fill="#d8b46a" stroke="#b8923f"/><path d="M7 19h10a4 4 0 0 0 0-8 5 5 0 0 0-9.5 1.5A3.3 3.3 0 0 0 7 19z" fill="#e4e1d8" stroke="#7d8580"/>',
      cloud:'<path d="M6 18h11a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.3 2A3.6 3.6 0 0 0 6 18z" fill="#d5d3cc" stroke="#6f7772"/>',
      fog:'<path d="M4 9h16M3 13h18M5 17h14" stroke="#7d8580" stroke-width="2"/>',
      rain:'<path d="M6 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.8A3.2 3.2 0 0 0 6 14z" fill="#cfd3d6" stroke="#5f6b73"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" stroke="#3a7bbf" stroke-width="2"/>',
      snow:'<path d="M6 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.8A3.2 3.2 0 0 0 6 14z" fill="#e3e6e8" stroke="#5f6b73"/><circle cx="8" cy="18.5" r="1.2" fill="#6b9fd1"/><circle cx="12" cy="20" r="1.2" fill="#6b9fd1"/><circle cx="16" cy="18.5" r="1.2" fill="#6b9fd1"/>',
      storm:'<path d="M6 13h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.8A3.2 3.2 0 0 0 6 13z" fill="#bfc4c8" stroke="#4d565c"/><path d="M12 13l-3 5h3l-2 4 5-6h-3l2-3z" fill="#e0a52b" stroke="#a87412"/>'};
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${P[k]||P.cloud}</svg>`; },
  // Arrow pointing the way the wind BLOWS (from its source direction toward the opposite side)
  arrow(dir,size=18){ if (dir==null) return ''; return `<svg viewBox="-10 -10 20 20" width="${size}" height="${size}" aria-hidden="true" style="vertical-align:-3px"><g transform="rotate(${(dir+180)%360})"><path d="M0-8L5 4 0 1-5 4z" fill="currentColor"/></g></svg>`; },
  ago(t){ if (!t) return ''; const m=Math.round((Date.now()-t)/6e4); return m<1?'just now':m<60?`${m} min ago`:`${Math.round(m/60)} h ago`; },

  /* ---------- Current conditions ---------- */
  nowCard(){
    const w=Weather.at(Date.now()), live=w.src==='live', sk=this.sky(w.code,w.cloud,this.isNight(Date.now()));
    const next=Weather.range(Date.now(),Date.now()+6*HOUR), rainSoon=next.find(x=>(x.prob||0)>=50||(x.rain||0)>=.02);
    const tempLine = live && w.feels!=null && Math.abs(w.feels-w.temp)>=3 ? `Feels like ${Math.round(w.feels)}°` : '';
    return `<div class="card" id="nowcard"><div class="hd"><h3>${ic('cloud')} Right now</h3><span class="tiny muted">${live?`Updated ${this.ago(Weather.updated)}`:Weather.status==='cached'?'Offline · last saved forecast':'Using conditions you entered'}</span></div>
      <div class="nowgrid"><div class="nowmain">${this.icon(sk.k,52)}<div><div class="nowtemp">${Math.round(w.temp)}°</div><div class="small">${esc(live?sk.label:'Manual entry')}${tempLine?` · ${tempLine}`:''}</div></div></div>
        <dl class="kv small nowkv">
          <dt>${ic('wind',16)}Wind</dt><dd>${w.dir!=null?`${this.arrow(w.dir)} ${Math.round(w.wind)} mph from ${compass(w.dir)}${w.gust&&w.gust-w.wind>=6?`, gusts ${Math.round(w.gust)}`:''}`:'—'}</dd>
          <dt>${ic('gauge',16)}Barometer</dt><dd>${live?`${this.baro(w.p)}${w.pTrend!=null?`, <b>${this.trend(w.pTrend)}</b>`:''}`:esc(this.trend(w.pTrend)||'—')}</dd>
          ${live?`<dt>${ic('drop',16)}Humidity</dt><dd>${w.rh!=null?Math.round(w.rh)+'%':'—'}${w.dew!=null?` · dew point ${Math.round(w.dew)}°`:''}</dd>
          <dt>${ic('rain',16)}Rain</dt><dd>${rainSoon?`Likely by ${fmtH(rainSoon.t-HOUR/2)} (${rainSoon.prob??'?'}%)`:'None expected next 6 h'}</dd>
          ${w.vis!=null&&w.vis<5000?`<dt>${ic('eye',16)}Visibility</dt><dd>${r1(w.vis/1609)} mi</dd>`:''}`:''}
        </dl></div>
      ${live&&w.pTrend!=null&&Math.abs(w.pTrend)>=0.6?`<div class="tiny muted">${esc(this.trendIn(w.pTrend))}. ${w.pTrend<0?'A falling barometer often gets deer moving ahead of weather.':'Rising pressure after a front often means a good, cold, calm hunt.'} ${q('pressure')}</div>`:''}</div>`; },

  /* ---------- One line about the conditions during a sit ---------- */
  sitLine(start,end){
    const H=Weather.range(start,end); if (!H.length||H[0].src!=='live') return '';
    const a=H[0], z=H[H.length-1], wmin=Math.min(...H.map(x=>x.wind)), wmax=Math.max(...H.map(x=>x.wind)), gmax=Math.max(...H.map(x=>x.gust||0));
    const pmax=Math.max(...H.map(x=>x.prob||0)), rain=H.reduce((s,x)=>s+(x.rain||0),0), dirs=[...new Set(H.map(x=>compass(x.dir)))];
    const temp=Math.round(a.temp)===Math.round(z.temp)?`${Math.round(a.temp)}°F`:`${Math.round(a.temp)}° ${z.temp<a.temp?'dropping':'rising'} to ${Math.round(z.temp)}°F`;
    const wind=`${dirs.length>1?dirs.join(' turning '):dirs[0]} ${Math.round(wmin)===Math.round(wmax)?Math.round(wmin):`${Math.round(wmin)}–${Math.round(wmax)}`} mph${gmax-wmax>=8?` (gusts ${Math.round(gmax)})`:''}`;
    const wet=rain>=.05||pmax>=60?'rain likely':pmax>=30?`${pmax}% chance of rain`:'dry';
    return `During your ${fmtT(start)}–${fmtT(end)} sit: ${temp}, ${wind}, ${wet}, barometer ${this.trend(a.pTrend)||'steady'} (${this.baro(a.p)}).`; },

  /* ---------- Events worth planning around (next 3 days) ---------- */
  events(){
    const H=Weather.range(Date.now()-3*HOUR,Date.now()+72*HOUR); if (H.length<12||H[0].src!=='live') return [];
    const out=[], day=t=>{ const d=Math.round((midnight(0)+Math.floor((t-midnight(0))/DAY)*DAY-midnight(0))/DAY); return d===0?'Today':d===1?'Tomorrow':new Date(t).toLocaleDateString([], {weekday:'long'}); };
    const lc=x=>x==='Today'||x==='Tomorrow'?x.toLowerCase():x;
    const when=t=>{ const h=new Date(t).getHours(); return `${lc(day(t))} ${h<5?'overnight':h<12?'morning':h<17?'afternoon':'evening'}`; };
    // Cold front: pressure bottoms out, then within 12 h it rises ≥2 hPa while temps drop ≥8°F.
    for (let i=3;i<H.length-12;i++){ const p=H[i]; if (!(p.p<=H[i-3].p && p.p<=H[i+3].p)) continue;
      const after=H.slice(i,i+13), rise=Math.max(...after.map(x=>x.p))-p.p, drop=p.temp-Math.min(...after.map(x=>x.temp));
      if (rise>=2 && drop>=8){ const cold=after.reduce((a,x)=>x.temp<a.temp?x:a,after[0]);
        out.push({k:'front',t:p.t,title:`Cold front ${when(p.t)}`,body:`About a ${Math.round(drop)}° drop, wind turning ${compass(cold.dir)}, barometer climbing behind it. The first calm, cold morning after a front is often one of the best hunts of the week.`}); i+=12; } }
    // Rain: starts and stops
    let run=null; for (const x of H){ const wet=(x.prob||0)>=55||(x.rain||0)>=.03;
      if (wet&&!run) run={s:x.t,max:x.prob||0,amt:0}; if (wet&&run){ run.max=Math.max(run.max,x.prob||0); run.amt+=x.rain||0; run.e=x.t; }
      if (!wet&&run){ if (run.e-run.s>=HOUR) out.push({k:'rain',t:run.s,title:`Rain ${lc(day(run.s))}, ${fmtH(run.s-HOUR/2)}–${fmtH(run.e+HOUR/2)}`,body:`Up to ${run.max}% chance${run.amt>=.05?`, about ${r1(run.amt)} in total`:''}. Deer often move right after rain stops.`}); run=null; } }
    if (run) out.push({k:'rain',t:run.s,title:`Rain starting ${when(run.s)}`,body:`Up to ${run.max}% chance and lasting past the end of the forecast window.`});
    // Strong wind
    const gust=H.filter(x=>(x.gust||0)>=28); if (gust.length){ const g=gust.reduce((a,x)=>x.gust>a.gust?x:a);
      out.push({k:'wind',t:g.t,title:`Gusty ${when(g.t)}`,body:`Gusts to ${Math.round(g.gust)} mph from ${compass(g.dir)}. Deer bed tight in high wind, and climbing or sitting high is riskier.`}); }
    // Frost / hard freeze (overnight lows)
    const cold=H.filter(x=>x.temp<=32); if (cold.length){ const lo=cold.reduce((a,x)=>x.temp<a.temp?x:a);
      out.push({k:'frost',t:lo.t,title:lo.temp<=28?`Hard freeze ${when(lo.t)}`:`Frost ${when(lo.t)}`,body:`Low near ${Math.round(lo.temp)}°F. Dress for it, and watch for slick ladder and stand steps.`}); }
    // Big wind shift (≥90°) with real wind
    for (let i=6;i<H.length;i+=3){ const a=H[i-6], b=H[i]; if (a.wind<5||b.wind<5) continue; let d=Math.abs(a.dir-b.dir)%360; if (d>180) d=360-d;
      if (d>=90 && !out.some(e=>Math.abs(e.t-b.t)<8*HOUR)){ out.push({k:'shift',t:b.t,title:`Wind shift ${when(b.t)}`,body:`Wind swings from ${compass(a.dir)} to ${compass(b.dir)}. Re-check which stands still have a good wind.`}); i+=9; } }
    return out.sort((a,b)=>a.t-b.t).slice(0,6); },
  eventsCard(){ const E=this.events(); if (!E.length) return '';
    const I={front:'storm',rain:'rain',wind:'cloud',frost:'snow',shift:'cloud'};
    return `<div class="card"><h3>${ic('target')} Weather to plan around</h3>${E.map(e=>`<div class="evt">${this.icon(I[e.k],30)}<div><b>${esc(e.title)}</b><div class="small muted">${esc(e.body)}</div></div></div>`).join('')}</div>`; },

  /* ---------- Hourly weather cells for the chosen day ---------- */
  hourCells(hours){ return `<div class="hcells" role="list">${hours.map(h=>{ const w=h.wx, sk=this.sky(w.code,w.cloud,this.isNight(h.t));
    return `<button role="listitem" class="hcell ${h.h===UIx.hour?'on':''} ${h.legal?'':'dim'}" data-hr="${h.h}" aria-label="${fmtH(h.t-HOUR/2)}: ${Math.round(w.temp)} degrees, ${sk.label}, wind ${Math.round(w.wind)} from ${compass(w.dir)}">
      <span class="tiny">${fmtH(h.t-HOUR/2)}</span>${w.src==='live'?this.icon(sk.k,26):''}<b>${Math.round(w.temp)}°</b>
      <span class="tiny">${this.arrow(w.dir,14)}${Math.round(w.wind)}</span><span class="tiny" style="color:#3a7bbf">${(w.prob||0)>=20?w.prob+'%':''}</span></button>`; }).join('')}</div>`; },

  /* ---------- 3-day charts with the best sits shaded ---------- */
  chartsCard(){
    const t0=Math.floor(Date.now()/HOUR)*HOUR, H=Weather.range(t0,t0+72*HOUR); if (H.length<12||H[0].src!=='live') return '';
    const tab=UIx.wxChart||'temp', W=340, Ht=150, P={l:34,r:8,t:10,b:22};
    const sets={temp:{label:'Temp',unit:'°F',lines:[['temp','var(--ox)'],['feels','var(--muted)']],fmt:v=>Math.round(v)+'°'},
      baro:{label:'Barometer',unit:'in',lines:[['p','var(--green2)']],map:v=>this.inHg(v),fmt:v=>v.toFixed(2)},
      wind:{label:'Wind',unit:'mph',lines:[['wind','var(--green2)'],['gust','var(--brassbg)']],fmt:v=>Math.round(v)},
      rain:{label:'Rain',unit:'%',lines:[['prob','#3a7bbf']],fmt:v=>Math.round(v)+'%',min:0,max:100}};
    const cfg=sets[tab], val=(x,k)=>{ const v=x[k]; return v==null?null:cfg.map?cfg.map(v):v; };
    const all=H.flatMap(x=>cfg.lines.map(([k])=>val(x,k))).filter(v=>v!=null);
    let lo=cfg.min??Math.min(...all), hi=cfg.max??Math.max(...all); if (hi-lo<(tab==='baro'?.1:4)){ const m=(hi+lo)/2, s=tab==='baro'?.05:2; lo=m-s; hi=m+s; }
    const X=t=>P.l+(t-t0)/(72*HOUR)*(W-P.l-P.r), Y=v=>P.t+(hi-v)/(hi-lo)*(Ht-P.t-P.b);
    // Shade each day's best morning and evening sit
    let shade=''; for (let i=0;i<3;i++){ const F=i===UIx.dayOff&&UIx.F?UIx.F:Screens.forecast.compute(i); for (const w of [F.am,F.pm]) if (w&&w.end>t0) shade+=`<rect x="${X(Math.max(w.start,t0))}" y="${P.t}" width="${Math.max(0,X(w.end)-X(Math.max(w.start,t0)))}" height="${Ht-P.t-P.b}" fill="var(--brassbg)" opacity=".22"/>`; }
    let grid=''; for (let k=0;k<=3;k++){ const v=lo+(hi-lo)*k/3; grid+=`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${P.l-4}" y="${Y(v)+3}" font-size="9" text-anchor="end" fill="var(--muted)">${cfg.fmt(v)}</text>`; }
    for (let d=1;d<=3;d++){ const t=midnight(d); if (t>t0&&t<t0+72*HOUR) grid+=`<line x1="${X(t)}" x2="${X(t)}" y1="${P.t}" y2="${Ht-P.b}" stroke="var(--muted)" stroke-dasharray="2 3"/><text x="${X(t)+3}" y="${Ht-8}" font-size="9" fill="var(--muted)">${new Date(t).toLocaleDateString([], {weekday:'short'})}</text>`; }
    const lines=cfg.lines.map(([k,c],n)=>{ const pts=H.map(x=>[X(x.t),val(x,k)]).filter(p=>p[1]!=null); if (!pts.length) return '';
      return `<path d="${pts.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)},${Y(p[1]).toFixed(1)}`).join('')}" fill="none" stroke="${c}" stroke-width="${n?1.5:2.2}" ${n?'stroke-dasharray="4 3"':''}/>`; }).join('');
    const legend={temp:'Solid = temperature, dashed = feels like',baro:'Barometer in inches of mercury',wind:'Solid = wind, dashed = gusts',rain:'Chance of rain each hour'}[tab];
    return `<div class="card" id="wxcharts"><div class="hd"><h3>${ic('clock')} Next 3 days</h3></div>
      <div class="seg seg4" style="margin:8px 0">${Object.entries(sets).map(([k,v])=>`<button class="${k===tab?'on':''}" data-wxc="${k}">${v.label}</button>`).join('')}</div>
      <svg viewBox="0 0 ${W} ${Ht}" width="100%" role="img" aria-label="${cfg.label} for the next 3 days">${shade}${grid}${lines}<line x1="${X(Date.now())}" x2="${X(Date.now())}" y1="${P.t}" y2="${Ht-P.b}" stroke="var(--blaze)" stroke-width="1.5"/></svg>
      <div class="tiny muted">${legend}. <span style="background:color-mix(in srgb,var(--brassbg) 30%,transparent);padding:0 4px;border-radius:3px">Shaded</span> = each day's best morning and evening sit.</div></div>`; },

  /* ---------- National Weather Service alerts (US only, public domain) ---------- */
  alerts:[], alertsAt:0, alertsFor:'',
  async loadAlerts(){
    const {lat,lon}=S.location, key=`${(+lat).toFixed(3)},${(+lon).toFixed(3)}`;
    if (this.alertsFor===key && Date.now()-this.alertsAt<15*6e4) return;
    try{ const ctl=new AbortController(); const tm=setTimeout(()=>ctl.abort(),8000);
      const r=await fetch(`https://api.weather.gov/alerts/active?point=${key}`,{headers:{Accept:'application/geo+json'},signal:ctl.signal}); clearTimeout(tm);
      if (!r.ok) throw 0; const j=await r.json();
      this.alerts=(j.features||[]).map(f=>f.properties).filter(p=>p&&p.status==='Actual').map(p=>({id:p.id,event:p.event,sev:p.severity,head:p.headline,desc:p.description,inst:p.instruction,ends:p.ends||p.expires}));
      this.alertsAt=Date.now(); this.alertsFor=key; }catch(e){ /* outside the US, offline, or service down: show nothing */ } },
  alertBanner(){ if (!this.alerts.length) return '';
    return this.alerts.map((a,i)=>{ const bad=a.sev==='Extreme'||a.sev==='Severe';
      return `<div class="alert ${bad?'bad':''}" role="alert"><div class="row between"><b>${ic('warn',18)} ${esc(a.event)}</b>${a.ends?`<span class="tiny">until ${new Date(a.ends).toLocaleString([], {weekday:'short',hour:'numeric',minute:'2-digit'})}</span>`:''}</div>
        <div class="small" style="margin-top:4px">${esc(a.head||'')}</div>
        <details style="margin-top:6px"><summary class="small">Details</summary><p class="small" style="white-space:pre-line">${esc(a.desc||'')}</p>${a.inst?`<p class="small"><b>What to do:</b> ${esc(a.inst)}</p>`:''}</details>
        <div class="tiny" style="margin-top:6px;opacity:.85">From the National Weather Service. Treeline is not a warning service, so keep official alerts on.</div></div>`; }).join(''); }
};
