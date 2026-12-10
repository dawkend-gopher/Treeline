/* ===== Stands ===== */
Screens.stands = { label:'Stands',
  windNow(){ const w=Weather.at(Date.now()); return {dir:w.dir, mph:w.wind, src:w.src}; },
  // The hour the map's scent cones show: now, or up to 48 hours ahead.
  windTime(){ const h=+UIx.windH||0; return h ? Math.floor(Date.now()/HOUR+h)*HOUR+HOUR/2 : Date.now(); },
  windLabel(){ const t=this.windTime(), w=Weather.at(t), when=(+UIx.windH||0)===0?'Now':`${new Date(t).toLocaleDateString([], {weekday:'short'})} ${fmtH(t-HOUR/2)}`;
    return `${when}: ${w.dir!=null?`${Math.round(w.wind)} mph from ${compass(w.dir)}`:'wind unknown'}`; },
  render(){
    const w=this.windNow();
    const view = ON_CLAUDE ? 'list' : (UIx.standView||'map');
    return `<div class="wrap"><div class="row between"><h1>Stands</h1>${ON_CLAUDE?'':`<div class="seg"><button class="${view==='map'?'on':''}" data-sv="map">${ic('map',18)} Map</button><button class="${view==='list'?'on':''}" data-sv="list">List</button></div>`}</div>
      ${ON_CLAUDE?`<div class="warn small" style="margin:10px 0">Maps, GPS and live weather work in your GitHub version of Treeline.</div>`:''}
      <a href="#scout" class="btnlink"><button class="brass wide" style="margin:8px 0">${ic('pin',18)} Scout: mark sign, sightings, trails and your truck</button></a>
      ${view==='map'?this.mapHTML():''}
      ${view==='list'?this.listHTML(w):''}</div>`;
  },
  mapHTML(){
    return `<div id="mapcard"><div class="toolbar"><div class="seg">${Object.entries(CONFIG.maps).map(([k,v])=>`<button class="${S.mapStyle===k?'on':''}" data-ms="${k}">${esc(v.label)}</button>`).join('')}</div></div>
      <div class="mapbox"><div id="map"></div><svg class="cross" viewBox="0 0 30 30" aria-hidden="true"><path d="M15 3v9M15 18v9M3 15h9M18 15h9" stroke="#d8b46a" stroke-width="2.5" stroke-linecap="round"/><path d="M15 3v9M15 18v9M3 15h9M18 15h9" stroke="#000" stroke-opacity=".35" stroke-width="5" stroke-linecap="round" style="mix-blend-mode:multiply"/></svg></div>
      <div class="windbar"><label for="windh" class="small"><b>${ic('wind',16)} Scent at</b> <span id="windlab">${esc(this.windLabel())}</span></label>
        <input type="range" id="windh" min="0" max="48" step="1" value="${+UIx.windH||0}" aria-label="Hours from now for the wind and scent cones"></div>
      <div class="toolbar"><button data-locate>${ic('pin',18)} Locate me</button><button class="${UIx.measure?'on':''}" data-measure>${ic('arc',18)} ${UIx.measure?'Measuring':'Measure'}</button><button class="brass" data-addcenter>${ic('plus',18)} Add at crosshair</button></div>
      <div class="toolbar">${CONFIG.maps[S.mapStyle]&&CONFIG.maps[S.mapStyle].offline?`<button data-offsave>${ic('down',18)} Save this area offline</button>`:`<span class="tiny muted" style="align-self:center">To use the map with no signal, switch to a USGS map and save your area.</span>`}
        ${(S.offlineAreas||[]).length?`<button class="ghost" data-offlist>Saved areas (${S.offlineAreas.length})</button>`:''}</div>
      ${(S.offlineAreas||[]).length&&CONFIG.maps[S.mapStyle]&&CONFIG.maps[S.mapStyle].offline?`<div class="offbar"><span id="offbadge" class="small"></span>
        <button class="${UIx.offCheck?'brass':'ghost'}" data-offcheck aria-pressed="${!!UIx.offCheck}">${UIx.offCheck?'Back to live map':'Check offline'}</button></div>
        ${UIx.offCheck?`<div class="callout small" style="margin:6px 0">Showing <b>only the map saved on this phone</b>, exactly what you'll see with no signal. Gray "not saved" squares won't be there in the woods.</div>`:''}`:''}
      <div id="mappanel"></div></div>`;
  },
  // ---------- offline areas ----------
  offBadge(){ const el=$('#offbadge'), m=MapKit.map; if (!el||!m) return; const c=m.getCenter(), a=OfflineMaps.covering(c.lat,c.lng,S.mapStyle);
    el.innerHTML = a ? `<span class="offok">${ic('check',16)} Saved for offline: <b>${esc(a.name)}</b></span>` : `<span class="muted">This spot isn't saved for offline</span>`; },
  offSave(){
    const m=MapKit.map; if (!m){ toast('The map is still loading'); return; }
    if (OfflineMaps.busy){ toast('A download is already running'); return; }
    const bb=m.getBounds(), b=[bb.getSouth(),bb.getWest(),bb.getNorth(),bb.getEast()], {z0,z1}=OfflineMaps.zooms(m.getZoom()), n=OfflineMaps.count(b,z0,z1), max=CONFIG.offlineMaxTiles;
    const style=S.mapStyle, near=S.stands.find(st=>st.lat&&st.lat>=b[0]&&st.lat<=b[2]&&st.lon>=b[1]&&st.lon<=b[3]);
    const box=openSheet(`<div class="hd"><h2>Save this area</h2><button class="ghost" data-x>Close</button></div>
      <p class="small">Saves the <b>${esc(CONFIG.maps[style].label)}</b> map for what's on screen now, from zoomed-out down to close-up, so it works in the woods with no signal.</p>
      ${n>max?`<div class="warn small">That's ${n.toLocaleString()} map squares, more than the ${max.toLocaleString()} limit. Zoom in closer to your property and try again.</div>`:
      `<label for="off_n">Name</label><input id="off_n" value="${esc(near?near.name+' area':S.location.name)}">
       <p class="small muted">${n.toLocaleString()} map squares, about ${OfflineMaps.mb(n*25600)}. Best done on Wi-Fi.</p>
       <div id="off_prog" class="small" style="min-height:1.4em"></div>
       <div class="row"><button class="pri" data-offgo>Download</button><button class="ghost" data-offstop hidden>Stop</button></div>`}
      <p class="tiny muted" style="margin-top:12px">Only the USGS maps can be saved. Satellite, Topo and Street come from providers whose terms don't allow downloading areas ahead of time, though Treeline still keeps what you've recently looked at.</p>`);
    const go_=box.querySelector('[data-offgo]'); if (!go_) return;
    const prog=box.querySelector('#off_prog'), stop=box.querySelector('[data-offstop]');
    stop.onclick=()=>{ if (OfflineMaps.busy) OfflineMaps.busy.stop=true; };
    go_.onclick=async()=>{ go_.disabled=true; stop.hidden=false;
      const area={id:uid(), name:box.querySelector('#off_n').value||'Saved area', style, b, z0, z1};
      try{ const r=await OfflineMaps.save(area, j=>{ prog.textContent=`Saving… ${Math.round(j.done/j.total*100)}% (${OfflineMaps.mb(j.bytes)})`; });
        if (r.stopped){ prog.textContent='Stopped. Nothing was added to your saved areas.'; go_.disabled=false; stop.hidden=true; return; }
        box.remove(); toast(r.failed?`Saved ${area.name}, but ${r.failed} squares didn't download. Open Saved areas → Fill in missing.`:`Saved ${area.name}: every square downloaded`); go(); }
      catch(e){ prog.textContent=e.message; go_.disabled=false; stop.hidden=true; } };
  },
  offList(){
    const box=openSheet(`<div class="hd"><h2>Saved map areas</h2><button class="ghost" data-x>Close</button></div>
      ${(S.offlineAreas||[]).map(a=>`<div class="card" data-area="${a.id}"><div class="hd"><div><h3>${esc(a.name)}</h3><div class="tiny muted">${esc((CONFIG.maps[a.style]||{}).label||a.style)} · ${OfflineMaps.mb(a.bytes)} · saved ${new Date(a.at).toLocaleDateString()}</div></div></div>
        <div class="covlist small" data-cov="${a.id}">Checking what's saved…</div>
        <div class="row" style="margin-top:8px"><button data-offshow="${a.id}">${ic('map',18)} Show</button><button class="brass" data-offfill="${a.id}" hidden>${ic('down',18)} Fill in missing</button><button class="ghost" data-offdel="${a.id}">Delete</button></div>
        <div class="small" data-offprog="${a.id}"></div></div>`).join('')}
      <p class="tiny muted">Map pictures are a few years old, so refresh a saved area now and then by deleting and saving it again.</p>`);
    // Coverage, zoom level by zoom level (zoomed-out first, close-up last)
    const covHtml=(a,cov)=>{ const zs=Object.keys(cov.byZoom).map(Number).sort((x,y)=>x-y), lab=(z,i)=>i===zs.length-1?'Close-up':i===0?'Zoomed out':`Zoom ${z}`;
      return zs.map((z,i)=>{ const c=cov.byZoom[z], p=Math.round(c.have/c.all*100); return `<div class="covrow"><span>${lab(z,i)}</span><div class="meter"><i style="width:${p}%;background:${p===100?'var(--green2)':p>=50?'var(--brassbg)':'var(--ox)'}"></i></div><b>${p}%</b></div>`; }).join('')
        +(cov.have<cov.all?`<div class="tiny muted" style="margin-top:4px">${cov.all-cov.have} of ${cov.all} squares missing.${a.codes&&Object.keys(a.codes).length?` Last try, the server answered: ${esc(Object.entries(a.codes).map(([k,v])=>`${k==='network'?'no connection':'error '+k} ×${v}`).join(', '))}.`:''}</div>`:`<div class="tiny" style="color:var(--green2);margin-top:4px">${ic('check',14)} Fully saved</div>`); };
    (S.offlineAreas||[]).forEach(async a=>{ const cov=await OfflineMaps.coverage(a), el=box.querySelector(`[data-cov="${a.id}"]`); if (!el) return; el.innerHTML=covHtml(a,cov); const f=box.querySelector(`[data-offfill="${a.id}"]`); if (f) f.hidden=cov.have>=cov.all; });
    box.addEventListener('click',async e=>{ const fi=e.target.closest('[data-offfill]');
      if (fi){ if (OfflineMaps.busy){ toast('A download is already running'); return; } const a=S.offlineAreas.find(x=>x.id===fi.dataset.offfill), pr=box.querySelector(`[data-offprog="${a.id}"]`); fi.disabled=true;
        try{ const r=await OfflineMaps.save(a, j=>{ pr.textContent=`Filling in… ${Math.round(j.done/j.total*100)}%`; }); pr.textContent=r.cov.have>=r.cov.all?'Done: every square is saved.':`${r.cov.all-r.cov.have} squares still missing. Try again on Wi-Fi in a little while.`;
          box.querySelector(`[data-cov="${a.id}"]`).innerHTML=covHtml(a,r.cov); fi.hidden=r.cov.have>=r.cov.all; }catch(err){ pr.textContent=err.message; } fi.disabled=false; return; }
      const sh=e.target.closest('[data-offshow]'), dl=e.target.closest('[data-offdel]');
      if (sh){ const a=S.offlineAreas.find(x=>x.id===sh.dataset.offshow); S.mapStyle=a.style; UIx.mapView={lat:(a.b[0]+a.b[2])/2,lon:(a.b[1]+a.b[3])/2,z:Math.min(16,a.z0+3)}; UIx.offCheck=true; Store.save(); box.remove(); go(); }
      if (dl){ if (!dl.dataset.sure){ dl.dataset.sure=1; dl.textContent='Tap again to delete'; return; } dl.textContent='Deleting…'; await OfflineMaps.remove(dl.dataset.offdel); box.remove(); toast('Saved area deleted'); go(); } });
  },
  panel(){ const el=$('#mappanel'); if (!el) return; let h='';
    if (UIx.measure){ h = UIx.mB ? (()=>{ const yd=Math.round(Geo.yards(UIx.mA,UIx.mB)); return `<div class="card"><div class="big">${yd} yd</div><div class="row" style="margin-top:10px"><button class="brass" data-sendyd="${yd}">${ic('scope',18)} Use in the stand</button><button class="ghost" data-mclear>Measure again</button></div></div>`; })()
        : `<div class="card small">${UIx.mA?'Now tap the spot you want to measure to.':'Tap a stand pin (or any spot) to start measuring.'}</div>`; }
    else if (UIx.me){ h+=`<div class="card"><div class="small">You're here (accurate to about ${Math.round(UIx.me.acc*1.09361)} yd).</div><button class="brass" style="margin-top:10px" data-addme>${ic('plus',18)} Drop a stand where I'm standing</button></div>`; }
    const st=S.stands.find(x=>x.id===UIx.selStand);
    if (st && !UIx.measure){ const w=Weather.at(this.windTime()), later=(+UIx.windH||0)>0, good=w.dir!=null&&(st.goodWinds||[]).includes(compass(w.dir));
      h+=`<div class="card"><div class="hd"><div><h2>${esc(st.name)}</h2><div class="small muted">${st.height?st.height+' ft up · ':''}good winds ${(st.goodWinds||[]).join(', ')||'not set'}</div></div>${w.dir!=null?`<span class="badge" style="${good?'':'background:var(--ox);color:#fff'}">${good?(later?'Good wind then':'Good wind now'):(later?'Wrong wind then':'Wrong wind now')}</span>`:''}</div>
        ${w.dir!=null?`<p class="small" style="margin:8px 0 0">${later?'Forecast for '+esc(this.windLabel().split(':')[0])+': w':'W'}ind ${Math.round(w.wind)} mph from ${compass(w.dir)}. The red cone shows where your scent will drift${w.wind<4?'. Light wind swirls, so it could go anywhere in the wide cone':''}.</p>`:''}
        ${(()=>{ const n=Thermals.note(this.windTime(),st); return n?`<p class="small" style="margin:6px 0 0"><span style="color:#3a7bbf">◆</span> ${esc(n)}${Thermals.dir(st,this.windTime())!=null&&Thermals.strength(st,w.wind)>0?' The dashed blue cone shows that pull.':''}</p>`:st.lat&&!st.terrain?'<p class="tiny muted" style="margin:6px 0 0">Thermals: slope not checked yet (needs a signal once).</p>':''; })()}
        ${(()=>{ const nf=Foods.nearStand(st,Date.now()); return nf.length?`<p class="small" style="margin:6px 0 0">${ic('tree',14)} Producing nearby: ${nf.map(x=>`<b>${esc(x.f.name)}</b> (${esc(Foods.statusAt(x.f,Date.now()))}, ${Math.round(x.yd)} yd)`).join(', ')}</p>`:''; })()}
        ${Cams.card(st)}
        <div class="row" style="margin-top:10px"><button data-fcst="${st.id}">${ic('sun',18)} Forecast here</button><button data-edits="${st.id}">${ic('edit',18)} Edit</button></div></div>`; }
    if (!h && !S.stands.length) h=`<div class="card small">Press and hold on the map, or line up the crosshair and tap <b>Add stand at crosshair</b>.</div>`;
    el.innerHTML=h; this.bindPanel(); },
  bindPanel(){
    $$('#mappanel [data-fcst]').forEach(b=>b.onclick=()=>this.forecastHere(b.dataset.fcst));
    Cams.bind($('#mappanel'));
    $$('#mappanel [data-edits]').forEach(b=>b.onclick=()=>this.edit(S.stands.find(x=>x.id===b.dataset.edits),false));
    const sy=$('[data-sendyd]'); if (sy) sy.onclick=()=>{ Screens.stand.st.yd=Math.max(10,Math.min(600,Math.round(+sy.dataset.sendyd/5)*5)); location.hash='stand'; };
    const mc=$('[data-mclear]'); if (mc) mc.onclick=()=>{ UIx.mA=null; UIx.mB=null; MapKit.draw(); this.panel(); };
    const am=$('[data-addme]'); if (am) am.onclick=()=>this.edit({id:uid(),name:'',lat:+UIx.me.lat.toFixed(5),lon:+UIx.me.lon.toFixed(5),height:'',goodWinds:[],notes:''},true);
  },
  forecastHere(id){ const st=S.stands.find(x=>x.id===id); S.location={name:st.name,lat:st.lat,lon:st.lon}; S.activeStandId=st.id; Store.save(); Weather.load(true); location.hash='forecast'; },
  listHTML(w){
    return `<p class="small muted">Wind right now: <b>${w.dir!=null?`${Math.round(w.mph)} mph from ${compass(w.dir)}`:'unknown'}</b>${w.src==='manual'?' (from the conditions you entered on Forecast)':''}. ${q('scent')}</p>
      <div id="standlist">${S.stands.length?S.stands.map(st=>{ const good=w.dir!=null&&(st.goodWinds||[]).includes(compass(w.dir));
        return `<div class="card"><div class="hd"><div><h2>${esc(st.name)}</h2><div class="small muted">${st.height?`${st.height} ft up · `:''}${st.lat&&st.lon?`${st.lat}, ${st.lon}`:'no coordinates yet'}</div></div>
          ${w.dir!=null?`<span class="badge" style="${good?'':'background:var(--ox);color:#fff'}">${good?'Good wind now':'Wrong wind now'}</span>`:''}</div>
          <svg viewBox="0 0 240 240" style="width:min(100%,260px);display:block;margin:10px auto" role="img" aria-label="Wind and scent diagram for ${esc(st.name)}">${Draw.stand(st,w.dir,w.mph)}</svg>
          <div class="small" style="text-align:center">${w.dir!=null?`Your scent is drifting toward the <b>${DIRS[Math.round(((w.dir+180)%360)/45)%8]}</b>.`:''} Good winds: <b>${(st.goodWinds||[]).join(', ')||'none picked'}</b></div>
          ${st.height?`<div class="small muted" style="text-align:center;margin-top:4px">Shot angle from ${st.height} ft: ${[15,25,40].map(y=>`${Math.round(Math.atan(st.height/(y*3))/DEG)}° at ${y} yd`).join(' · ')}</div>`:''}
          ${st.notes?`<p class="small muted">${esc(st.notes)}</p>`:''}
          ${Cams.card(st)}
          <div class="row" style="margin-top:12px">${st.lat&&st.lon&&!ON_CLAUDE?`<button data-onmap="${st.id}">${ic('map',18)} On map</button>`:''}${st.lat&&st.lon?`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(st.lat+','+st.lon)}" target="_blank" rel="noopener" style="text-decoration:none"><button>${ic('map',18)} Map</button></a><button data-fcst="${st.id}">${ic('sun',18)} Forecast here</button>`:''}<button data-edits="${st.id}" aria-label="Edit stand">${ic('edit',18)}</button></div></div>`; }).join('')
      :`<div class="card"><h2>Add your first stand</h2><p class="small muted">Save each stand with the winds it hunts well in. Forecast will then tell you which one fits the day's wind.</p><button class="pri" data-addstand>${ic('plus',18)} Add stand</button></div>`}</div>
      <button class="brass" style="margin-top:4px" data-addstand>${ic('plus',18)} Add stand</button>
      <div style="margin-top:14px">${Foods.listHTML()}</div>
      ${S.stands.some(x=>x.lat)||(S.foods||[]).some(x=>x.lat)?`<button class="ghost" data-share style="margin-top:4px;width:100%">${ic('chat',18)} Share places with a buddy</button>`:''}`;
  },
  // New pin from the map: a stand or a food source?
  addAt(lat,lon){ const box=openSheet(`<div class="hd"><h2>What's here?</h2><button class="ghost" data-x>Close</button></div>
      <div class="choice" style="grid-template-columns:1fr 1fr"><button data-what="stand" style="min-height:70px">${ic('tree',20)} Stand</button><button data-what="food" style="min-height:70px">${ic('target',20)} Food source</button></div>`);
    box.addEventListener('click',e=>{ const w=e.target.closest('[data-what]'); if (!w) return; box.remove();
      if (w.dataset.what==='stand') this.edit({id:uid(),name:'',lat,lon,height:'',goodWinds:[],notes:''},true); else Foods.edit({id:uid(),name:'',lat,lon,type:'',notes:'',updates:[]},true); }); },
  edit(st,isNew){
    const box=openSheet(`<div class="hd"><h2>${isNew?'New stand':'Edit stand'}</h2><button class="ghost" data-x>Close</button></div>
      <label for="st_n">Name</label><input id="st_n" value="${esc(st.name)}" placeholder="Creek stand">
      <label for="st_c">Coordinates</label><input id="st_c" inputmode="decimal" value="${st.lat?esc(st.lat+', '+st.lon):''}" placeholder="32.2732, -89.9859"><div class="help">Press and hold the stand in Google Maps, copy the numbers, paste here.</div>
      <label for="st_h">Height (ft)</label><input id="st_h" type="number" inputmode="decimal" value="${esc(st.height)}" placeholder="15">
      <label>Good winds (where the wind comes from) ${q('stand')}</label><div class="choice" style="grid-template-columns:repeat(4,minmax(0,1fr))">${DIRS.map(d=>`<button type="button" class="${(st.goodWinds||[]).includes(d)?'on':''}" data-gw="${d}">${d}</button>`).join('')}</div>
      <label for="st_no">Notes</label><textarea id="st_no" placeholder="Deer come from the bedding area to the east">${esc(st.notes)}</textarea>
      <div class="row" style="margin-top:18px"><button class="pri" data-ss>Save</button>${isNew?'':`<button class="ghost" data-sd>Delete stand</button>`}</div>`);
    const gw=new Set(st.goodWinds||[]);
    box.addEventListener('click',e=>{ const g=e.target.closest('[data-gw]'); if (g){ const d=g.dataset.gw; gw.has(d)?gw.delete(d):gw.add(d); g.classList.toggle('on'); }
      if (e.target.closest('[data-ss]')){ st.name=box.querySelector('#st_n').value||'Stand'; const m=box.querySelector('#st_c').value.match(/(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/);
        if (m && Math.abs(+m[1])<=90 && Math.abs(+m[2])<=180){ st.lat=+m[1]; st.lon=+m[2]; }
        st.height=+box.querySelector('#st_h').value||''; st.notes=box.querySelector('#st_no').value; st.goodWinds=DIRS.filter(d=>gw.has(d));
        if (isNew) S.stands.push(st); UIx.selStand=st.id; Store.save(); box.remove(); go(); Thermals.terrain(st).then(t=>{ if (t && location.hash.replace('#','')==='stands' && !$('.sheet')) this.panel(); }); }
      const d=e.target.closest('[data-sd]'); if (d){ if (!d.dataset.sure){ d.dataset.sure=1; d.textContent='Tap again to delete'; return; } S.stands=S.stands.filter(x=>x.id!==st.id); Store.save(); box.remove(); go(); } });
  },
  bind(){
    $$('[data-fedit]').forEach(b=>b.onclick=()=>Foods.edit(S.foods.find(x=>x.id===b.dataset.fedit),false));
    Cams.bind(document);
    $$('[data-share]').forEach(b=>b.onclick=()=>Share.open());
    $$('[data-addstand]').forEach(b=>b.onclick=()=>this.edit({id:uid(),name:'',lat:'',lon:'',height:'',goodWinds:[],notes:''},true));
    $$('[data-edits]').forEach(b=>b.onclick=()=>this.edit(S.stands.find(x=>x.id===b.dataset.edits),false));
    $$('[data-fcst]').forEach(b=>b.onclick=()=>this.forecastHere(b.dataset.fcst));
    $$('[data-sv]').forEach(b=>b.onclick=()=>{ UIx.standView=b.dataset.sv; go(); });
    $$('[data-onmap]').forEach(b=>b.onclick=()=>{ const st=S.stands.find(x=>x.id===b.dataset.onmap); UIx.selStand=st.id; UIx.mapView={lat:st.lat,lon:st.lon,z:17}; UIx.standView='map'; go(); });
    $$('[data-ms]').forEach(b=>b.onclick=()=>{ S.mapStyle=b.dataset.ms; Store.save(); go(); });
    const ac=$('[data-addcenter]'); if (ac) ac.onclick=()=>{ if (!MapKit.map){ toast('The map is still loading'); return; } const c=MapKit.map.getCenter(); this.addAt(+c.lat.toFixed(5),+c.lng.toFixed(5)); };
    const ms=$('[data-measure]'); if (ms) ms.onclick=()=>{ UIx.measure=!UIx.measure; UIx.mA=null; UIx.mB=null; const sel=S.stands.find(x=>x.id===UIx.selStand&&x.lat); if (UIx.measure&&sel) UIx.mA=[sel.lat,sel.lon];
      ms.classList.toggle('on',UIx.measure); ms.lastChild.textContent=UIx.measure?' Measuring':' Measure'; MapKit.draw(); this.panel(); };
    const lo=$('[data-locate]'); if (lo) lo.onclick=()=>{ if (!navigator.geolocation){ toast('Location isn\'t available on this device'); return; } lo.lastChild.textContent=' Finding you…';
      navigator.geolocation.getCurrentPosition(p=>{ UIx.me={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy}; lo.lastChild.textContent=' Locate me';
        if (MapKit.map) MapKit.map.setView([UIx.me.lat,UIx.me.lon],Math.max(MapKit.map.getZoom(),17)); MapKit.draw(); this.panel(); },
        ()=>{ lo.lastChild.textContent=' Locate me'; toast('Location was blocked. Allow it in Chrome\'s site settings.'); },{enableHighAccuracy:true,timeout:15000}); };
    const os=$('[data-offsave]'); if (os) os.onclick=()=>this.offSave();
    const ol=$('[data-offlist]'); if (ol) ol.onclick=()=>this.offList();
    const oc=$('[data-offcheck]'); if (oc) oc.onclick=()=>{ UIx.offCheck=!UIx.offCheck; go(); };
    const wh=$('#windh'); if (wh) wh.oninput=()=>{ UIx.windH=+wh.value; $('#windlab').textContent=this.windLabel(); MapKit.draw(); this.panel(); };
    if ($('#map')){ MapKit.mount(); this.panel(); }
  }
};

