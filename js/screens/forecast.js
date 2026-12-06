/* ===== Forecast ===== */
Screens.forecast = { label:'Forecast',
  compute(off=UIx.dayOff){
    const sp=huntSpec(), d0=midnight(off), {lat,lon}=S.location;
    const day=Astro.day(d0,lat,lon,S.legalMin,CONFIG.solunar);
    const hours=[...Array(24)].map((_,h)=>{ const t=d0+h*HOUR+HOUR/2, wx=Weather.at(t); return {h,t,wx,...huntScore({t,day,...wx},sp)}; });
    const now=Date.now(); let best=null, overall=null;
    for (let h=0;h<23;h++){ const a=hours[h],b=hours[h+1]; if (!a.legal||!b.legal) continue;
      const w={s:(a.score+b.score)/2, start:d0+h*HOUR, end:d0+(h+2)*HOUR, h};
      if (!overall||w.s>overall.s) overall=w; if (w.end>now && (!best||w.s>best.s)) best=w; }
    // Best morning and best evening sit (split at solar noon), for the week view.
    const noon=(day.sunrise&&day.sunset)?(day.sunrise+day.sunset)/2:d0+12*HOUR; let am=null, pm=null;
    for (let h=0;h<23;h++){ const a=hours[h],b=hours[h+1]; if (!a.legal||!b.legal) continue;
      const w={s:(a.score+b.score)/2, start:d0+h*HOUR, end:d0+(h+2)*HOUR, h};
      if (w.end<=noon+HOUR){ if (!am||w.s>am.s) am=w; } else if (!pm||w.s>pm.s) pm=w; }
    return {sp,day,hours,best:best||overall,overall,passed:!best&&!!overall,am,pm};
  },
  /* ---------- This week: every day ranked by its best sit ---------- */
  week(){
    const key=[S.species,S.deerTarget,S.rutDate,S.moonW,S.calib,S.log.length,S.location.lat,S.location.lon,S.legalMin,Weather.status,midnight(0),JSON.stringify(S.manualWx),Math.floor(Date.now()/18e5)].join('|');
    if (UIx.weekKey===key && UIx.weekData) return UIx.weekData;
    // 14 days when the forecast has them; days 8-14 are low confidence and never "best day".
    const nDays=Weather.range(midnight(7),midnight(8)).some(x=>x.src==='live')?14:7;
    const days=[...Array(nDays)].map((_,i)=>{ const F=i===UIx.dayOff&&UIx.F?UIx.F:this.compute(i), w=F.overall;
      let good=[], watch=[];
      if (w){ const hr=F.hours[w.h+1]||F.hours[w.h];
        const GOOD={solunar:'solunar peak',pressure:'pressure',wind:'calm wind',temp:'cool weather',rut:'rut timing',season:'season timing',hpress:'light hunting pressure'}, BAD={solunar:'weak solunar',pressure:'pressure',wind:'wind',temp:'heat',rain:'rain',hpress:'hunting pressure'};
        good=hr.parts.filter(p=>GOOD[p.k]&&p.v>=.75).sort((a,b)=>b.w*b.v-a.w*a.v).map(p=>GOOD[p.k]);
        watch=hr.parts.filter(p=>BAD[p.k]&&p.v<.35&&p.w>=.1).map(p=>BAD[p.k]); }
      return {i, d0:F.day.d0, day:F.day, best:w, am:F.am, pm:F.pm, good, watch}; });
    const ranked=[...days].filter(d=>d.best&&d.i<7).sort((a,b)=>b.best.s-a.best.s);
    UIx.weekKey=key; UIx.weekData={days, top:ranked[0]?ranked[0].i:-1, ranks:Object.fromEntries(ranked.map((d,n)=>[d.i,n+1]))};
    return UIx.weekData; },
  weekCard(){
    const W=this.week(), st=Weather.status, sit=w=>w?`${fmtT(w.start)} (<b>${Math.round(w.s)}</b>)`:'';
    const row=d=>{ const s=d.best?Math.round(d.best.s):0, top=d.i===W.top, label=d.i===0?'Today':d.i===1?'Tomorrow':new Date(d.d0).toLocaleDateString([], {weekday:'long'}), lowc=d.i>=7?' <span class="badge lowc">low confidence</span>':'';
      return `<button class="weekrow ${d.i===UIx.dayOff?'cur':''} ${top?'best':''}" data-day="${d.i}" aria-label="${label}, best hunt score ${s}">
        <svg viewBox="-12 -12 24 24" width="26" height="26" aria-hidden="true">${Draw.moon(d.day.moon.fraction,d.day.moon.phase,10)}</svg>
        <span class="wk-l"><span><b>${label}</b>${lowc}${top?' <span class="badge" style="background:var(--brassbg);color:var(--ink);display:inline-block">Best day</span>':''}</span>
          <span class="tiny muted">${(()=>{ const H=Weather.range(d.d0,d.d0+DAY); if (!H.length||H[0].src!=='live') return ''; const hi=Math.max(...H.map(x=>x.temp)), lo=Math.min(...H.map(x=>x.temp)), pr=Math.max(...H.map(x=>x.prob||0)), dw=H.filter(x=>{ const h=new Date(x.t).getHours(); return h>=6&&h<=18; }), dm=dw.length?compass((Math.atan2(dw.reduce((a,x)=>a+Math.sin(x.dir*DEG),0),dw.reduce((a,x)=>a+Math.cos(x.dir*DEG),0))/DEG+360)%360):'';   // average daytime wind direction
            const sk=WX.sky(Math.max(...H.filter(x=>{ const h=new Date(x.t).getHours(); return h>=7&&h<=18; }).map(x=>x.code??0)),null,false);
            return `<span class="wkwx">${WX.icon(sk.k,18)} <b>${Math.round(hi)}°</b>/${Math.round(lo)}° · ${dm} wind${pr>=30?` · <span style="color:#3a7bbf">${pr}% rain</span>`:''}</span>`; })()}</span>
          <span class="tiny muted">${new Date(d.d0).toLocaleDateString([], {month:'short',day:'numeric'})} ${d.am||d.pm?` · best sits ${[sit(d.am),sit(d.pm)].filter(Boolean).join(', ')}`:''}</span>
          ${(()=>{ const w=d.pm&&(!d.am||d.pm.s>=d.am.s)?d.pm:d.am; const p=w&&Planner.pick(w.start+HOUR); return p?`<span class="tiny">${ic('tree',13)} ${p.best?`Sit <b>${esc(p.best.st.name)}</b> (${p.lab} wind)`:`No stand fits ${p.lab} wind`}</span>`:''; })()}
          ${d.good.length||d.watch.length?`<span class="tiny">${d.good.length?`<span style="color:var(--green2)">Good ${esc(d.good.slice(0,3).join(', '))}</span>`:''}${d.good.length&&d.watch.length?' · ':''}${d.watch.length?`<span style="color:var(--ox)">Watch ${esc(d.watch.join(', '))}</span>`:''}</span>`:''}</span>
        <span class="wk-s"><span class="wk-bar"><i style="width:${s}%;background:${top?'var(--brassbg)':d.i>=7?'var(--mute)':'var(--green2)'}"></i></span><b>${d.best?s:'—'}</b></span></button>`; };
    const rows=W.days.slice(0,7).map(row).join(''), later=W.days.slice(7);
    const note = st==='live'||st==='cached' ? 'Weather forecasts get less certain after about 3 days, so re-check later in the week.' : 'Live weather isn\'t loaded, so days are ranked on sun, moon and solunar only, using the conditions you entered.';
    return `<div class="card" id="weekcard"><div class="hd"><h3>${ic('target')} This week</h3><span class="tiny muted">best 2-hour sit each day ${q('score')}</span></div>
      <div class="weeklist">${rows}</div>
      ${later.length?`<details ${UIx.dayOff>=7?'open':''} style="margin-top:8px"><summary class="small"><b>Next week (days 8–14)</b> <span class="tiny muted">rough outlook</span></summary>
        <p class="tiny muted" style="margin:6px 0">Forecasts this far out often change a lot. Use these to spot a possible cold front or a rainy stretch, then check back.</p><div class="weeklist">${later.map(row).join('')}</div></details>`:''}
      <div class="tiny muted" style="margin-top:8px">Tap a day to plan it. ${esc(note)}</div></div>`; },
  render(){
    const F=this.compute(); UIx.F=F; const {sp,day,hours,best}=F;
    if (UIx.hour==null) UIx.hour = UIx.dayOff===0 ? new Date().getHours() : (best?best.h:6);
    const sel=hours[UIx.hour], st=Weather.status;
    const WK=this.week(); const days=[...Array(Math.max(7,UIx.dayOff+1))].map((_,i)=>{ if (i>=7&&i!==UIx.dayOff) return ''; const d=new Date(midnight(i)); return `<button class="${i===UIx.dayOff?'on':''}" data-day="${i}">${i===WK.top?'★ ':''}${i===0?'Today':d.toLocaleDateString([], {weekday:'short', day:'numeric'})}</button>`; }).join('');
    const settle = best ? Math.max(best.start-30*6e4, day.legalStart||best.start) : null;
    const rating=['Poor','Fair','Good','Excellent'][day.rating-1];
    const wxNote = st==='live' ? `Forecast updated ${WX.ago(Weather.updated)}.` : st==='cached' ? 'Offline: showing the last forecast saved on this phone.' : st==='loading' ? 'Loading forecast…' : 'Live weather can\'t load here, so the score uses the conditions you enter at the bottom.';
    return `<section class="band"><div class="wrap">
      <div class="row between"><span class="muted small">${ic('pin',16)} ${esc(S.location.name)} · ${esc(sp.label)}</span><a href="#setup" class="small" style="color:#d8b46a">Change</a></div>
      <div class="chips" style="margin-top:10px">${days}</div>
      <div class="verdict" id="verdict"><div>
        <h1>${best?(F.passed?'Today\'s best is over':VERDICT(best.s)):'No legal window'}</h1>
        ${UIx.dayOff>=7?`<div class="small" style="margin:4px 0 8px;opacity:.85">${ic('warn',16)} Rough outlook: forecasts ${UIx.dayOff+1} days out often change. Check back closer to the day.</div>`:''}
        ${best?`<div class="sub"><span>${ic('clock',18)} Be settled by <b>${fmtT(settle)}</b></span><span>${ic('target',18)} Best ${fmtT(best.start)}–${fmtT(best.end)}</span>${standPick(best.start+HOUR)}</div>${WX.sitLine(best.start,best.end)?`<div class="small sitline">${esc(WX.sitLine(best.start,best.end))}</div>`:''}`:''}
        <div class="row" style="margin-top:14px"><a href="#stand" style="text-decoration:none"><button class="on">${ic('scope',18)} In the stand</button></a></div>
        ${F.passed?`<div class="small muted" style="margin-top:6px">Tap tomorrow above to plan the next hunt.</div>`:''}
      </div><div class="badge-score"><div class="num">${best?Math.round(best.s):'—'}</div><span>hunt score ${q('score')}</span></div></div>
    </div></section>
    <div class="wrap">
      ${WX.alertBanner()}
      ${UIx.dayOff===0?WX.nowCard():''}
      ${WX.eventsCard()}
      ${Backup.due()?`<div class="card" style="border:2px solid var(--brassbg)"><div class="hd"><h3>${ic('check')} Back up your data</h3></div>
        <p class="small" style="margin:6px 0 12px">Your rifles, stands and journal are saved only on this phone. ${Backup.daysSince()==null?'You haven\'t saved a backup yet.':`Your last backup was ${Backup.daysSince()} days ago.`} One tap saves a copy to Downloads.</p>
        <div class="row"><button class="brass" data-bk>Download backup</button><button class="ghost" data-bksnooze>Remind me in 3 days</button></div></div>`:''}
      ${SeasonGuide.card()}
      ${S.species==='deer'?Meat.card(UIx.dayOff?(Astro.day(midnight(UIx.dayOff),S.location.lat,S.location.lon,S.legalMin,CONFIG.solunar).sunset||midnight(UIx.dayOff)+17*HOUR):Date.now(),UIx.dayOff?'Meat care for an evening deer that day':'Meat care if you shoot today'):''}
      ${this.weekCard()}
      <div class="card" id="stripcard"><div class="hd"><h3>${ic('clock')} Hour by hour</h3><div class="seg"><button class="${UIx.stripMode!=='wx'?'on':''}" data-sm="score">Score</button><button class="${UIx.stripMode==='wx'?'on':''}" data-sm="wx">Weather</button></div></div>
        ${UIx.stripMode==='wx'?WX.hourCells(hours):`<div class="fig"><svg id="strip" role="img" aria-label="Hunt score for each hour"></svg></div>`}
        <div class="legend" ${UIx.stripMode==='wx'?'hidden':''}><span><i class="sw" style="background:var(--brassbg)"></i>Best window</span><span><i class="sw" style="background:var(--green2)"></i>Legal light</span><span><i class="sw" style="background:var(--line)"></i>Not legal ${q('legal')}</span><span><i class="sw" style="background:var(--blaze)"></i>Now</span></div>
        <div class="tiny muted" style="margin-top:6px">${esc(wxNote)}${st==='live'||st==='cached'?' <a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo.com</a>':''}</div></div>
      ${WX.chartsCard()}
      <div class="grid">
        <div class="card"><div class="hd"><h3>${fmtH(sel.t-HOUR/2)} scores ${sel.score}</h3>${sel.legal?'':'<span class="badge" style="background:var(--ox);color:#fff">not legal</span>'}</div>
          <div class="why">${sel.parts.map(p=>`${ic(FACTOR_ICON[p.k])}<div><div class="row between small"><span>${esc(p.label)}${p.k==='solunar'?' '+q('solunar'):p.k==='pressure'?' '+q('pressure'):''}</span></div><div class="meter"><i style="width:${Math.round(p.v*100)}%"></i></div><div class="tiny muted">${esc(p.why)}${sp.whitetail&&FACTOR_GRADE[p.k]?` <span class="grade g-${FACTOR_GRADE[p.k].toLowerCase()}">${FACTOR_GRADE[p.k]==='Folk'?'folk wisdom':FACTOR_GRADE[p.k].toLowerCase()+' evidence'}</span>`:''}</div></div><span class="tiny muted">${Math.round(p.w*100)}%</span>`).join('')}</div>
          ${sel.wx.src==='live'?`<dl class="kv small" style="margin-top:14px"><dt>${ic('temp',16)}Temp</dt><dd>${Math.round(sel.wx.temp)}°F</dd><dt>${ic('wind',16)}Wind</dt><dd>${Math.round(sel.wx.wind)} mph from ${compass(sel.wx.dir)}</dd><dt>${ic('gauge',16)}Barometer</dt><dd>${WX.baro(sel.wx.p)}${sel.wx.pTrend!=null?`, ${WX.trend(sel.wx.pTrend)}`:''}</dd><dt>${ic('rain',16)}Rain chance</dt><dd>${sel.wx.prob??'—'}%</dd>${sel.wx.feels!=null?`<dt>${ic('temp',16)}Feels like</dt><dd>${Math.round(sel.wx.feels)}°F</dd>`:''}${sel.wx.rh!=null?`<dt>${ic('drop',16)}Humidity</dt><dd>${Math.round(sel.wx.rh)}%</dd>`:''}<dt>${ic('cloud',16)}Sky</dt><dd>${esc(WX.sky(sel.wx.code,sel.wx.cloud,WX.isNight(sel.t)).label)}</dd></dl>`:''}
          <div class="tiny muted" style="margin-top:10px">Percent = how much each factor counts for ${esc(sp.label.toLowerCase())}.${sp.whitetail?' Evidence tags show how well GPS-collar studies back each factor.':''}</div></div>
        <div class="card" id="dialcard"><div class="hd"><h3>${ic('moon')} Moon and solunar</h3>${q('solunar')}</div>
          <svg id="dial" viewBox="0 0 280 280" style="width:min(100%,280px);display:block;margin:0 auto;touch-action:none;cursor:grab" role="img" aria-label="24-hour dial with daylight and solunar periods. Drag around the dial or use the slider to pick a time.">${Draw.dial(day,280)}<g id="dialhand"></g></svg>
          <div class="dialctl"><label for="dialt" class="small"><b>Pick a time</b> <span class="tiny muted">drag the slider or the dial</span></label>
            <div class="row" style="gap:8px"><input type="range" id="dialt" min="0" max="1435" step="5" value="${this.dialMin(day)}" aria-label="Time of day">${UIx.dayOff===0?'<button class="ghost" data-dialnow style="min-height:38px;padding:0 12px">Now</button>':''}</div>
            <div id="dialread" aria-live="polite"></div></div>
          <div class="small" style="text-align:center;margin:4px 0 12px"><b>${esc(day.moon.name)}</b> · ${rating} solunar day</div>
          <dl class="kv small">${day.periods.map(p=>`<dt>${p.kind==='major'?'Major (moon '+(p.cause==='over'?'overhead':'underfoot')+')':'Minor (moon'+(p.cause==='rise'?'rise':'set')+')'}</dt><dd>${fmtT(p.start)} – ${fmtT(p.end)}</dd>`).join('')||'<dt>No periods today</dt><dd></dd>'}</dl>${SeasonGuide.solunarPanel()}</div>
        <div class="card"><div class="hd"><h3>${ic('light')} Sun and legal light</h3>${q('legal')}</div><dl class="kv">
          <dt>Legal light starts</dt><dd>${fmtT(day.legalStart)}</dd><dt>Sunrise</dt><dd>${fmtT(day.sunrise)}</dd>
          <dt>Sunset</dt><dd>${fmtT(day.sunset)}</dd><dt>Legal light ends</dt><dd>${fmtT(day.legalEnd)}</dd></dl>
          <div class="warn safety tiny" style="margin-top:12px">Using ${S.legalMin} minutes before sunrise and after sunset. Always check your state's rule.</div></div>
      </div>
      ${st==='live'?'':this.manual()}
    </div>`;
  },
  manual(){ const m=S.manualWx, opt=(k,list)=>`<select data-mw="${k}">${list.map(([v,l])=>`<option value="${v}" ${m[k]===v?'selected':''}>${l}</option>`).join('')}</select>`;
    return `<div class="card"><h3>${ic('cloud')} Conditions at your spot</h3><p class="small muted" style="margin-top:4px">Enter what your weather app says. The score updates right away.</p>
      <div class="f2"><div><label>Temperature (°F)</label><input type="number" inputmode="decimal" data-mw="temp" value="${esc(m.temp)}"></div>
      <div><label>Wind (mph)</label><input type="number" inputmode="decimal" data-mw="wind" value="${esc(m.wind)}"></div>
      <div><label>Wind from ${q('scent')}</label>${opt('dir',DIRS.map(d=>[d,d]))}</div>
      <div><label>Barometer ${q('pressure')}</label>${opt('trend',[['falling','Falling'],['fast','Falling fast'],['steady','Steady'],['rising','Rising']])}</div>
      <div><label>Vs. yesterday</label>${opt('vsYesterday',[['colder','Colder'],['same','About the same'],['warmer','Warmer']])}</div>
      <div><label>Rain</label>${opt('rain',[['none','None'],['light','Light'],['heavy','Heavy']])}</div></div>
      <button style="margin-top:14px" data-retry>Try live weather again</button></div>`; },
  /* ---------- Interactive solunar dial: pick a time and see what's happening ---------- */
  dialMin(day){ if (UIx.dialMin!=null && UIx.dialDay===day.d0) return UIx.dialMin;
    const t = UIx.dayOff===0 ? Date.now() : (UIx.F&&UIx.F.best?UIx.F.best.start:day.d0+6*HOUR); return Math.max(0,Math.min(1435,Math.round((t-day.d0)/6e4/5)*5)); },
  dialHand(day,min){
    UIx.dialMin=min; UIx.dialDay=day.d0;
    const t=day.d0+min*6e4, c=140, R=114, a=Math.PI/2+min/1440*2*Math.PI, pt=r=>[c+r*Math.cos(a), c+r*Math.sin(a)];
    const [x1,y1]=pt(R-38), [x2,y2]=pt(R+10), [kx,ky]=pt(R);
    const g=$('#dialhand'); if (g) g.innerHTML=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/><circle cx="${kx}" cy="${ky}" r="10" fill="var(--panel)" stroke="var(--ink)" stroke-width="3"/><circle cx="${kx}" cy="${ky}" r="3.5" fill="var(--ink)"/>`;
    // What's happening at that moment
    const P=day.periods, inP=P.find(p=>t>=p.start&&t<p.end), next=P.find(p=>p.start>t);
    const pname=p=>p.kind==='major'?`Major period (moon ${p.cause==='over'?'overhead':'underfoot'})`:`Minor period (moon${p.cause==='rise'?'rise':'set'})`;
    const dur=ms=>{ const m=Math.round(ms/6e4); return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`; };
    const light = day.sunrise&&t>=day.sunrise&&t<day.sunset ? 'Daylight' : day.legalStart&&t>=day.legalStart&&t<day.legalEnd ? 'Legal shooting light' : 'Dark, outside legal light';
    const lastMoon=[...day.moonEv].filter(e=>e.t<=t&&(e.type==='rise'||e.type==='set')).pop(), moonUp=lastMoon?(lastMoon.type==='rise'?'Moon is up':lastMoon.type==='set'?'Moon is down':''):'';
    const h=UIx.F&&UIx.F.hours[Math.min(23,Math.floor(min/60))], sc=h?h.score:null;
    const r=$('#dialread'); if (!r) return;
    r.innerHTML=`<div class="dialtime">${fmtT(t)}</div>
      <div class="dialstat ${inP?'on':''}">${inP?`<b>${pname(inP)}</b><span class="tiny">until ${fmtT(inP.end)} (${dur(inP.end-t)} left)</span>`:next?`<b>Between periods</b><span class="tiny">next: ${pname(next).toLowerCase()} at ${fmtT(next.start)}, in ${dur(next.start-t)}</span>`:'<b>No more solunar periods today</b>'}</div>
      <div class="small" style="margin-top:6px">${ic('light',16)} ${light}${moonUp?` · ${ic('moon',16)} ${moonUp}`:''}</div>
      ${sc!=null?`<div class="why" style="grid-template-columns:7.5em minmax(0,1fr) 2.5em;margin-top:8px"><span class="small">Hunt score</span><div class="meter"><i style="width:${sc}%;background:${!h.legal?'var(--line)':'var(--green2)'}"></i></div><b>${sc}</b></div>`:''}`;
  },
  bindDial(){
    const day=UIx.F&&UIx.F.day, sl=$('#dialt'), svg=$('#dial'); if (!day||!sl||!svg) return;
    const set=m=>{ m=Math.max(0,Math.min(1435,Math.round(m/5)*5)); sl.value=m; this.dialHand(day,m); };
    sl.oninput=()=>set(+sl.value);
    const nb=$('[data-dialnow]'); if (nb) nb.onclick=()=>set((Date.now()-day.d0)/6e4);
    // Drag around the dial: the angle from the center sets the time (midnight at the bottom, noon at the top)
    const fromEvent=e=>{ const b=svg.getBoundingClientRect(), x=(e.clientX-b.left)/b.width*280-140, y=(e.clientY-b.top)/b.height*280-140;
      let a=Math.atan2(y,x)-Math.PI/2; a=(a+4*Math.PI)%(2*Math.PI); return a/(2*Math.PI)*1440; };
    let drag=false;
    svg.onpointerdown=e=>{ drag=true; svg.setPointerCapture(e.pointerId); set(fromEvent(e)); };
    svg.onpointermove=e=>{ if (drag) set(fromEvent(e)); };
    svg.onpointerup=svg.onpointercancel=()=>{ drag=false; };
    set(+sl.value);
  },
  bindCharts(){ $$('[data-wxc]').forEach(b=>b.onclick=()=>{ UIx.wxChart=b.dataset.wxc; const c=$('#wxcharts'); if (c){ c.outerHTML=WX.chartsCard(); this.bindCharts(); } }); },
  bind(){
    this.bindCharts();
    this.bindDial();
    const bk=$('[data-bk]'); if (bk) bk.onclick=()=>{ Backup.download().then(go); };
    const bs=$('[data-bksnooze]'); if (bs) bs.onclick=()=>{ S.backupSnooze=Date.now()+3*DAY; Store.save(); go(); };
    $$('[data-day]').forEach(b=>b.onclick=()=>{ const fromList=!!b.closest('#weekcard'); UIx.dayOff=+b.dataset.day; UIx.hour=null; go(); if (fromList) window.scrollTo({top:0,behavior:calm()?'auto':'smooth'}); });
    $$('[data-mw]').forEach(el=>el.onchange=()=>{ S.manualWx[el.dataset.mw]= el.type==='number'?+el.value:el.value; Store.save(); go(); });
    $$('[data-sm]').forEach(b=>b.onclick=()=>{ UIx.stripMode=b.dataset.sm; go(); });
    $$('[data-hr]').forEach(b=>b.onclick=()=>{ UIx.hour=+b.dataset.hr; go(); });
    if (!UIx.alertsTried || Date.now()-UIx.alertsTried>15*6e4){ UIx.alertsTried=Date.now(); WX.loadAlerts().then(()=>{ if (WX.alerts.length && location.hash.replace('#','') in {'':1,forecast:1} && !$('.alert') && !$('.sheet')) go(); }); }
    $$('[data-tg]').forEach(b=>b.onclick=()=>{ S.deerTarget=b.dataset.tg; Store.save(); UIx.weekKey=null; go(); });
    $$('[data-setrut]').forEach(b=>b.onclick=()=>{ UIx.focusWt=true; UIx.wt=null; location.hash='setup'; });
    if (UIx.scrollTo){ const el=$(UIx.scrollTo); UIx.scrollTo=null; if (el) setTimeout(()=>{ el.scrollIntoView({block:'start'}); el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'),1600); },60); }
    const rt=$('[data-retry]'); if (rt) rt.onclick=async()=>{ rt.textContent='Trying…'; await Weather.load(true); go(); };
    const hc=$('.hcell.on'); if (hc){ const p=hc.parentElement; p.scrollLeft=hc.offsetLeft-p.clientWidth/2+hc.clientWidth/2; }
    const s=$('#strip'), F=UIx.F; if (!s) return;
    const draw=()=>{ if (s.clientWidth<60) return; const W=s.clientWidth, H=s.clientHeight, pl=4, pb=22, bw=(W-pl*2)/24, d0=F.day.d0, X=t=>pl+(t-d0)/HOUR*bw, narrow=W<520;
      let g='';
      for (const p of F.day.periods){ const a=Math.max(X(p.start),pl), b=Math.min(X(p.end),W-pl); if (b>a) g+=`<rect x="${a}" y="0" width="${b-a}" height="${H-pb}" fill="var(--brassbg)" opacity="${p.kind==='major'?.16:.08}" rx="4"/>`; }
      F.hours.forEach((h,i)=>{ const bh=Math.max(4,(H-pb-12)*h.score/100), x=pl+i*bw+1.5, inBest=F.best && h.t>F.best.start && h.t<F.best.end;
        g+=`<rect x="${x}" y="${H-pb-bh}" width="${bw-3}" height="${bh}" rx="3" fill="${!h.legal?'var(--line)':inBest?'var(--brassbg)':'var(--green2)'}" ${i===UIx.hour?'stroke="var(--ink)" stroke-width="2.5"':''}><title>${fmtH(h.t-HOUR/2)}: ${h.score}</title></rect>`;
        if (i%(narrow?6:3)===0) g+=`<text x="${x}" y="${H-6}" font-size="12" fill="var(--mute)">${fmtH(h.t-HOUR/2)}</text>`; });
      if (UIx.dayOff===0){ const x=X(Date.now()); g+=`<line x1="${x}" x2="${x}" y1="0" y2="${H-pb}" stroke="var(--blaze)" stroke-width="2.5"/>`; }
      s.innerHTML=g; };
    UIx.ro && UIx.ro.disconnect(); UIx.ro=new ResizeObserver(draw); UIx.ro.observe(s);
    s.onclick=e=>{ const r=s.getBoundingClientRect(); UIx.hour=Math.max(0,Math.min(23,Math.floor((e.clientX-r.left-4)/((r.width-8)/24)))); go(); };
  }
};

