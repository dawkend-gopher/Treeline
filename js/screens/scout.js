/* ===== Scout: mark deer sign, sightings and trails on the map, and find your truck =====
   Built for walking big ground with no cell service: GPS works from satellites alone, marks save
   on the phone, and the map uses your saved offline USGS areas. Everything here stays on the phone. */

const MARK_TYPES = {
  sighting:{label:'Sighting', ch:'S', color:'#c98b2b'},
  trail:   {label:'Game trail', ch:'', color:'#8a5a2b', line:true},
  tracks:  {label:'Tracks', ch:'T', color:'#7a6a55'},
  scrape:  {label:'Scrape', ch:'X', color:'#b3261e'},
  rub:     {label:'Rub', ch:'R', color:'#d06a2a'},
  bed:     {label:'Bed', ch:'B', color:'#5e7d4a'},
  droppings:{label:'Droppings', ch:'D', color:'#6b5a46'},
  crossing:{label:'Crossing', ch:'C', color:'#3a7bbf'},
  water:   {label:'Water', ch:'W', color:'#2f6fa0'},
  other:   {label:'Other', ch:'•', color:'#666'}
};
const DIRS8=['N','NE','E','SE','S','SW','W','NW'];

// The base map, using saved offline areas when there are any (shared by every map in the app).
function baseTiles(){ const t=CONFIG.maps[S.mapStyle]||CONFIG.maps.usgsSat;
  return t.offline&&'caches' in window&&(S.offlineAreas||[]).length ? OfflineMaps.layer(t,false) : L.tileLayer(t.url,t.opt); }

