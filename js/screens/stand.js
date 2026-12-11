/* ===== In the stand: one big answer, made for cold hands and low light ===== */
Screens.stand = { label:'In the stand',
  st:{yd:100, wind:0, from:'R', angle:false, tilt:null},
  // The sit in progress (saved, so closing the app doesn't lose your counts).
  sitCard(){ const s=S.sit;
    if (!s) return `<button class="brass" data-sitstart style="width:100%;min-height:58px;font-size:18px;margin-top:14px">${ic('clock',20)} Start my sit</button>`;
    const min=Math.max(0,Math.round((Date.now()-s.t)/6e4)), dur=min>=60?`${Math.floor(min/60)} h ${min%60} min`:`${min} min`;
    const btn=(k,lab)=>`<div class="sitc"><button class="sitplus" data-sitadd="${k}" aria-label="Add one ${lab}"><b>${s[k]||0}</b><span>+ ${lab}</span></button>${s[k]?`<button class="ghost sitminus" data-sitsub="${k}" aria-label="Remove one ${lab}">−1</button>`:''}</div>`;
    return `<div class="sitbox"><div class="small">Sitting for <b>${dur}</b>${s.standName?` at ${esc(s.standName)}`:''}</div>
      <div class="sitgrid">${btn('does','Doe')}${btn('bucks','Buck')}${btn('other','Other')}</div>
      <button class="ghost" data-sitmap style="width:100%;margin-top:10px">${ic('pin',16)} Mark where a deer was, on the map</button>
      <a href="#bible" style="text-decoration:none"><button class="ghost" style="width:100%;margin-top:8px">${ic('book',16)} Read the Bible</button></a>
      <button class="pri" data-sitend style="width:100%;min-height:52px;margin-top:10px">End sit and save to journal</button>
      <button class="ghost tiny" data-sitcancel style="margin-top:6px;min-height:34px">Discard this sit</button></div>`; },
  // Forecast wind right now, with where your scent goes.
  windNow(){ const w=Weather.at(Date.now()); if (!w||w.dir==null) return '';
    const to=compass((w.dir+180)%360), th=typeof Thermals!=='undefined'?Thermals.note(Date.now()):'';
    return `<div class="small" style="margin-top:10px">${WX.arrow(w.dir,22)} <b>${Math.round(w.wind)} mph from ${compass(w.dir)}</b>${w.gust&&w.gust-w.wind>=6?`, gusts ${Math.round(w.gust)}`:''} · your scent drifts ${to}${th?`<div class="tiny muted" style="margin-top:2px">${esc(th)}</div>`:''}</div>`; },
  render(){
    const r=rifle(), l=curLoad(), z=this.st, stand=S.stands.find(x=>x.id===S.activeStandId), ok=+l.bc>0&&+l.mv>0;
    const day=Astro.day(midnight(0),S.location.lat,S.location.lon,S.legalMin,CONFIG.solunar), now=Date.now();
    let light=''; if (day.legalStart&&day.legalEnd){ if (now<day.legalStart) light=`Legal light in ${Math.ceil((day.legalStart-now)/6e4)} min`; else if (now<day.legalEnd) light=`Legal light ends in ${Math.floor((day.legalEnd-now)/6e4)} min`; else light='Past legal light'; }
    let main='Add BC and velocity in the Locker', sub='', marks='', extra=[];
    if (ok){ const ang=z.tilt!=null?z.tilt:z.angle&&stand&&stand.height?-Math.atan(stand.height/(z.yd*3))/DEG:0;
      const x=tbl(r,l,{...S.env,windMph:z.wind,windClock:z.from==='R'?3:9,inclineDeg:ang},[z.yd])[0];
      if (x){ const up=Math.round(x.upClicks); main=Math.abs(x.dropIn)<.75?'DEAD ON':`HOLD ${r1(Math.abs(x.dropIn))}" ${x.dropIn<0?'HIGH':'LOW'}`;
        const hm=holdMarks(r,-x.dropIn,z.yd); if (hm && Math.abs(hm.marks)>=.25) marks=marksText(hm, hm.units>0?'below center':'above center');
        sub=`or dial ${up===0?'nothing':`${up>0?'UP':'DOWN'} ${Math.abs(up)}`}${Math.abs(x.driftIn)>=.75?` · wind: hold ${r1(Math.abs(x.driftIn))}" ${x.driftIn<0?'right':'left'}`:''}${ang?` · ${Math.abs(Math.round(ang))}° ${ang<0?'down':'up'}`:''}`;
        // A walking deer (about 3 mph) moves while the bullet is in the air; lead = speed × flight time.
        if (z.yd>=100){ const lead=52.8*x.time; if (lead>=2) extra.push(`Walking deer: lead about ${Math.round(lead)}" ahead of the shoulder (${r1(x.time)} s flight). Better to wait for it to stop.`); }
        // How much a 3 mph wind misread would move it.
        if (z.wind>0){ const y=tbl(r,l,{...S.env,windMph:z.wind+3,windClock:z.from==='R'?3:9,inclineDeg:ang},[z.yd])[0]; const d=y?Math.abs(y.driftIn-x.driftIn):0;
          if (d>=1) extra.push(`If the wind is 3 mph off, it moves about ${r1(d)}" sideways.`); } } }
    const chip=(k,v,lab)=>`<button class="${z[k]===v?'on':''}" data-sd="${k}|${v}">${lab}</button>`;
    return `<div class="wrap" style="text-align:center">
      <div class="row between"><a href="#forecast" style="text-decoration:none"><button class="ghost">Back</button></a><span class="small" style="color:var(--blaze)">${esc(light)}</span></div>
      ${this.sitCard()}${this.windNow()}
      <div class="small muted" style="margin-top:12px">${esc(r.name)} · ${esc(l.name)}</div>
      <div class="os" style="font-size:clamp(46px,14vw,84px);margin:20px 0 6px;color:#d8b46a">${esc(main)}</div><div class="small" style="min-height:1.5em">${esc(sub)}</div>${marks?`<div class="small" style="margin-top:6px;color:#d8b46a;font-weight:600">Reticle: ${esc(marks)}</div>`:''}${extra.map(t=>`<div class="tiny" style="margin-top:6px;opacity:.85">${esc(t)}</div>`).join('')}${ok?(()=>{ const n=Hunting.noteFor(r,l,z.yd); return n?`<div class="small" style="margin-top:8px;padding:6px 10px;border-radius:8px;${n.bad?'background:#5a1d14;color:#ffd9d0':'background:#1d4a30;color:#d6f5e0'}">${esc(n.text)}</div>`:''; })():''}
      <div style="display:grid;grid-template-columns:auto auto minmax(0,1fr) auto auto;gap:6px;align-items:center;margin:22px 0 8px"><button style="padding:0 10px" data-step="-25" aria-label="25 yards closer">−25</button><button style="padding:0 12px" data-step="-5" aria-label="5 yards closer">−5</button><button class="os ydtap" data-ydtype aria-label="${z.yd} yards. Tap to type a rangefinder distance">${z.yd}<span style="font-size:18px"> yd</span><span class="tiny" style="display:block;font-family:inherit;opacity:.75">tap to type</span></button><button style="padding:0 12px" data-step="5" aria-label="5 yards farther">+5</button><button style="padding:0 10px" data-step="25" aria-label="25 yards farther">+25</button></div>
      <div class="chips" style="justify-content:center">${[25,50,75,100,150,200,250,300].map(y=>chip('yd',y,y)).join('')}</div>
      <div class="small muted" style="margin-top:16px">Wind (mph)</div><div class="chips" style="justify-content:center">${[0,5,10,15,20].map(w=>chip('wind',w,w)).join('')}</div>
      ${z.wind?`<div class="chips" style="justify-content:center;margin-top:6px">${chip('from','L','From left')}${chip('from','R','From right')}</div>`:''}
      ${stand&&stand.height&&z.tilt==null?`<div style="margin-top:14px">${chip('angle',!z.angle,z.angle?`Using ${stand.height} ft stand angle`:`Add ${stand.height} ft stand angle`)}</div>`:''}
      <div style="margin-top:10px">${z.tilt!=null?`<button class="on" data-tiltclear>Measured ${Math.abs(Math.round(z.tilt))}° ${z.tilt<0?'down':'up'} · tap to clear</button>`:`<button class="ghost" data-tilt>${ic('target',16)} Measure the angle with my phone</button>`}</div>
      <button data-markshot style="margin-top:22px;width:100%;min-height:58px;background:var(--blaze,#e0662b);color:#fff;border:0;font-weight:700;font-size:18px">${ic('target',20)} Mark a shot</button>
      ${(S.shots||[]).some(x=>x.status==='open')?`<a href="#recover" style="text-decoration:none"><button class="ghost" style="margin-top:8px;width:100%">Open recovery map</button></a>`:''}
      <p class="tiny muted" style="margin-top:22px">Based on your ${r.zeroYd}-yd zero. Confirm on paper before the season.</p></div>`;
  },
  // Angle shots: lay the phone's long edge along your line of sight to the deer. Uses the tilt sensor.
  async measureTilt(){
    try{ if (typeof DeviceOrientationEvent!=='undefined' && DeviceOrientationEvent.requestPermission){ const p=await DeviceOrientationEvent.requestPermission(); if (p!=='granted'){ toast('Motion access was not allowed'); return; } } }catch(e){}
    let cur=null; const box=openSheet(`<div class="hd"><h2>Measure the angle</h2><button class="ghost" data-x>Close</button></div>
      <p class="small">Hold the phone flat, screen up, and sight along its top edge so the edge points at the deer. Then tap <b>Use this angle</b>.</p>
      <div class="os" id="tiltv" style="font-size:64px;text-align:center;margin:16px 0">—</div>
      <button class="pri wide" data-tiltok style="min-height:60px;font-size:20px" disabled>Use this angle</button>
      <p class="tiny muted" style="margin-top:10px">Phone sensors are good to a degree or two. Inside about 200 yards, angle changes the hold only slightly.</p>`);
    const h=ev=>{ if (ev.beta==null) return; // beta: 0 = flat; top edge raised = positive (uphill), lowered = negative (downhill)
      cur=Math.max(-60,Math.min(60,ev.beta));
      const el=box.querySelector('#tiltv'); if (!el){ window.removeEventListener('deviceorientation',h); return; }
      el.textContent=`${Math.abs(Math.round(cur))}° ${cur<0?'down':cur>0?'up':''}`; box.querySelector('[data-tiltok]').disabled=false; };
    window.addEventListener('deviceorientation',h);
    setTimeout(()=>{ if (cur==null && box.isConnected) box.querySelector('#tiltv').textContent='No tilt sensor found'; },2500);
    box.querySelector('[data-tiltok]').onclick=()=>{ window.removeEventListener('deviceorientation',h); this.st.tilt=Math.round(cur); box.remove(); go(); };
    box.querySelector('[data-x]').addEventListener('click',()=>window.removeEventListener('deviceorientation',h)); },
  bind(){
    const z=this.st;
    $('[data-markshot]').onclick=()=>Screens.recover.mark(z.yd);
    const sb=$('[data-sitstart]'); if (sb) sb.onclick=()=>{ const st=S.stands.find(x=>x.id===S.activeStandId); S.sit={t:Date.now(),standId:st?st.id:null,standName:st?st.name:'',does:0,bucks:0,other:0}; Store.save(); go(); };
    $$('[data-sitadd]').forEach(b=>b.onclick=()=>{ S.sit[b.dataset.sitadd]=(S.sit[b.dataset.sitadd]||0)+1; Store.save(); try{ navigator.vibrate&&navigator.vibrate(30); }catch(e){} go(); });
    $$('[data-sitsub]').forEach(b=>b.onclick=()=>{ const k=b.dataset.sitsub; S.sit[k]=Math.max(0,(S.sit[k]||0)-1); Store.save(); go(); });
    const se=$('[data-sitend]'); if (se) se.onclick=()=>{ const s=S.sit, hrs=Math.max(.5,Math.round((Date.now()-s.t)/HOUR*2)/2);
      Screens.journal.edit({t:s.t, standId:s.standId, hours:hrs, bucks:s.bucks, does:s.does, other:s.other, photos:[], h:{}});
      S.sit=null; Store.save(); };
    const sm=$('[data-sitmap]'); if (sm) sm.onclick=()=>Scout.fromStand({});
    const sc=$('[data-sitcancel]'); if (sc) sc.onclick=e=>{ const b=e.currentTarget; if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Tap again to discard'; return; } S.sit=null; Store.save(); go(); };
    const tb=$('[data-tilt]'); if (tb) tb.onclick=()=>this.measureTilt();
    const tc=$('[data-tiltclear]'); if (tc) tc.onclick=()=>{ z.tilt=null; go(); };
    clearInterval(UIx.sitTimer); if (S.sit) UIx.sitTimer=setInterval(()=>{ if (location.hash.replace('#','')==='stand' && !$('.sheet')) go(); else clearInterval(UIx.sitTimer); },60000);
    $('[data-ydtype]').onclick=()=>{ const box=openSheet(`<div class="hd"><h2>Rangefinder distance</h2><button class="ghost" data-x>Close</button></div>
        <input id="yd_in" type="number" inputmode="numeric" min="10" max="1000" value="${z.yd}" style="font-size:44px;text-align:center;min-height:80px">
        <button class="pri wide" data-ydok style="margin-top:12px;min-height:60px;font-size:20px">Show my hold</button>`);
      const inp=box.querySelector('#yd_in'); setTimeout(()=>{ inp.focus(); inp.select(); },60);
      const ok=()=>{ const v=Math.round(+inp.value); if (v>=10&&v<=1000){ z.yd=v; box.remove(); go(); } else toast('Enter 10 to 1,000 yards'); };
      box.querySelector('[data-ydok]').onclick=ok; inp.onkeydown=e=>{ if (e.key==='Enter') ok(); }; };
    $$('[data-step]').forEach(b=>b.onclick=()=>{ z.yd=Math.max(10,Math.min(1000,z.yd+ +b.dataset.step)); go(); });
    $$('[data-sd]').forEach(b=>b.onclick=()=>{ const [k,v]=b.dataset.sd.split('|'); z[k]= k==='from'?v : k==='angle'?v==='true' : +v; go(); });
    try{ if (navigator.wakeLock && !UIx.wl) navigator.wakeLock.request('screen').then(w=>{ UIx.wl=w; w.addEventListener('release',()=>UIx.wl=null); }).catch(()=>{}); }catch(e){}
  }
};

