/* ===== Scouting: food sources and trail camera photos =====
   Food sources: mark oaks, plots and fields on the map with how they're producing (not yet,
   starting, peak, done). Sits remember which food was active near the stand, so the journal
   can show which food sources produce for you.
   Trail cameras: add camera photos to a stand. Treeline reads the time the photo was taken from
   the file itself (EXIF), you tap what's in it, and the stand shows when deer move past it. */

const FOOD_TYPES=['White oak acorns','Red oak acorns','Food plot','Crop field','Browse / cutover','Persimmons','Other'];
const FOOD_STATUS=['Not yet','Starting','Peak','Done'];
const Foods = {
  // Status of a food source at time t (from its dated updates).
  statusAt(f,t){ const u=(f.updates||[]).filter(x=>x.t<=t).sort((a,b)=>b.t-a.t)[0]; return u?u.status:null; },
  active(f,t){ const s=this.statusAt(f,t); return s==='Starting'||s==='Peak'; },
  // Active food sources within ~400 yards of a stand at time t, nearest first.
  nearStand(st,t){ if (!st||!st.lat) return [];
    return (S.foods||[]).filter(f=>f.lat&&this.active(f,t)).map(f=>({f,yd:Geo.yards([st.lat,st.lon],[f.lat,f.lon])})).filter(x=>x.yd<=400).sort((a,b)=>a.yd-b.yd); },
  ago(t){ const d=Math.floor((Date.now()-t)/DAY); return d<=0?'today':d===1?'yesterday':`${d} days ago`; },
  edit(f,isNew){
    const cur=this.statusAt(f,Date.now())||'';
    const box=openSheet(`<div class="hd"><h2>${isNew?'New food source':'Edit food source'}</h2><button class="ghost" data-x>Close</button></div>
      <label for="fd_n">Name</label><input id="fd_n" value="${esc(f.name||'')}" placeholder="Big white oak by the creek">
      <label>What is it?</label><div class="choice" style="grid-template-columns:repeat(2,minmax(0,1fr))">${FOOD_TYPES.map(x=>`<button type="button" class="${f.type===x?'on':''}" data-ft="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <label>How is it producing right now?</label><div class="seg" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%">${FOOD_STATUS.map(x=>`<button type="button" class="${cur===x?'on':''}" data-fs="${x}">${x}</button>`).join('')}</div>
      <div class="help">Update this as you scout. Treeline keeps the dates, so your journal can match sits to what was producing then.</div>
      <label for="fd_no">Notes</label><textarea id="fd_no" placeholder="Acorns dropping heavy on the north side">${esc(f.notes||'')}</textarea>
      ${(f.updates||[]).length?`<details style="margin-top:8px"><summary class="small">History</summary><ul class="small" style="padding-left:18px">${f.updates.slice().sort((a,b)=>b.t-a.t).map(u=>`<li>${new Date(u.t).toLocaleDateString()}: ${esc(u.status)}</li>`).join('')}</ul></details>`:''}
      <div class="row" style="margin-top:18px"><button class="pri" data-fsave>Save</button>${isNew?'':`<button class="ghost" data-fdel>Delete</button>`}</div>`);
    let type=f.type||'', status=cur;
    box.addEventListener('click',e=>{ const t=e.target.closest('[data-ft]'); if (t){ type=t.dataset.ft; box.querySelectorAll('[data-ft]').forEach(b=>b.classList.toggle('on',b===t)); }
      const s=e.target.closest('[data-fs]'); if (s){ status=s.dataset.fs; box.querySelectorAll('[data-fs]').forEach(b=>b.classList.toggle('on',b===s)); }
      if (e.target.closest('[data-fsave]')){ f.name=box.querySelector('#fd_n').value||type||'Food source'; f.type=type; f.notes=box.querySelector('#fd_no').value; f.updates=f.updates||[];
        if (status && status!==cur) f.updates.push({t:Date.now(),status});
        if (isNew) S.foods.push(f); Store.save(); box.remove(); go(); }
      const d=e.target.closest('[data-fdel]'); if (d){ if (!d.dataset.sure){ d.dataset.sure=1; d.textContent='Tap again to delete'; return; } S.foods=S.foods.filter(x=>x.id!==f.id); Store.save(); box.remove(); go(); } }); },
  listHTML(){ const F=S.foods||[]; if (!F.length) return `<div class="card"><h3>${ic('tree')} Food sources</h3><p class="small muted">Press and hold on the map (or use the crosshair) and choose <b>Food source</b> to mark oaks, plots and fields. Update them as they start producing.</p></div>`;
    return `<div class="card"><h3>${ic('tree')} Food sources</h3>${F.map(f=>{ const s=this.statusAt(f,Date.now()), u=(f.updates||[]).slice().sort((a,b)=>b.t-a.t)[0];
      return `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><div><b>${esc(f.name)}</b><div class="tiny muted">${esc(f.type||'')}${u?` · updated ${this.ago(u.t)}`:''}</div></div><button class="${s==='Peak'?'brass':'ghost'}" data-fedit="${f.id}" style="min-width:96px">${esc(s||'Set status')}</button></div>`; }).join('')}</div>`; }
};

/* ---------- Trail cameras ---------- */
const Cams = {
  // Read the time a JPEG was taken (EXIF DateTimeOriginal, else DateTime). Returns ms or null.
  async exifTime(file){
    try{ const buf=await file.slice(0,256*1024).arrayBuffer(), v=new DataView(buf); if (v.getUint16(0)!==0xFFD8) return null;
      let o=2; while (o<v.byteLength-4){ const mk=v.getUint16(o), len=v.getUint16(o+2); if (mk===0xFFE1 && v.getUint32(o+4)===0x45786966){ return this.parseExif(v,o+10); } if ((mk&0xFF00)!==0xFF00) break; o+=2+len; }
    }catch(e){} return null; },
  parseExif(v,t0){ const le=v.getUint16(t0)===0x4949, u16=o=>v.getUint16(t0+o,le), u32=o=>v.getUint32(t0+o,le);
    const str=(o,n)=>{ let s=''; for (let i=0;i<n;i++){ const c=v.getUint8(t0+o+i); if (!c) break; s+=String.fromCharCode(c); } return s; };
    const ifd=(off,want)=>{ const n=u16(off), out={}; for (let i=0;i<n;i++){ const e=off+2+i*12, tag=u16(e); if (want.includes(tag)) out[tag]=tag===0x8769?u32(e+8):str(u32(e+8),20); } return out; };
    const a=ifd(u32(4),[0x0132,0x8769]); let s=a[0x0132];
    if (a[0x8769]){ const b=ifd(a[0x8769],[0x9003]); if (b[0x9003]) s=b[0x9003]; }
    const m=s&&s.match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/); if (!m) return null;
    return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]).getTime(); },
  // Add photos for a stand, then ask what's in each one.
  async add(files,standId){ const added=[];
    for (const f of files){ try{ const t=await this.exifTime(f), id=uid(), blob=await Photos.shrink(f,1000); await Photos.tx('readwrite',st=>st.put(blob,id));
      const c={id, photo:id, standId, t:t||f.lastModified||Date.now(), timeFrom:t?'camera':'file', does:0, bucks:0, other:0}; S.cams.push(c); added.push(c); }catch(e){} }
    Store.save(); if (added.length) this.tag(added,0); },
  tag(list,i){ const c=list[i]; if (!c) { go(); return; }
    const local=new Date(c.t-new Date(c.t).getTimezoneOffset()*6e4).toISOString().slice(0,16);
    const box=openSheet(`<div class="hd"><h2>Photo ${i+1} of ${list.length}</h2><button class="ghost" data-x>Done</button></div>
      <img data-photo="${c.photo}" alt="Trail camera photo" style="width:100%;border-radius:10px;max-height:40vh;object-fit:contain;background:#000">
      <label for="cm_t">Taken ${c.timeFrom==='camera'?'(read from the photo)':'(the photo had no time, so check this)'}</label><input id="cm_t" type="datetime-local" value="${local}">
      <div class="sitgrid" style="margin-top:10px">${['does','bucks','other'].map(k=>`<div class="sitc"><button class="sitplus" data-cadd="${k}"><b id="cv_${k}">${c[k]}</b><span>+ ${k==='does'?'Doe':k==='bucks'?'Buck':'Other'}</span></button><button class="ghost sitminus" data-csub="${k}">−1</button></div>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="pri" data-cnext>${i+1<list.length?'Next photo':'Save'}</button><button class="ghost" data-cdel>Delete photo</button></div>`);
    Photos.fill(box);
    box.addEventListener('click',e=>{ const a=e.target.closest('[data-cadd]'), s=e.target.closest('[data-csub]');
      if (a){ c[a.dataset.cadd]++; box.querySelector('#cv_'+a.dataset.cadd).textContent=c[a.dataset.cadd]; }
      if (s){ const k=s.dataset.csub; c[k]=Math.max(0,c[k]-1); box.querySelector('#cv_'+k).textContent=c[k]; }
      const save=()=>{ const tv=new Date(box.querySelector('#cm_t').value).getTime(); if (tv) c.t=tv; Store.save(); };
      if (e.target.closest('[data-cnext]')){ save(); box.remove(); this.tag(list,i+1); }
      if (e.target.closest('[data-x]')){ save(); }
      if (e.target.closest('[data-cdel]')){ S.cams=S.cams.filter(x=>x.id!==c.id); Photos.del([c.photo]); Store.save(); box.remove(); this.tag(list.filter(x=>x!==c),i); } }); },
  forStand(id){ return (S.cams||[]).filter(c=>c.standId===id); },
  // When deer show up on a stand's camera: by hour, with how much of it is in legal light.
  summary(id){ const L=this.forStand(id), tg=S.species==='deer'?S.deerTarget:'any';
    const n=c=>tg==='doe'?c.does:tg==='buck'?c.bucks:(c.does+c.bucks+c.other); const hits=L.filter(c=>n(c)>0);
    if (!L.length) return null; const hours=new Array(24).fill(0); hits.forEach(c=>hours[new Date(c.t).getHours()]+=n(c));
    const legal=hits.filter(c=>{ const d=Astro.day(midnight(Math.floor((c.t-midnight(0))/DAY)),S.location.lat,S.location.lon,S.legalMin,CONFIG.solunar); return d.legalStart&&c.t>=d.legalStart&&c.t<=d.legalEnd; }).length;
    const peak=hours.indexOf(Math.max(...hours));
    return {photos:L.length, hits:hits.length, hours, legal, peak, what:tg==='doe'?'does':tg==='buck'?'bucks':'deer', last:L.reduce((a,c)=>Math.max(a,c.t),0)}; },
  card(st){ const s=this.summary(st.id), max=s?Math.max(1,...s.hours):1;
    return `<div class="camcard"><div class="row between"><b class="small">${ic('camera',16)} Trail camera</b><label class="ghost small camadd" style="cursor:pointer">${ic('plus',16)} Add photos<input type="file" accept="image/*" multiple data-camfiles="${st.id}" hidden></label></div>
      ${s?`<div class="tiny muted" style="margin:4px 0">${s.photos} photo${s.photos>1?'s':''}, ${s.hits} with ${s.what}${s.hits?` · ${Math.round(s.legal/s.hits*100)}% in legal light · busiest around ${fmtH(midnight(0)+s.peak*HOUR)}`:''}</div>
        <div class="camhist" aria-label="When ${s.what} pass this camera, by hour">${s.hours.map((v,h)=>`<i style="height:${Math.round(v/max*100)}%" title="${h}:00 · ${v}"></i>`).join('')}</div><div class="camaxis tiny muted"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>12a</span></div>
        <button class="ghost tiny" data-camview="${st.id}" style="margin-top:6px;min-height:32px">See photos</button>`:'<div class="tiny muted" style="margin-top:4px">Add your camera\'s photos for this stand. Treeline reads when each was taken.</div>'}</div>`; },
  view(id){ const L=this.forStand(id).sort((a,b)=>b.t-a.t);
    const box=openSheet(`<div class="hd"><h2>Camera photos</h2><button class="ghost" data-x>Close</button></div>
      <div class="thumbs">${L.map(c=>`<button class="ghost" data-camtag="${c.id}" style="padding:0;min-height:0;position:relative"><img data-photo="${c.photo}" alt="Camera photo"><span class="tiny" style="position:absolute;left:2px;bottom:2px;background:#000a;color:#fff;padding:1px 4px;border-radius:4px">${new Date(c.t).toLocaleDateString([], {month:'numeric',day:'numeric'})} ${fmtH(c.t)}</span></button>`).join('')}</div>`);
    Photos.fill(box); box.addEventListener('click',e=>{ const b=e.target.closest('[data-camtag]'); if (b){ box.remove(); this.tag([S.cams.find(c=>c.id===b.dataset.camtag)],0); } }); },
  bind(root=document){
    root.querySelectorAll('[data-camfiles]').forEach(inp=>inp.onchange=ev=>{ const files=[...ev.target.files]; if (files.length){ toast(`Reading ${files.length} photo${files.length>1?'s':''}…`); this.add(files,inp.dataset.camfiles); } });
    root.querySelectorAll('[data-camview]').forEach(b=>b.onclick=()=>this.view(b.dataset.camview)); }
};
