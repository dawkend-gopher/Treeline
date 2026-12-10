/* ===== Range sessions =====
   Log where your groups really hit at known distances. Treeline compares them with its
   prediction, and finds the velocity that best explains every group you've shot
   (long groups count most, since they tell the most about speed).
   Groups are stored on the load: load.groups = [{id,t,yd,clicks,inch,tempF,altFt,notes}]. */
const RangeLog = {
  envFor(g){ return {...S.env, tempF:g.tempF??S.env.tempF, altFt:g.altFt??S.env.altFt, windMph:0, inclineDeg:0}; },
  // Inches the elevation dial moved the impact at this distance (+ = up).
  dialIn(r,g){ return (+g.clicks||0)*(+r.clickValue||.25)*(+r.trackFactor||1)*Ballistics.inPerUnit(r.clickUnit,g.yd); },
  // Where the bullet should land with the dial at 0 (inches vs. point of aim) for velocity v.
  predict(r,l,g,v,k=1){ const L=Lp(r,l), x=Ballistics.table(r,{...L,mv:v,bc:L.bc*k},this.envFor(g),[+g.yd])[0]; return x?x.dropIn:null; },
  // What you saw, converted to "dial at 0" so every group can be compared on one curve.
  actual(r,g){ return +g.inch - this.dialIn(r,g); },
  err(r,l,v,k=1){ const G=(l.groups||[]); let s=0, w=0;
    for (const g of G){ const p=this.predict(r,l,g,v,k); if (p==null) continue; const wt=Math.max(.2,(+g.yd/100)**2); s+=wt*(p-this.actual(r,g))**2; w+=wt; }
    return w?Math.sqrt(s/w):null; },
  // Golden-section search for the speed with the smallest weighted miss.
  fit(r,l){ const G=(l.groups||[]).filter(g=>+g.yd>=150); if (!G.length) return null;
    const base=effMV(r,l).v; let a=base*.8, b=base*1.2; const phi=(Math.sqrt(5)-1)/2;
    let c=b-phi*(b-a), d=a+phi*(b-a), fc=this.err(r,l,c), fd=this.err(r,l,d);
    for (let i=0;i<40;i++){ if (fc<fd){ b=d; d=c; fd=fc; c=b-phi*(b-a); fc=this.err(r,l,c); } else { a=c; c=d; fc=fd; d=a+phi*(b-a); fd=this.err(r,l,d); } }
    const v=Math.round((a+b)/2); return {v, base, before:this.err(r,l,base), after:this.err(r,l,v), n:G.length, edge:v<=base*.81||v>=base*1.19}; },
  /* Two-number truing: with groups at two well-separated distances (one 350+ yd), velocity and BC can be told
     apart, since speed mostly shows up close and BC mostly shows up far. Solved by alternating one-number searches. */
  golden(f,a,b,n=28){ const phi=(Math.sqrt(5)-1)/2; let c=b-phi*(b-a), d=a+phi*(b-a), fc=f(c), fd=f(d);
    for (let i=0;i<n;i++){ if (fc<fd){ b=d; d=c; fd=fc; c=b-phi*(b-a); fc=f(c); } else { a=c; c=d; fc=fd; d=a+phi*(b-a); fd=f(d); } } return (a+b)/2; },
  fit2(r,l){ const G=(l.groups||[]).filter(g=>+g.yd>=150), ys=G.map(g=>+g.yd); if (G.length<2||Math.max(...ys)<350||Math.max(...ys)-Math.min(...ys)<150) return null;
    const key=JSON.stringify([G,effMV(r,l).v,Lp(r,l).bc,r.zeroYd,r.trackFactor]); if (this._k===key) return this._f;
    const base=effMV(r,l).v; let v=base, k=1;
    // Nested search: for each trial BC factor, find the best speed; keep the pair with the smallest miss.
    const bestV=kk=>this.golden(x=>this.err(r,l,x,kk),base*.85,base*1.15,22);
    k=this.golden(kk=>this.err(r,l,bestV(kk),kk),.8,1.2,20); v=bestV(k);
    const one=this.fit(r,l), res={v:Math.round(v), k:Math.round(k*1000)/1000, after:this.err(r,l,v,k), oneAfter:one?one.after:null, edge:k<=.81||k>=1.19||v<=base*.86||v>=base*1.14};
    this._k=key; this._f=res; return res; },

  chart(r,l,fitV){
    const G=l.groups||[], base=effMV(r,l).v, maxYd=Math.max(300,...G.map(g=>+g.yd))*1.1, W=340, H=190, P={l:36,r:10,t:12,b:26};
    const yds=[]; for (let y=25; y<=maxYd; y+=Math.max(10,Math.round(maxYd/30))) yds.push(Math.round(y));
    const line=v=>Ballistics.table(r,{...Lp(r,l),mv:v},{...S.env,windMph:0,inclineDeg:0},yds);
    const L1=line(base), L2=fitV&&Math.abs(fitV-base)>=5?line(fitV):null, pts=G.map(g=>({yd:+g.yd,y:this.actual(r,g)}));
    const ys=[...L1.map(x=>x.dropIn),...(L2||[]).map(x=>x.dropIn),...pts.map(p=>p.y),2], lo=Math.min(...ys)-2, hi=Math.max(...ys)+2;
    const X=yd=>P.l+(yd/maxYd)*(W-P.l-P.r), Y=v=>P.t+(hi-v)/(hi-lo)*(H-P.t-P.b), path=L=>L.map((x,i)=>`${i?'L':'M'}${X(x.yd).toFixed(1)},${Y(x.dropIn).toFixed(1)}`).join('');
    let ticks=''; const stepY=Math.max(2,Math.ceil((hi-lo)/5/2)*2); for (let v=Math.ceil(lo/stepY)*stepY; v<=hi; v+=stepY) ticks+=`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${P.l-4}" y="${Y(v)+3}" font-size="9" text-anchor="end" fill="var(--muted)">${v}"</text>`;
    for (let yd=100; yd<maxYd; yd+=100) ticks+=`<text x="${X(yd)}" y="${H-8}" font-size="9" text-anchor="middle" fill="var(--muted)">${yd}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Predicted bullet path compared with your logged groups">${ticks}
      <line x1="${P.l}" x2="${W-P.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ink)" stroke-width=".8"/>
      <path d="${path(L1)}" fill="none" stroke="var(--green2)" stroke-width="2"/>
      ${L2?`<path d="${path(L2)}" fill="none" stroke="var(--brassbg)" stroke-width="2" stroke-dasharray="5 4"/>`:''}
      ${pts.map(p=>`<circle cx="${X(p.yd)}" cy="${Y(p.y)}" r="4.5" fill="var(--ox)" stroke="#fff" stroke-width="1.5"/>`).join('')}</svg>
      <div class="tiny muted" style="display:flex;gap:12px;flex-wrap:wrap"><span><b style="color:var(--green2)">━</b> predicted at ${base} fps</span>${L2?`<span><b style="color:var(--brassbg)">╍</b> best fit ${fitV} fps</span>`:''}<span><b style="color:var(--ox)">●</b> your groups (dial at zero)</span></div>`; },

  card(r,l){
    const G=[...(l.groups||[])].sort((a,b)=>a.yd-b.yd), f=this.fit(r,l), base=effMV(r,l).v;
    const rows=G.map(g=>{ const p=this.predict(r,l,g,base), a=this.actual(r,g), off=p==null?null:a-p;
      return `<div class="small" style="display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;border-top:1px solid var(--line);padding:8px 0">
        <span><b>${g.yd} yd</b>${+g.clicks?` · dialed ${g.clicks>0?'up':'down'} ${Math.abs(g.clicks)}`:''} · hit ${r1(Math.abs(g.inch))}" ${g.inch>=0?'high':'low'}</span>
        <button class="ghost" style="min-height:34px;padding:0 12px;grid-row:span 2" data-gdel="${g.id}" aria-label="Delete this group">×</button>
        <span class="${off!=null&&Math.abs(off)>=1?'warnc':'muted'}">${off==null?'':Math.abs(off)<.5?'Right where predicted':`${r1(Math.abs(off))}" ${off>0?'higher':'lower'} than predicted`}</span></div>`; }).join('');
    let verdict='';
    if (f){ verdict = f.edge ? `<div class="warn small">Your groups don't line up with any sensible speed for this load. Double-check the zero distance, click value and the distances you logged.</div>`
      : `<div class="callout small">From ${f.n} group${f.n>1?'s':''} at 150 yd or more, your load acts like <b>${f.v} fps</b> (${f.v>=f.base?'+':''}${f.v-f.base} vs. the ${f.base} fps in use). Predictions would miss by about <b>${r1(f.after)}"</b> instead of ${r1(f.before)}".
        ${Math.abs(f.v-f.base)>=10?`<div class="row" style="margin-top:8px"><button class="pri" data-gapply="${f.v}">Use ${f.v} fps</button></div>`:'<div style="margin-top:4px">Your current speed already fits well. Nothing to change.</div>'}</div>`; }
    else if (G.length) verdict=`<p class="small muted">Log a group at 150 yd or farther and Treeline can check your velocity. Close groups mostly show your zero.</p>`;
    const f2=f&&!f.edge?this.fit2(r,l):null;
    if (f2 && !f2.edge && Math.abs(f2.k-1)>=.02 && f2.oneAfter!=null && f2.after<f2.oneAfter-.25)
      verdict+=`<div class="callout small" style="margin-top:8px">Your groups at different distances suggest the BC is off too. <b>${f2.v} fps</b> with the BC ${f2.k<1?'lowered':'raised'} ${Math.round(Math.abs(f2.k-1)*100)}% (to ${r1(Lp(r,l).bc*f2.k*1000)/1000}) fits best, missing by about <b>${r1(f2.after)}"</b>.
        <div class="row" style="margin-top:8px"><button class="pri" data-gapply2="${f2.v}|${f2.k}">Use both</button></div></div>`;
    else if (f && !f.edge && G.filter(g=>+g.yd>=150).length) verdict+=`<p class="tiny muted" style="margin-top:6px">${this.fit2(r,l)?'At these distances a corrected speed alone explains your groups, so the BC is left as is.':'Groups at well-spread distances can also check your BC.'} A wrong BC only shows up clearly past about 600 yd, and inside that range the corrected speed absorbs it.</p>`;
    verdict+=`<div class="row" style="margin-top:10px"><button class="ghost" data-track>${ic('scope',18)} Check scope clicks</button>${+r.trackFactor&&+r.trackFactor!==1?`<span class="small">Clicks corrected ×${r.trackFactor} <button class="ghost" style="min-height:34px;padding:0 10px" data-trackreset>Reset</button></span>`:''}</div>`;
    return `<div class="card" id="rangelog"><div class="hd"><h3>${ic('target')} Range sessions</h3>${q('groups')}</div>
      <p class="small muted" style="margin:4px 0 8px">Shoot a group at a known distance, measure how far the center is above or below where you aimed, and log it here. Treeline learns your real velocity from them.</p>
      ${G.length?this.chart(r,l,f&&!f.edge?f.v:null):''}${verdict}${rows}
      <div class="row" style="margin-top:10px"><button class="brass" data-glog>${ic('plus',18)} Log a group</button><button data-gphoto>${ic('camera',18)} From a photo</button></div></div>`; },

  add(){ const r=rifle(), l=curLoad();
    const box=openSheet(`<div class="hd"><h2>Log a group</h2><button class="ghost" data-x>Close</button></div>
      <p class="small muted">${esc(r.name)} · ${esc(l.name)}</p>
      <div class="f2"><div><label for="g_yd">Distance (yd)</label><input id="g_yd" type="number" inputmode="numeric" value="${UIx.gYd||300}"></div>
        <div><label for="g_c">Clicks dialed up</label><input id="g_c" type="number" inputmode="numeric" value="0"><div class="tiny muted">0 if you held on with your zero</div></div>
        <div><label for="g_in">Group center (inches)</label><input id="g_in" type="number" inputmode="decimal" step=".25" min="0" placeholder="3.5"></div>
        <div><label for="g_hl">Above or below aim</label><select id="g_hl"><option value="-1">Below</option><option value="1">Above</option></select></div>
        <div><label for="g_t">Temperature (°F)</label><input id="g_t" type="number" inputmode="numeric" value="${S.env.tempF}"></div>
        <div><label for="g_a">Elevation (ft)</label><input id="g_a" type="number" inputmode="numeric" value="${S.env.altFt}"></div></div>
      <label for="g_n">Notes</label><input id="g_n" placeholder="5 shots, calm morning">
      <p class="tiny muted">Measure from your point of aim to the center of the group, not to a single shot. Calm days give the cleanest numbers.</p>
      <button class="pri wide" data-gsave>Save group</button>`);
    box.querySelector('[data-gsave]').onclick=()=>{ const v=id=>box.querySelector('#'+id).value, yd=+v('g_yd');
      if (!(yd>=25&&yd<=1500) || v('g_in')===''){ toast('Enter the distance and how far the group was from your aim'); return; }
      UIx.gYd=yd; l.groups=(l.groups||[]).concat({id:uid(), t:Date.now(), yd, clicks:+v('g_c')||0, inch:Math.abs(+v('g_in'))*+v('g_hl'), tempF:+v('g_t'), altFt:+v('g_a'), notes:v('g_n')});
      Store.save(); box.remove(); toast('Group logged'); go(); setTimeout(()=>{ const c=$('#rangelog'); if (c) c.scrollIntoView({block:'start',behavior:calm()?'auto':'smooth'}); },60); }; },
  /* Tall-target test: dial a known number of clicks, shoot (or measure the reticle move) on a tall target,
     and compare how far the impact actually moved with how far the label says it should. */
  trackTest(){ const r=rifle(), u=r.clickUnit;
    const box=openSheet(`<div class="hd"><h2>Check your scope's clicks</h2><button class="ghost" data-x>Close</button></div>
      <p class="small">At a measured distance, aim at the same spot, shoot a group, dial <b>up</b> a lot of clicks (30–60), shoot again at the same aim point, and measure between the two group centers. A long dial move shows small errors that a few clicks would hide.</p>
      <div class="f2"><div><label for="tt_yd">Distance (yd)</label><input id="tt_yd" type="number" inputmode="numeric" value="100"></div>
        <div><label for="tt_c">Clicks dialed</label><input id="tt_c" type="number" inputmode="numeric" value="40"></div>
        <div><label for="tt_in">Measured move (in)</label><input id="tt_in" type="number" inputmode="decimal" step=".05"></div></div>
      <div id="tt_out" class="small" style="min-height:1.4em;margin-top:8px"></div>
      <button class="pri wide" data-ttsave>Save correction</button>`);
    const calc=()=>{ const yd=+box.querySelector('#tt_yd').value, c=+box.querySelector('#tt_c').value, m=+box.querySelector('#tt_in').value;
      const exp=c*(+r.clickValue)*Ballistics.inPerUnit(u,yd); if (!(yd>0&&c>0&&m>0)) return null;
      const f=Math.round(m/exp*1000)/1000; box.querySelector('#tt_out').innerHTML=`Expected ${r1(exp)}", measured ${r1(m)}": your clicks move <b>${Math.round(Math.abs(f-1)*1000)/10}% ${f>1?'more':'less'}</b> than labeled${Math.abs(f-1)<.01?' (within 1%, so no correction needed)':''}.${f<.85||f>1.15?' <b style="color:var(--ox)">That\'s a big error. Re-measure before saving, and check the distance and click value.</b>':''}`; return f; };
    box.querySelectorAll('input').forEach(i=>i.oninput=calc);
    box.querySelector('[data-ttsave]').onclick=()=>{ const f=calc(); if (!f){ toast('Fill in all three numbers'); return; } if (f<.8||f>1.2){ toast('That correction is too large to trust'); return; }
      r.trackFactor=Math.abs(f-1)<.01?undefined:f; Store.save(); box.remove(); toast(Math.abs(f-1)<.01?'Your clicks are true. No correction needed.':`Clicks corrected ×${f}`); go(); }; },
  bind(){ const l=curLoad();
    const a=$('[data-glog]'); if (a) a.onclick=()=>this.add();
    const gp=$('[data-gphoto]'); if (gp) gp.onclick=()=>GroupPhoto.open({yd:UIx.gYd||300});
    $$('[data-gdel]').forEach(b=>b.onclick=()=>{ if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Delete?'; return; } l.groups=(l.groups||[]).filter(g=>g.id!==b.dataset.gdel); Store.save(); go(); });
    const ap2=$('[data-gapply2]'); if (ap2) ap2.onclick=()=>{ const [v,k]=ap2.dataset.gapply2.split('|').map(Number); l.mvTrued=v; l.bcScale=Math.round((+l.bcScale||1)*k*1000)/1000; Store.save(); toast(`Now using ${v} fps and BC ×${l.bcScale}`); go(); };
    const tr=$('[data-track]'); if (tr) tr.onclick=()=>this.trackTest();
    const trr=$('[data-trackreset]'); if (trr) trr.onclick=()=>{ delete rifle().trackFactor; Store.save(); go(); };
    const ap=$('[data-gapply]'); if (ap) ap.onclick=()=>{ l.mvTrued=+ap.dataset.gapply; Store.save(); toast(`Now using ${l.mvTrued} fps for this load`); go(); }; }
};
