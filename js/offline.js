/* ===== Offline maps =====
   Saves the USGS map squares for a chosen area so the map works with no signal.
   Only map styles marked offline:true in CONFIG.maps can be saved (their terms allow it).
   Saved squares live in the 'offline-tiles' cache; the list of areas lives in S.offlineAreas. */
const OfflineMaps = {
  CACHE: 'offline-tiles',
  busy: null,                      // {done,total,failed,stop} while a download runs
  // Map square numbers for a latitude/longitude at zoom z (standard web-map tiling).
  tx: (lon,z) => Math.floor((lon+180)/360*2**z),
  ty: (lat,z) => { const r=lat*DEG; return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z); },
  zooms(z){ return {z0:Math.max(10,Math.min(z,16)-3), z1:16}; },
  tiles(b,z0,z1){ const out=[];
    for (let z=z0; z<=z1; z++){ const x0=this.tx(b[1],z), x1=this.tx(b[3],z), y0=this.ty(b[2],z), y1=this.ty(b[0],z);
      for (let x=x0; x<=x1; x++) for (let y=y0; y<=y1; y++) out.push({z,x,y}); }
    return out; },
  url(style,t){ return CONFIG.maps[style].url.replace('{z}',t.z).replace('{x}',t.x).replace('{y}',t.y); },
  count(b,z0,z1){ let n=0; for (let z=z0; z<=z1; z++) n+=(this.tx(b[3],z)-this.tx(b[1],z)+1)*(this.ty(b[0],z)-this.ty(b[2],z)+1); return n; },
  /* Fetch one square for saving. A tag on the address keeps the app's own "recently viewed" copies out of the way
     (those are sealed copies the browser won't let us store), and failures are retried with growing pauses. */
  async fetchTile(u,job){ for (let k=0;k<4;k++){ if (job.stop) return null;
      try{ const r=await fetch(u+(u.includes('?')?'&':'?')+'treeline=save',{mode:'cors',cache:'no-store'});
        if (r.ok) return r; job.codes[r.status]=(job.codes[r.status]||0)+1;
        if (r.status===429||r.status>=500) job.slow=Math.min(1500,(job.slow||60)*2); else return null;   // a flat 'no' (403, 404…) won't change on retry
      }catch(e){ job.codes.network=(job.codes.network||0)+1; }
      await new Promise(res=>setTimeout(res,[400,1200,3000][k]||3000)); }
    return null; },
  async save(area, onProgress){
    if (!('caches' in window)) throw new Error('This browser can\'t save maps');
    const list=this.tiles(area.b,area.z0,area.z1), c=await caches.open(this.CACHE);
    const job=this.busy={done:0,total:list.length,failed:0,bytes:0,stop:false,codes:{},slow:60};
    const put=async(u,res)=>{ const b=await res.clone().blob(); job.bytes+=b.size; await c.put(u,res); };
    // Check the first square on its own: if the server won't allow saving, stop right away.
    const u0=this.url(area.style,list[0]);
    if (!(await c.match(u0))){ const first=await this.fetchTile(u0,job); if (!first){ this.busy=null; throw new Error(`The map server didn't allow saving right now${Object.keys(job.codes).length?` (${Object.entries(job.codes).map(([k,v])=>k+'×'+v).join(', ')})`:''}. Try again later.`); } await put(u0,first); }
    job.done=1; onProgress&&onProgress(job);
    let i=1; const worker=async()=>{ while (i<list.length && !job.stop){ const u=this.url(area.style,list[i++]);
        try{ if (!(await c.match(u))){ const r=await this.fetchTile(u,job); if (r) await put(u,r); else job.failed++; } }catch(e){ job.failed++; }
        job.done++; if (job.done%10===0||job.done===list.length) onProgress&&onProgress(job);
        await new Promise(r=>setTimeout(r,job.slow)); } };          // polite pace: two at a time, slower if the server pushes back
    await Promise.all([worker(),worker()]);
    this.busy=null;
    if (job.stop) return {stopped:true, ...job};
    const cov=await this.coverage(area); area.n=cov.have; area.bytes=(area.bytes||0)+job.bytes; area.at=Date.now(); area.codes=job.codes; area.cov=cov.byZoom;
    const others=(S.offlineAreas||[]).filter(a=>a.id!==area.id); S.offlineAreas=others.concat(area); Store.save();
    return {...job, cov}; },
  // How much of an area is really saved, zoom level by zoom level.
  async coverage(area){ const c=await caches.open(this.CACHE), byZoom={}; let have=0, all=0;
    for (const t of this.tiles(area.b,area.z0,area.z1)){ const z=byZoom[t.z]=byZoom[t.z]||{have:0,all:0}; z.all++; all++; if (await c.match(this.url(area.style,t))){ z.have++; have++; } }
    return {have, all, byZoom}; },
  async remove(id){
    const area=(S.offlineAreas||[]).find(a=>a.id===id); if (!area) return;
    S.offlineAreas=S.offlineAreas.filter(a=>a.id!==id); Store.save();
    const keep=new Set(); for (const a of S.offlineAreas) for (const t of this.tiles(a.b,a.z0,a.z1)) keep.add(this.url(a.style,t));
    const c=await caches.open(this.CACHE);
    for (const t of this.tiles(area.b,area.z0,area.z1)){ const u=this.url(area.style,t); if (!keep.has(u)) await c.delete(u); } },
  mb: b => b ? (b/1048576).toFixed(b<10485760?1:0)+' MB' : '—'
};