const Scout = {
  age(t){ const d=(Date.now()-t)/DAY; return d<1?'today':d<2?'yesterday':d<14?`${Math.floor(d)} days ago`:d<60?`${Math.round(d/7)} weeks ago`:`${Math.round(d/30)} months ago`; },
  tod(t){ const day=Astro.day(midnight(Math.floor((t-midnight(0))/DAY)),S.location.lat,S.location.lon,S.legalMin,CONFIG.solunar);
    if (!day.sunrise||!day.sunset) return 'midday';
    return t<day.sunrise+2.5*HOUR?'morning':t>day.sunset-2.5*HOUR?'evening':'midday'; },
  filt(){ const f=S.scoutFilter||(S.scoutFilter={days:0,tod:'all',hide:[]}); return f; },
  visible(){ const f=this.filt(), cut=f.days?Date.now()-f.days*DAY:0;
    return (S.marks||[]).filter(m=>m.t>=cut && !f.hide.includes(m.type) && (f.tod==='all'||m.type!=='sighting'||this.tod(m.t)===f.tod)); },
  icon(m){ const T=MARK_TYPES[m.type]||MARK_TYPES.other, old=Date.now()-m.t>30*DAY;
    let txt=T.ch; if (m.type==='sighting'){ const n=(+m.does||0)+(+m.bucks||0)+(+m.other||0); txt=n||'S'; }
    const col=m.type==='sighting'?(+m.bucks&&!+m.does?'#5b3a1e':+m.does&&!+m.bucks?'#c06a86':T.color):T.color;
    return L.divIcon({className:'pinwrap',html:`<div class="mk${old?' mk-old':''}" style="background:${col}">${txt}</div>`,iconSize:[22,22],iconAnchor:[11,11]}); },
  // Draw marks onto any Leaflet layer group (used by Scout and the Stands map).
  drawMarks(g,onTap,small){ for (const m of this.visible()){
    const T=MARK_TYPES[m.type]||MARK_TYPES.other;
    if (T.line&&m.path&&m.path.length>1){ const pl=L.polyline(m.path,{color:T.color,weight:small?3:4,dashArray:'8 6',opacity:Date.now()-m.t>30*DAY?.5:.95}).addTo(g); if (onTap) pl.on('click',ev=>{ L.DomEvent.stopPropagation(ev); onTap(m); }); continue; }
    if (!m.lat) continue;
    const mk=L.marker([m.lat,m.lon],{icon:this.icon(m)}).addTo(g);
    if (m.type==='sighting'&&m.dir){ const p=Geo.dest(m.lat,m.lon,DIRS8.indexOf(m.dir)*45,40); L.polyline([[m.lat,m.lon],p],{color:'#c98b2b',weight:2,interactive:false}).addTo(g); }
    if (onTap) mk.on('click',ev=>{ L.DomEvent.stopPropagation(ev); onTap(m); }); } },
  // Add or edit a mark.
  edit(m,isNew){
    const local=t=>new Date(t-new Date(t).getTimezoneOffset()*6e4).toISOString().slice(0,16);
    const box=openSheet(`<div class="hd"><h2>${isNew?'New mark':'Edit mark'}</h2><button class="ghost" data-x>Close</button></div>
      <label>What is it?</label><div class="choice" style="grid-template-columns:repeat(3,minmax(0,1fr))">${Object.entries(MARK_TYPES).filter(([k])=>k!=='trail'||m.path).map(([k,v])=>`<button type="button" class="${m.type===k?'on':''}" data-mt="${k}">${esc(v.label)}</button>`).join('')}</div>
      <div id="mk_sight" ${m.type==='sighting'?'':'hidden'}>
        <div class="sitgrid" style="margin-top:12px">${['does','bucks','other'].map(k=>`<div class="sitc"><button type="button" class="sitplus" data-mc="${k}"><b id="mc_${k}">${+m[k]||0}</b><span>+ ${k==='does'?'Doe':k==='bucks'?'Buck':'Other'}</span></button><button type="button" class="ghost sitminus" data-mcs="${k}">−1</button></div>`).join('')}</div>
        <label style="margin-top:10px">Heading which way? (optional)</label><div class="chips">${DIRS8.map(d=>`<button type="button" class="${m.dir===d?'on':''}" data-md="${d}">${d}</button>`).join('')}</div></div>
      <label for="mk_t">When</label><input id="mk_t" type="datetime-local" value="${local(m.t)}">
      <label for="mk_n">Notes</label><textarea id="mk_n" placeholder="${m.type==='scrape'?'Fresh, licking branch overhead':m.type==='trail'?'Heavy use, runs creek to the beans':'Anything worth remembering'}">${esc(m.note||'')}</textarea>
      <label class="ghost small camadd" style="cursor:pointer;margin-top:10px;display:inline-flex">${ic('camera',16)} ${m.photo?'Replace photo':'Add a photo'}<input type="file" accept="image/*" capture="environment" data-mph hidden></label>
      ${m.photo?`<img data-photo="${m.photo}" alt="Photo of this sign" style="width:100%;border-radius:10px;margin-top:8px">`:''}
      <div class="row" style="margin-top:18px"><button class="pri" data-msave>Save</button>${isNew?'':'<button class="ghost" data-mdel>Delete</button>'}</div>`);
    Photos.fill(box);
    box.addEventListener('click',e=>{
      const t=e.target.closest('[data-mt]'); if (t){ m.type=t.dataset.mt; box.querySelectorAll('[data-mt]').forEach(b=>b.classList.toggle('on',b===t)); box.querySelector('#mk_sight').hidden=m.type!=='sighting'; }
      const c=e.target.closest('[data-mc]'); if (c){ const k=c.dataset.mc; m[k]=(+m[k]||0)+1; box.querySelector('#mc_'+k).textContent=m[k]; }
      const cs=e.target.closest('[data-mcs]'); if (cs){ const k=cs.dataset.mcs; m[k]=Math.max(0,(+m[k]||0)-1); box.querySelector('#mc_'+k).textContent=m[k]; }
      const d=e.target.closest('[data-md]'); if (d){ m.dir=m.dir===d.dataset.md?'':d.dataset.md; box.querySelectorAll('[data-md]').forEach(b=>b.classList.toggle('on',b.dataset.md===m.dir)); }
      if (e.target.closest('[data-msave]')){ if (!m.type){ toast('Pick what it is'); return; } const tv=new Date(box.querySelector('#mk_t').value).getTime(); if (tv) m.t=tv;
        m.note=box.querySelector('#mk_n').value; if (isNew) S.marks.push(m); Store.save(); box.remove(); toast('Saved'); this.refresh(); }
      const del=e.target.closest('[data-mdel]'); if (del){ if (!del.dataset.sure){ del.dataset.sure=1; del.textContent='Tap again to delete'; return; } if (m.photo) Photos.del([m.photo]); S.marks=S.marks.filter(x=>x.id!==m.id); Store.save(); box.remove(); this.refresh(); } });
    box.querySelector('[data-mph]').onchange=async ev=>{ const f=ev.target.files[0]; if (!f) return; try{ const id=uid(), blob=await Photos.shrink(f,1200); await Photos.tx('readwrite',st=>st.put(blob,id)); if (m.photo) Photos.del([m.photo]); m.photo=id; toast('Photo added'); }catch(e){ toast('That photo couldn\'t be saved'); } }; },
  newAt(lat,lon,type){ this.edit({id:uid(),type:type||'',lat:+lat.toFixed(6),lon:+lon.toFixed(6),t:Date.now(),note:'',does:0,bucks:0,other:0},true); },
  // Sighting from the stand: direction and distance from where you sit.
  fromStand(counts){ const st=S.stands.find(x=>x.id===S.activeStandId); const base=UIx.me||UIx.scoutMe||(st&&st.lat?{lat:st.lat,lon:st.lon}:null);
    if (!base){ toast('Need GPS or a stand on the map first'); return; }
    let brg=null, yd=60; const box=openSheet(`<div class="hd"><h2>Where was the deer?</h2><button class="ghost" data-x>Close</button></div>
      <p class="small muted">From ${UIx.me||UIx.scoutMe?'where you are':esc(st.name)}. Pick a direction (or point the phone and use the compass), then the distance.</p>
      <div class="chips">${DIRS8.map((d,i)=>`<button type="button" data-fb8="${i*45}">${d}</button>`).join('')}</div>
      <button class="ghost" type="button" data-fcomp style="margin-top:8px">Use phone compass</button>
      <label for="fs_yd" style="margin-top:12px">Distance: <b id="fs_ydv">60</b> yards</label><input id="fs_yd" type="range" min="10" max="400" step="5" value="60">
      <button class="pri wide" data-fsok style="margin-top:14px" disabled>Mark it</button>`);
    const ok=box.querySelector('[data-fsok]');
    box.addEventListener('click',e=>{ const b=e.target.closest('[data-fb8]'); if (b){ Compass.stop(); brg=+b.dataset.fb8; box.querySelectorAll('[data-fb8]').forEach(x=>x.classList.toggle('on',x===b)); ok.disabled=false; }
      if (e.target.closest('[data-fcomp]')) Compass.start(h=>{ brg=Math.round(h); ok.disabled=false; ok.textContent=`Mark it (${compass(brg)}, ${Math.round(brg)}°)`; }).then(r=>{ if (!r) toast('No compass on this phone. Pick a direction.'); });
      if (e.target.closest('[data-x]')) Compass.stop(); });
    box.querySelector('#fs_yd').oninput=e=>{ yd=+e.target.value; box.querySelector('#fs_ydv').textContent=yd; };
    ok.onclick=()=>{ Compass.stop(); const [lat,lon]=Geo.dest(base.lat,base.lon,brg,yd*.9144); box.remove();
      this.edit({id:uid(),type:'sighting',lat:+lat.toFixed(6),lon:+lon.toFixed(6),t:Date.now(),does:counts.does||0,bucks:counts.bucks||0,other:counts.other||0,note:''},true); }; },
  refresh(){ if (location.hash==='#scout') go(); else if (MapKit.map) MapKit.draw(); }
};

