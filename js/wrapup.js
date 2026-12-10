/* ===== Season wrap-up =====
   A summary of one season from the journal, scouting marks and range log: sits, deer seen, harvests,
   venison, best stands and conditions, and how the hunt score lined up with what you saw.
   A "season" runs August 1 to July 31 here, only so a fall-into-winter season stays together. */
const WrapUp = {
  key(t){ const d=new Date(t), y=d.getMonth()>=7?d.getFullYear():d.getFullYear()-1; return y; },
  label(y){ return `${y}–${String((y+1)%100).padStart(2,'0')} season`; },
  seasons(){ const s=new Set(S.log.map(e=>this.key(e.t))); s.add(this.key(Date.now())); return [...s].sort((a,b)=>b-a); },
  stats(y){
    const tg=S.species==='deer'?S.deerTarget:'any', seenT=e=>Calib.seenFor(e,tg), what=tg==='doe'?'does':tg==='buck'?'bucks':'deer';
    const L=S.log.filter(e=>this.key(e.t)===y), sum=(a,f)=>a.reduce((s,e)=>s+(+f(e)||0),0);
    const hours=sum(L,e=>e.hours), does=sum(L,e=>e.does), bucks=sum(L,e=>e.bucks), other=sum(L,e=>e.other), kills=L.filter(e=>e.harvest), meat=sum(kills,e=>(e.h||{}).meatLb);
    const avg=a=>a.length?sum(a,seenT)/a.length:0;
    // Best stand: needs 3 sits to count.
    const byStand={}; L.forEach(e=>{ if (!e.standId) return; (byStand[e.standId]=byStand[e.standId]||[]).push(e); });
    const stands=Object.entries(byStand).filter(([,a])=>a.length>=3).map(([id,a])=>({name:(S.stands.find(s=>s.id===id)||{}).name||'A deleted stand', n:a.length, avg:avg(a)})).sort((a,b)=>b.avg-a.avg);
    const tod={}; L.forEach(e=>{ const k=Scout.tod(e.t+(+e.hours||0)*HOUR/2); (tod[k]=tod[k]||[]).push(e); });
    const todR=Object.entries(tod).filter(([,a])=>a.length>=2).map(([k,a])=>({k,n:a.length,avg:avg(a)})).sort((a,b)=>b.avg-a.avg);
    const wk=L.filter(e=>{ const d=new Date(e.t).getDay(); return d>0&&d<6; }), we=L.filter(e=>{ const d=new Date(e.t).getDay(); return d===0||d===6; });
    const hi=L.filter(e=>e.score>=70), lo=L.filter(e=>e.score<55);
    const marks=(S.marks||[]).filter(m=>this.key(m.t)===y), mk={}; marks.forEach(m=>mk[m.type]=(mk[m.type]||0)+1);
    const groups=arr(S.rifles).flatMap(r=>arr(r.loads)).reduce((a,l)=>a+(l.groups||[]).filter(g=>this.key(g.t)===y).length,0);
    return {y, tg, what, L, hours, does, bucks, other, kills, meat, stands, todR, wk:{n:wk.length,avg:avg(wk)}, we:{n:we.length,avg:avg(we)},
      score:{hi:{n:hi.length,avg:avg(hi)}, lo:{n:lo.length,avg:avg(lo)}}, marks:mk, nMarks:marks.length, groups}; },
  open(){ let y=this.seasons()[0];
    const box=openSheet(`<div class="hd"><h2>Season wrap-up</h2><button class="ghost" data-x>Close</button></div><div id="wu_body"></div>`);
    const draw=()=>{ const s=this.stats(y), R=v=>Math.round(v*10)/10, kill=s.kills.map(e=>{ const h=e.h||{}; return [h.sex,h.points?`${h.points} pt`:'',h.weight?`${h.weight} lb`:'',h.age?`age ${h.age}`:'',new Date(e.t).toLocaleDateString([], {month:'short',day:'numeric'})].filter(Boolean).join(' · '); });
      box.querySelector('#wu_body').innerHTML=`${this.seasons().length>1?`<select id="wu_y" style="margin-bottom:10px">${this.seasons().map(v=>`<option value="${v}" ${v===y?'selected':''}>${this.label(v)}</option>`).join('')}</select>`:`<p class="small muted">${this.label(y)}</p>`}
        ${s.L.length?`<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${[[s.L.length,'sits'],[Math.round(s.hours),'hours'],[s.does+s.bucks+s.other,'deer seen'],[s.does,'does'],[s.bucks,'bucks'],[s.kills.length,'harvested']].map(([v,l])=>`<div class="card" style="margin:0;text-align:center;padding:10px 4px"><div class="big">${v}</div><div class="tiny muted">${l}</div></div>`).join('')}</div>
        ${s.meat?`<p class="small" style="margin:10px 0 0">${ic('drop',14)} <b>${Math.round(s.meat)} lb</b> of venison in the freezer.</p>`:''}
        ${kill.length?`<h3 style="font-size:16px;margin:14px 0 4px">Harvests</h3><ul class="small" style="padding-left:18px;margin:0">${kill.map(k=>`<li>${esc(k)}</li>`).join('')}</ul>`:''}
        <h3 style="font-size:16px;margin:14px 0 4px">What worked (${esc(s.what)} seen per sit)</h3><ul class="small" style="padding-left:18px;margin:0">
          ${s.stands.length?`<li>Best stand: <b>${esc(s.stands[0].name)}</b>, ${R(s.stands[0].avg)} per sit over ${s.stands[0].n} sits${s.stands[1]?` (next: ${esc(s.stands[1].name)}, ${R(s.stands[1].avg)})`:''}.</li>`:'<li>Best stand: needs 3 sits at a stand to compare.</li>'}
          ${s.todR.length?`<li>Best time: <b>${s.todR[0].k}s</b>, ${R(s.todR[0].avg)} per sit.</li>`:''}
          ${s.wk.n&&s.we.n?`<li>Weekdays ${R(s.wk.avg)} vs weekends ${R(s.we.avg)} per sit.</li>`:''}
          ${s.score.hi.n&&s.score.lo.n?`<li>Hunt score: sits scoring 70+ averaged <b>${R(s.score.hi.avg)}</b>, sits under 55 averaged <b>${R(s.score.lo.avg)}</b>${s.score.hi.avg>s.score.lo.avg?'. The score pointed the right way.':'. The score didn\'t line up this season, so your own patterns matter more here.'}</li>`:'<li>Hunt score check: needs sits with both high and low scores.</li>'}</ul>
        ${s.nMarks?`<h3 style="font-size:16px;margin:14px 0 4px">Scouting</h3><p class="small" style="margin:0">${Object.entries(s.marks).map(([k,n])=>`${n} ${(MARK_TYPES[k]||MARK_TYPES.other).label.toLowerCase()}${n>1&&!/s$/.test(MARK_TYPES[k]?.label||'')?'s':''}`).join(', ')}.</p>`:''}
        ${s.groups?`<p class="small" style="margin:8px 0 0">${s.groups} range group${s.groups>1?'s':''} logged.</p>`:''}
        <button class="brass wide" data-wushare style="margin-top:14px">${ic('chat',18)} Share my season</button>`
        :'<p class="small">No sits logged for this season yet. Log your sits in the Journal (or use Start my sit in the stand), and your wrap-up builds itself.</p>'}`;
      const sel=box.querySelector('#wu_y'); if (sel) sel.onchange=e=>{ y=+e.target.value; draw(); };
      const sh=box.querySelector('[data-wushare]'); if (sh) sh.onclick=()=>this.share(this.stats(y)); };
    draw(); },
  async share(s){
    try{ await document.fonts.ready; }catch(_){}
    const W=1080, H=1350, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
    const F=(w,z,f='Source Sans 3')=>`${w} ${z}px "${f}", sans-serif`, R=v=>Math.round(v*10)/10;
    x.fillStyle='#fbf7ec'; x.fillRect(0,0,W,H); x.fillStyle='#1f3a2b'; x.fillRect(0,0,W,240);
    x.fillStyle='#d8b46a'; x.font=F(600,76,'Oswald'); x.fillText('My season',60,118); x.fillStyle='#f4efe3'; x.font=F(400,40); x.fillText(this.label(s.y),60,186);
    const tiles=[[s.L.length,'sits'],[Math.round(s.hours),'hours'],[s.does+s.bucks+s.other,'deer seen'],[s.does,'does'],[s.bucks,'bucks'],[s.kills.length,'harvested']];
    tiles.forEach(([v,l],i)=>{ const cx=60+(i%3)*330, cy=290+Math.floor(i/3)*200; x.fillStyle='#f0eadc'; x.fillRect(cx,cy,300,170);
      x.fillStyle='#1f3a2b'; x.font=F(600,80,'Oswald'); x.fillText(String(v),cx+28,cy+100); x.fillStyle='#5e6a62'; x.font=F(500,32); x.fillText(l,cx+30,cy+145); });
    let yy=740; const line=(t,b)=>{ x.fillStyle='#1b2620'; x.font=F(b?700:400,38); let z=38; while (x.measureText(t).width>W-120&&z>20){ z--; x.font=F(b?700:400,z); } x.fillText(t,60,yy); yy+=62; };
    if (s.meat) line(`${Math.round(s.meat)} lb of venison in the freezer`,true);
    if (s.stands.length) line(`Best stand: ${s.stands[0].name} (${R(s.stands[0].avg)} ${s.what}/sit)`);
    if (s.todR.length) line(`Best time: ${s.todR[0].k}s`);
    if (s.wk.n&&s.we.n) line(`Weekdays ${R(s.wk.avg)} vs weekends ${R(s.we.avg)} ${s.what}/sit`);
    if (s.score.hi.n&&s.score.lo.n) line(`High-score sits ${R(s.score.hi.avg)} vs low-score ${R(s.score.lo.avg)} ${s.what}/sit`);
    if (s.nMarks) line(`${s.nMarks} scouting mark${s.nMarks===1?"":"s"}`);
    x.fillStyle='#5e6a62'; x.font=F(400,26); x.fillText(`Treeline · ${new Date().toLocaleDateString()}`,60,H-50);
    const blob=await new Promise(res=>c.toBlob(res,'image/png')), name=`treeline-season-${s.y}.png`, file=new File([blob],name,{type:'image/png'});
    try{ if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:'My season'}); return; } }catch(err){ if (err && err.name==='AbortError') return; }
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); toast('Saved to Downloads'); }
};