// Picture shown where a map square isn't saved (gray hatching with a note).
OfflineMaps.missing = () => OfflineMaps._miss || (OfflineMaps._miss='data:image/svg+xml,'+encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><defs><pattern id="h" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="16" stroke="#8b8f87" stroke-width="3"/></pattern></defs><rect width="256" height="256" fill="#3b403c"/><rect width="256" height="256" fill="url(#h)" opacity=".35"/><text x="128" y="132" font-family="sans-serif" font-size="15" fill="#d9d6cc" text-anchor="middle">not saved</text></svg>'));
// "Check offline" view: draws only what's saved on this phone, exactly as it will look with no signal.
/* Map layer for the USGS maps. Each square comes from: the phone's saved copy, then the internet (skipped in
   "Check offline"), then an enlargement of a saved zoomed-out square (blurry but useful), then gray "not saved". */
OfflineMaps.layer = (t, offlineOnly) => { const Lyr=L.TileLayer.extend({ createTile(coords,done){ const img=document.createElement('img'); img.alt=''; const layer=this;
    const url=c=>t.url.replace('{z}',c.z).replace('{x}',c.x).replace('{y}',c.y), show=b=>{ const u=URL.createObjectURL(b); img.onload=()=>{ done(null,img); URL.revokeObjectURL(u); }; img.src=u; };
    const miss=()=>{ img.onload=()=>done(null,img); img.src=OfflineMaps.missing(); };
    const live=()=>new Promise(res=>{ img.onerror=()=>res(false); img.onload=()=>{ done(null,img); res(true); }; img.src=url(coords); });
    (async()=>{ try{
      const c=await caches.open(OfflineMaps.CACHE), hit=await c.match(url(coords)); if (hit) return show(await hit.blob());
      if (!offlineOnly && navigator.onLine!==false && await live()) return;
      for (let up=1; up<=4 && coords.z-up>=0; up++){ const f=2**up, p={x:Math.floor(coords.x/f), y:Math.floor(coords.y/f), z:coords.z-up}, h=await c.match(url(p)); if (!h) continue;
        const bmp=await createImageBitmap(await h.blob()), s=256/f, cv=document.createElement('canvas'); cv.width=cv.height=256; const g=cv.getContext('2d');
        g.imageSmoothingEnabled=true; g.drawImage(bmp,(coords.x%f)*s,(coords.y%f)*s,s,s,0,0,256,256);
        return cv.toBlob(b=>b?show(b):miss()); }
      miss(); }catch(e){ miss(); } })();
    return img; } }); return new Lyr(t.url,t.opt); };
// Which saved area (for the current map style) covers a point, if any.
OfflineMaps.covering = (lat,lon,style) => (S.offlineAreas||[]).find(a=>a.style===style&&lat>=a.b[0]&&lat<=a.b[2]&&lon>=a.b[1]&&lon<=a.b[3]) || null;