Screens.scout = { label:'Scout',
  render(){
    const f=Scout.filt(), M=Scout.visible(), all=S.marks||[], sight=M.filter(m=>m.type==='sighting');
    const deer=sight.reduce((a,m)=>a+(+m.does||0)+(+m.bucks||0)+(+m.other||0),0), byT={morning:0,midday:0,evening:0}; sight.forEach(m=>byT[Scout.tod(m.t)]+=(+m.does||0)+(+m.bucks||0)+(+m.other||0)||1);
    const tr=S.truck;
    return `<div class="wrap"><div class="row between"><h1>Scout</h1><button class="ghost" data-sfilt>${ic('eye',18)} Show</button></div>
      <div id="smap" class="mapbox" style="height:52vh;min-height:300px;position:relative"></div>
      <div class="tiny muted" id="sgps" style="margin-top:6px">${UIx.scoutMe?`GPS accurate to about ${Math.round(UIx.scoutMe.acc*1.094)} yd.`:'Finding you… With no cell service the first GPS fix can take a minute or two outdoors.'}</div>
      ${UIx.rec?`<div class="callout small" style="margin-top:8px"><b>Recording a game trail:</b> <span id="srecn">${UIx.rec.length}</span> points. Walk the trail, then tap Stop.</div>
        <div class="row" style="margin-top:8px"><button class="brass" data-recstop>Stop and save trail</button><button class="ghost" data-reccancel>Cancel</button></div>`
      :UIx.drawTrail?`<div class="callout small" style="margin-top:8px"><b>Drawing a game trail:</b> tap along the trail on the map (${UIx.drawTrail.length} points).</div>
        <div class="row" style="margin-top:8px"><button class="brass" data-drawdone>Done</button><button class="ghost" data-drawcancel>Cancel</button></div>`
      :`<div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="brass" data-markhere style="flex:1 1 45%">${ic('pin',18)} Mark where I am</button><button data-markcenter style="flex:1 1 45%">${ic('target',18)} Mark at crosshair</button></div>
        <div class="row" style="margin-top:8px;flex-wrap:wrap"><button data-recstart style="flex:1 1 45%">Walk a game trail</button><button data-drawstart style="flex:1 1 45%">Draw a game trail</button></div>`}
      <div class="card" style="margin-top:12px" id="truckcard"><div class="row between"><h3>${ic('pin')} My truck</h3>${tr?`<span class="tiny muted">parked ${Scout.age(tr.t)}</span>`:''}</div>
        ${tr?`<div class="row" style="gap:14px;margin-top:6px"><svg viewBox="-20 -20 40 40" width="64" height="64" aria-hidden="true"><circle r="18" fill="none" stroke="var(--line)" stroke-width="2"/><g id="tk_arrow"><path d="M0-15L7 8 0 3-7 8Z" fill="var(--blaze)"/></g></svg>
            <div><div class="os" id="tk_dist" style="font-size:34px">—</div><div class="small" id="tk_dir">Waiting for GPS…</div></div></div>
          <div class="row" style="margin-top:8px"><button class="ghost" data-truckset>Parked somewhere new</button><button class="ghost" data-truckclear>Clear</button></div>`
        :`<p class="small muted" style="margin:6px 0">Mark where you park, and Treeline points you back to it with no signal.</p><button class="pri wide" data-truckset>I parked here</button>`}</div>
      <div class="card"><h3>${ic('eye')} What you've found</h3>
        <p class="small" style="margin:4px 0">${M.length} mark${M.length===1?'':'s'} showing${all.length!==M.length?` (of ${all.length})`:''}${f.days?` from the last ${f.days} days`:''}.${sight.length?` ${deer} deer in ${sight.length} sighting${sight.length>1?'s':''}: mornings ${byT.morning}, midday ${byT.midday}, evenings ${byT.evening}.`:''}</p>
        <div class="legend tiny" style="margin-top:6px">${Object.entries(MARK_TYPES).map(([k,v])=>`<span><i class="sw" style="background:${v.color}"></i>${esc(v.label)}</span>`).join('')}</div>
        ${M.slice().sort((a,b)=>b.t-a.t).slice(0,12).map(m=>`<button class="weekrow" style="grid-template-columns:1fr auto" data-mopen="${m.id}"><span class="wk-l"><b>${esc((MARK_TYPES[m.type]||MARK_TYPES.other).label)}${m.type==='sighting'?`: ${[m.does?`${m.does} doe${m.does>1?'s':''}`:'',m.bucks?`${m.bucks} buck${m.bucks>1?'s':''}`:'',m.other?`${m.other} other`:''].filter(Boolean).join(', ')||'deer'}`:''}</b><span class="tiny muted">${Scout.age(m.t)}${m.note?` · ${esc(m.note.slice(0,50))}`:''}</span></span><span class="tiny muted">${m.type==='sighting'?Scout.tod(m.t):''}</span></button>`).join('')}</div></div>`; },
  map:null, group:null, me:null, watch:null,
  readTruck(){ const tr=S.truck, me=UIx.scoutMe; if (!tr||!me||!$('#tk_dist')) return;
    const yd=Geo.yards([me.lat,me.lon],[tr.lat,tr.lon]), b=bearing([me.lat,me.lon],[tr.lat,tr.lon]);
    $('#tk_dist').textContent=yd<15?'You\'re there':yd>1760?`${r1(yd/1760)} mi`:`${Math.round(yd)} yd`; $('#tk_dir').textContent=yd<15?'':`${compass(b)} (${Math.round(b)}°)${Compass.heading==null?' · hold the phone flat for the arrow':''}`;
    const a=$('#tk_arrow'); if (a) a.setAttribute('transform',`rotate(${(b-(Compass.heading??0)+360)%360})`); },
  draw(){ const m=this.map; if (!m) return; if (this.group) this.group.remove(); const g=this.group=L.layerGroup().addTo(m);
    S.stands.filter(x=>x.lat).forEach(st=>L.circleMarker([st.lat,st.lon],{radius:6,color:'#fff',weight:2,fillColor:'#2f5a3f',fillOpacity:1}).bindTooltip(esc(st.name)).addTo(g));
    Scout.drawMarks(g,mk=>Scout.edit(mk,false));
    if (S.truck) L.marker([S.truck.lat,S.truck.lon],{icon:L.divIcon({className:'pinwrap',html:'<div class="mk" style="background:#2a2a2a;width:26px;height:26px">P</div><div class="pinlab">Truck</div>',iconSize:[26,26],iconAnchor:[13,13]})}).addTo(g);
    const live=UIx.rec||UIx.drawTrail; if (live&&live.length) L.polyline(live,{color:'#e0662b',weight:4}).addTo(g);
    const me=UIx.scoutMe; if (me){ L.circle([me.lat,me.lon],{radius:me.acc||10,color:'#2a7fff',weight:1,fillOpacity:.1,interactive:false}).addTo(g); L.circleMarker([me.lat,me.lon],{radius:8,color:'#fff',weight:3,fillColor:'#2a7fff',fillOpacity:1,interactive:false}).addTo(g); } },
  stop(){ if (this.watch!=null){ navigator.geolocation.clearWatch(this.watch); this.watch=null; } Compass.stop(); },
  async bind(){
    if (this.map){ this.map.remove(); this.map=null; this.group=null; }
    const need=()=>{ if (!UIx.scoutMe){ toast('No GPS fix yet. Give it a minute outside.'); return false; } return true; };
    $('[data-sfilt]').onclick=()=>this.filters();
    $$('[data-mopen]').forEach(b=>b.onclick=()=>Scout.edit(S.marks.find(x=>x.id===b.dataset.mopen),false));
    const q=(s,f)=>{ const el=$(s); if (el) el.onclick=f; };
    q('[data-markhere]',()=>{ if (need()) Scout.newAt(UIx.scoutMe.lat,UIx.scoutMe.lon); });
    q('[data-markcenter]',()=>{ if (!this.map) return; const c=this.map.getCenter(); Scout.newAt(c.lat,c.lng); });
    const wake=async on=>{ try{ if (on&&navigator.wakeLock) UIx.wake=await navigator.wakeLock.request('screen'); else if (UIx.wake){ UIx.wake.release(); UIx.wake=null; } }catch(e){} };
    q('[data-recstart]',()=>{ if (!need()) return; UIx.rec=[[UIx.scoutMe.lat,UIx.scoutMe.lon]]; wake(true); toast('Recording. Keep Treeline open on screen while you walk.'); go(); });
    q('[data-recstop]',()=>{ wake(false); const p=UIx.rec; UIx.rec=null; if (!p||p.length<2){ toast('Too short to save. Walk a bit farther.'); go(); return; } Scout.edit({id:uid(),type:'trail',path:p,lat:p[0][0],lon:p[0][1],t:Date.now(),note:''},true); go(); });
    q('[data-reccancel]',()=>{ wake(false); UIx.rec=null; go(); });
    q('[data-drawstart]',()=>{ UIx.drawTrail=[]; go(); });
    q('[data-drawdone]',()=>{ const p=UIx.drawTrail; UIx.drawTrail=null; if (!p||p.length<2){ toast('Tap at least two points along the trail'); go(); return; } Scout.edit({id:uid(),type:'trail',path:p,lat:p[0][0],lon:p[0][1],t:Date.now(),note:''},true); go(); });
    q('[data-drawcancel]',()=>{ UIx.drawTrail=null; go(); });
    $$('[data-truckset]').forEach(b=>b.onclick=()=>{ if (!need()) return; S.truck={lat:UIx.scoutMe.lat,lon:UIx.scoutMe.lon,t:Date.now()}; Store.save(); toast('Truck spot saved'); go(); });
    q('[data-truckclear]',()=>{ S.truck=null; Store.save(); go(); });
    if (ON_CLAUDE){ $('#smap').innerHTML='<p class="small" style="padding:12px">Maps work on the GitHub version of Treeline.</p>'; }
    else try{ await MapKit.load(); const el=$('#smap'); if (!el) return;
      const c=UIx.scoutView||(UIx.scoutMe?{lat:UIx.scoutMe.lat,lon:UIx.scoutMe.lon,z:17}:(()=>{ const s=S.stands.find(x=>x.lat); return s?{lat:s.lat,lon:s.lon,z:16}:{lat:S.location.lat,lon:S.location.lon,z:15}; })());
      const m=this.map=L.map(el,{zoomControl:true}).setView([c.lat,c.lon],c.z); baseTiles().addTo(m);
      el.insertAdjacentHTML('beforeend','<div class="xhair" aria-hidden="true"></div>');
      m.on('moveend',()=>{ const p=m.getCenter(); UIx.scoutView={lat:p.lat,lon:p.lng,z:m.getZoom()}; });
      m.on('click',e=>{ if (UIx.drawTrail){ UIx.drawTrail.push([+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)]); const n=$('.callout b')?.parentElement; if (n) n.innerHTML=`<b>Drawing a game trail:</b> tap along the trail on the map (${UIx.drawTrail.length} points).`; this.draw(); } });
      m.on('contextmenu',e=>{ if (!UIx.drawTrail&&!UIx.rec) Scout.newAt(e.latlng.lat,e.latlng.lng); });
      this.draw(); if (UIx.drawTrail||UIx.rec) setTimeout(()=>el.scrollIntoView({block:'start',behavior:'smooth'}),50); }
    catch(e){ $('#smap').innerHTML='<p class="small" style="padding:12px">The map couldn\'t load. GPS marks and the truck arrow still work, and marks show up once the map loads.</p>'; }
    if (navigator.geolocation && this.watch==null) this.watch=navigator.geolocation.watchPosition(p=>{
        UIx.scoutMe={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy};
        const g=$('#sgps'); if (g) g.textContent=`GPS accurate to about ${Math.round(p.coords.accuracy*1.094)} yd${p.coords.accuracy>25?' (still settling)':''}.`;
        if (UIx.rec){ const last=UIx.rec[UIx.rec.length-1]; if (Geo.yards(last,[UIx.scoutMe.lat,UIx.scoutMe.lon])>=6 && p.coords.accuracy<30){ UIx.rec.push([+UIx.scoutMe.lat.toFixed(6),+UIx.scoutMe.lon.toFixed(6)]); const n=$('#srecn'); if (n) n.textContent=UIx.rec.length; } }
        this.readTruck(); this.draw(); },
      ()=>{ const g=$('#sgps'); if (g) g.textContent='No GPS. Turn on location for Treeline in your phone settings.'; },{enableHighAccuracy:true,maximumAge:3000,timeout:120000});
    if (S.truck) Compass.start(()=>this.readTruck()).catch(()=>{});
    this.readTruck(); },
  filters(){ const f=Scout.filt();
    const box=openSheet(`<div class="hd"><h2>Show on the map</h2><button class="ghost" data-x>Done</button></div>
      <label>How recent</label><div class="seg" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%">${[[7,'7 days'],[30,'30 days'],[120,'Season'],[0,'All']].map(([v,l])=>`<button class="${f.days===v?'on':''}" data-fd="${v}">${l}</button>`).join('')}</div>
      <label>Sightings at</label><div class="seg" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%">${[['all','Any time'],['morning','Morning'],['midday','Midday'],['evening','Evening']].map(([v,l])=>`<button class="${f.tod===v?'on':''}" data-ft="${v}">${l}</button>`).join('')}</div>
      <label>Types</label>${Object.entries(MARK_TYPES).map(([k,v])=>`<label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" data-fty="${k}" ${f.hide.includes(k)?'':'checked'} style="width:24px;min-height:24px;flex:none"><i class="sw" style="background:${v.color};width:14px;height:14px;border-radius:50%;display:inline-block"></i> ${esc(v.label)}</label>`).join('')}`);
    box.addEventListener('click',e=>{ const d=e.target.closest('[data-fd]'); if (d){ f.days=+d.dataset.fd; box.querySelectorAll('[data-fd]').forEach(b=>b.classList.toggle('on',b===d)); }
      const t=e.target.closest('[data-ft]'); if (t){ f.tod=t.dataset.ft; box.querySelectorAll('[data-ft]').forEach(b=>b.classList.toggle('on',b===t)); }
      if (e.target.closest('[data-x]')){ Store.save(); go(); } });
    box.querySelectorAll('[data-fty]').forEach(c=>c.onchange=()=>{ const k=c.dataset.fty; f.hide=f.hide.filter(x=>x!==k); if (!c.checked) f.hide.push(k); }); }
};
window.addEventListener('hashchange',()=>{ if (location.hash!=='#scout'){ Screens.scout.stop(); if (Screens.scout.map){ Screens.scout.map.remove(); Screens.scout.map=null; } } });
