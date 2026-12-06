/* ===== Shot marker and recovery =====
   Right after a shot, mark where the animal stood (your spot + direction + distance).
   Later, the recovery map walks you to it with live GPS and lets you drop blood/sign
   points to build a trail. Shots are stored in S.shots. */
const Compass = {
  heading:null, on:false,
  // Phones report direction differently: iPhone gives a compass heading, Android gives an angle to convert.
  handler(e){ let h=null; if (e.webkitCompassHeading!=null) h=e.webkitCompassHeading; else if (e.absolute!==false && e.alpha!=null) h=360-e.alpha;
    if (h==null) return; const turn=(screen.orientation&&screen.orientation.angle)||0; Compass.heading=(h+turn+360)%360; Compass.onchange&&Compass.onchange(Compass.heading); },
  async start(cb){ this.onchange=cb;
    try{ if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission==='function'){ const p=await DeviceOrientationEvent.requestPermission(); if (p!=='granted') return false; } }catch(e){ return false; }
    if (this.on) return true; this.on=true;
    window.addEventListener('deviceorientationabsolute',this.handler); window.addEventListener('deviceorientation',this.handler); return true; },
  stop(){ this.on=false; this.onchange=null; window.removeEventListener('deviceorientationabsolute',this.handler); window.removeEventListener('deviceorientation',this.handler); }
};
const bearing=(a,b)=>{ const f1=a[0]*DEG, f2=b[0]*DEG, dl=(b[1]-a[1])*DEG; return (Math.atan2(Math.sin(dl)*Math.cos(f2), Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))/DEG+360)%360; };
const REACTIONS = ['','Dropped on the spot','Ran hard','Mule-kicked','Hunched up and walked off','Ran off, normal gait','Not sure / didn\'t see'];

Screens.recover = { label:'Recovery',
  shot(){ return (S.shots||[]).find(x=>x.id===UIx.shotId) || null; },

  /* ---------- Mark a shot (opened from the In the stand screen or the Stands list) ---------- */
  mark(yd){
    const stand=S.stands.find(x=>x.id===S.activeStandId&&x.lat), d={from:stand?[stand.lat,stand.lon]:null, src:stand?`${stand.name}`:'', brg:null, yd:yd||100};
    const box=openSheet(`<div class="hd"><h2>Mark a shot</h2><button class="ghost" data-x>Close</button></div>
      <p class="small">Do this right away, while you still have the spot. ${q('shotmark')}</p>
      <label>Where you shot from</label><div class="row"><span class="small" id="sm_from" style="flex:1">${stand?`${ic('tree',16)} ${esc(stand.name)}`:'Not set yet'}</span><button data-smgps>${ic('pin',18)} Use my GPS</button></div>
      <label>Direction to the animal</label>
      <div class="row"><button class="brass" data-smcomp>Use phone compass</button><span class="os" id="sm_brg" style="font-size:28px;flex:1;text-align:center">—</span></div>
      <p class="tiny muted" id="sm_ch">Point the top of your phone at where the animal stood, then tap "Lock direction".</p>
      <div class="chips" id="sm_dirs">${DIRS.map((n,i)=>`<button data-smd="${i*45}">${n}</button>`).join('')}</div>
      <div class="f2"><div><label for="sm_yd">Distance (yd)</label><input id="sm_yd" type="number" inputmode="numeric" value="${d.yd}"></div>
        <div><label for="sm_re">What it did</label><select id="sm_re">${REACTIONS.map(x=>`<option>${esc(x)}</option>`).join('')}</select></div></div>
      <label for="sm_no">Notes</label><input id="sm_no" placeholder="Broadside, ran toward the creek">
      <button class="pri wide" data-smsave style="margin-top:12px">Save and open recovery map</button>`);
    const setB=b=>{ d.brg=Math.round(b)%360; box.querySelector('#sm_brg').textContent=`${d.brg}° ${compass(d.brg)}`; };
    box.querySelectorAll('[data-smd]').forEach(b=>b.onclick=()=>{ Compass.stop(); setB(+b.dataset.smd); });
    const cb=box.querySelector('[data-smcomp]');
    cb.onclick=async()=>{ if (Compass.on){ Compass.stop(); cb.textContent='Use phone compass'; return; }
      const ok=await Compass.start(h=>setB(h)); if (!ok){ toast('This phone didn\'t allow the compass. Pick a direction below.'); return; }
      cb.textContent='Lock direction'; setTimeout(()=>{ if (Compass.heading==null){ Compass.stop(); cb.textContent='Use phone compass'; toast('No compass reading. Pick a direction below.'); } },2500); };
    box.querySelector('[data-smgps]').onclick=()=>{ if (!navigator.geolocation){ toast('No GPS on this device'); return; }
      box.querySelector('#sm_from').textContent='Finding you…';
      navigator.geolocation.getCurrentPosition(p=>{ d.from=[p.coords.latitude,p.coords.longitude]; d.acc=p.coords.accuracy; d.src='GPS';
        box.querySelector('#sm_from').textContent=`GPS fix (±${Math.round(p.coords.accuracy*1.094)} yd)`; },
        ()=>{ box.querySelector('#sm_from').textContent='Couldn\'t get GPS. Pick your stand on the Stands tab first, or try again.'; },{enableHighAccuracy:true,timeout:15000}); };
    box.querySelector('[data-x]').addEventListener('click',()=>Compass.stop());
    box.querySelector('[data-smsave]').onclick=()=>{ const yd=+box.querySelector('#sm_yd').value;
      if (!d.from){ toast('Set where you shot from first'); return; } if (d.brg==null){ toast('Set the direction to the animal'); return; } if (!(yd>0)){ toast('Enter the distance'); return; }
      Compass.stop(); const at=Geo.dest(d.from[0],d.from[1],d.brg,yd*.9144);
      const s={id:uid(), t:Date.now(), from:d.from, src:d.src, acc:d.acc||null, brg:d.brg, yd, at, standId:stand?stand.id:null, reaction:box.querySelector('#sm_re').value, notes:box.querySelector('#sm_no').value, trail:[], status:'open'};
      S.shots=(S.shots||[]).concat(s); Store.save(); box.remove(); UIx.shotId=s.id; location.hash='recover'; };
  },

  render(){
    const s=this.shot();
    if (!s){ const L=[...(S.shots||[])].sort((a,b)=>b.t-a.t);
      return `<div class="wrap"><div class="row between"><h1>Shots</h1><button class="brass" data-newshot>${ic('plus',18)} Mark a shot</button></div>
        ${L.length?L.map(x=>`<button class="weekrow" style="grid-template-columns:1fr auto" data-open="${x.id}"><span class="wk-l"><b>${new Date(x.t).toLocaleDateString([], {weekday:'short',month:'short',day:'numeric'})} · ${fmtT(x.t)}</b><span class="tiny muted">${x.yd} yd ${compass(x.brg)} from ${esc(x.src||'your spot')}${x.reaction?' · '+esc(x.reaction):''} · ${x.trail.length} trail mark${x.trail.length===1?'':'s'}</span></span><span class="badge" ${x.status==='lost'?'style="background:var(--ox);color:#fff"':''}>${x.status==='found'?'Recovered':x.status==='lost'?'Not found':'Open'}</span></button>`).join('<div style="height:6px"></div>')
        :'<p class="small muted">No shots marked. When you take a shot, tap "Mark a shot" on the In the stand screen right away, so you can find the spot later.</p>'}</div>`; }
    const mins=Math.floor((Date.now()-s.t)/6e4);
    return `<div class="wrap"><div class="row between"><button class="ghost" data-back>All shots</button><span class="small muted">Shot ${mins<90?`${mins} min`:`${r1(mins/60)} h`} ago</span></div>
      <div class="card" style="text-align:center"><div class="small muted">Shot spot</div>
        <div class="row" style="justify-content:center;gap:14px;margin-top:6px"><svg viewBox="-20 -20 40 40" width="64" height="64" aria-hidden="true"><circle r="18" fill="none" stroke="var(--line)" stroke-width="2"/><g id="rc_arrow"><path d="M0-15L7 8 0 3-7 8z" fill="var(--blaze, #e0662b)"/></g></svg>
        <div><div class="os" id="rc_dist" style="font-size:40px">—</div><div class="small" id="rc_dir">Waiting for GPS…</div></div></div>
        <div class="tiny muted" id="rc_acc" style="margin-top:6px"></div></div>
      <div id="rmap" class="mapbox" style="height:46vh;min-height:280px"></div>
      <div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="brass" data-tr="blood">${ic('pin',18)} Blood here</button><button data-tr="sign">Track / hair</button><button data-tr="lost">Lost the trail here</button></div>
      <div class="row" style="margin-top:8px"><button class="pri" data-found>Found it</button><button class="ghost" data-lost>Couldn't find it</button></div>
      <div class="card" style="margin-top:12px"><h3>Before you follow up</h3><ul class="small" style="padding-left:20px;margin:6px 0">
        <li>Common advice is to wait at least 30 minutes, and much longer if the hit looked far back or you're unsure. Pushing a wounded deer usually makes it harder to find.</li>
        <li>Walk to the shot spot first and look for blood, hair and tracks before following.</li>
        <li>Drop a mark at each blood sign. The trail's direction helps when blood gets sparse.</li>
        <li>Know your state's rules on tracking at night, tracking dogs and crossing property lines.</li></ul>
        <div class="small muted">${s.reaction?`Reaction: ${esc(s.reaction)}. `:''}${esc(s.notes||'')}</div></div>
      <button class="ghost" data-delshot style="margin-top:6px">Delete this shot</button></div>`;
  },
  draw(){ const s=this.shot(), m=UIx.rmap; if (!s||!m||!window.L) return;
    if (UIx.rgroup) UIx.rgroup.remove(); const g=UIx.rgroup=L.layerGroup().addTo(m);
    L.polyline([s.from,s.at],{color:'#f4efe3',weight:2,dashArray:'6 6',interactive:false}).addTo(g);
    L.circleMarker(s.from,{radius:7,color:'#fff',weight:2,fillColor:'#2f5a3f',fillOpacity:1}).bindTooltip('Shot from').addTo(g);
    L.circleMarker(s.at,{radius:11,color:'#fff',weight:3,fillColor:'#e0662b',fillOpacity:1}).bindTooltip(`Shot spot · ${s.yd} yd`,{permanent:true,direction:'top',offset:[0,-10]}).addTo(g);
    if (s.trail.length) L.polyline([s.at,...s.trail.map(p=>[p.lat,p.lon])],{color:'#c0492f',weight:3,interactive:false}).addTo(g);
    s.trail.forEach((p,i)=>L.circleMarker([p.lat,p.lon],{radius:6,color:'#fff',weight:2,fillColor:p.kind==='blood'?'#b3261e':p.kind==='lost'?'#555':'#d8b46a',fillOpacity:1}).bindTooltip(`${i+1}. ${p.kind==='blood'?'Blood':p.kind==='lost'?'Lost trail':'Track / hair'} · ${fmtT(p.t)}`).addTo(g));
    if (UIx.me) L.circleMarker([UIx.me.lat,UIx.me.lon],{radius:8,color:'#fff',weight:3,fillColor:'#2a7fff',fillOpacity:1}).bindTooltip('You').addTo(g); },
  readout(){ const s=this.shot(), me=UIx.me; if (!s||!me||!$('#rc_dist')) return;
    const yd=Geo.yards([me.lat,me.lon],s.at), b=bearing([me.lat,me.lon],s.at);
    $('#rc_dist').textContent=yd<8?'You\'re there':`${Math.round(yd)} yd`; $('#rc_dir').textContent=yd<8?'Look for blood, hair and tracks':`${compass(b)} (${Math.round(b)}°)`;
    $('#rc_acc').textContent=me.acc?`GPS accurate to about ${Math.round(me.acc*1.094)} yd${me.acc>15?', so treat the last few yards as a search area':''}`:'';
    const a=$('#rc_arrow'); if (a) a.setAttribute('transform',`rotate(${(b-(Compass.heading??0)+360)%360})`); },
  stopWatch(){ if (UIx.rwatch!=null){ navigator.geolocation.clearWatch(UIx.rwatch); UIx.rwatch=null; } Compass.stop(); },
  async bind(){
    if (UIx.rmap){ UIx.rmap.remove(); UIx.rmap=null; UIx.rgroup=null; }
    const s=this.shot();
    $$('[data-open]').forEach(b=>b.onclick=()=>{ UIx.shotId=b.dataset.open; go(); });
    const ns=$('[data-newshot]'); if (ns) ns.onclick=()=>this.mark(Screens.stand.st.yd);
    if (!s) return;
    $('[data-back]').onclick=()=>{ this.stopWatch(); UIx.shotId=null; go(); };
    const addTrail=kind=>{ if (!UIx.me){ toast('Waiting for a GPS fix'); return; } s.trail.push({lat:UIx.me.lat,lon:UIx.me.lon,t:Date.now(),kind}); Store.save(); this.draw(); toast(kind==='blood'?'Blood marked':kind==='lost'?'Marked where the trail ended':'Sign marked'); };
    $$('[data-tr]').forEach(b=>b.onclick=()=>addTrail(b.dataset.tr));
    $('[data-found]').onclick=()=>{ s.status='found'; if (UIx.me) s.trail.push({lat:UIx.me.lat,lon:UIx.me.lon,t:Date.now(),kind:'found'}); Store.save(); this.stopWatch();
      Screens.journal.edit({t:s.t-2*HOUR, standId:s.standId, harvest:true, bucks:0, does:0, other:0, hours:'', photos:[], h:{dist:s.yd}, notes:[s.reaction,s.notes].filter(Boolean).join('. ')}); };
    $('[data-lost]').onclick=()=>{ s.status='lost'; Store.save(); toast('Marked as not found. The trail stays saved if you go back out.'); go(); };
    $('[data-delshot]').onclick=e=>{ const b=e.currentTarget; if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Tap again to delete'; return; } this.stopWatch(); S.shots=S.shots.filter(x=>x.id!==s.id); UIx.shotId=null; Store.save(); go(); };
    if (ON_CLAUDE){ $('#rmap').innerHTML='<p class="small" style="padding:12px">Maps work on the GitHub version of Treeline.</p>'; }
    else try{ await MapKit.load(); const el=$('#rmap'); if (!el) return;
      const m=UIx.rmap=L.map(el,{zoomControl:true}).fitBounds(L.latLngBounds([s.from,s.at]).pad(.9),{maxZoom:18});
      const t=CONFIG.maps[S.mapStyle]||CONFIG.maps.usgsSat; L.tileLayer(t.url,t.opt).addTo(m); this.draw(); }
    catch(e){ $('#rmap').innerHTML='<p class="small" style="padding:12px">The map couldn\'t load (no signal?). The distance and arrow above still work from GPS.</p>'; }
    if (navigator.geolocation && UIx.rwatch==null) UIx.rwatch=navigator.geolocation.watchPosition(p=>{ UIx.me={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy}; this.readout(); this.draw(); },
      ()=>{ const d=$('#rc_dir'); if (d) d.textContent='No GPS. Turn on location for this site.'; },{enableHighAccuracy:true,maximumAge:3000});
    Compass.start(()=>this.readout()).catch(()=>{});
    this.readout();
  }
};
window.addEventListener('hashchange',()=>{ if (location.hash!=='#recover') Screens.recover.stopWatch(); });
