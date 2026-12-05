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
  async save(area, onProgress){
    if (!('caches' in window)) throw new Error('This browser can\'t save maps');
    const list=this.tiles(area.b,area.z0,area.z1), c=await caches.open(this.CACHE);
    const job=this.busy={done:0,total:list.length,failed:0,bytes:0,stop:false};
    // Check the first square on its own: if the server won't allow saving, stop right away.
    const first=await fetch(this.url(area.style,list[0]),{mode:'cors'}).catch(()=>null);
    if (!first || !first.ok){ this.busy=null; throw new Error('The map server didn\'t allow saving right now. Try again later.'); }
    const put=async(u,res)=>{ const b=await res.clone().blob(); job.bytes+=b.size; await c.put(u,res); };
    await put(this.url(area.style,list[0]),first); job.done=1; onProgress&&onProgress(job);
    let i=1; const worker=async()=>{ while (i<list.length && !job.stop){ const u=this.url(area.style,list[i++]);
        try{ if (!(await c.match(u))){ const r=await fetch(u,{mode:'cors'}); if (r.ok) await put(u,r); else job.failed++; } }catch(e){ job.failed++; }
        job.done++; if (job.done%10===0||job.done===list.length) onProgress&&onProgress(job);
        await new Promise(r=>setTimeout(r,60)); } };          // polite pace: two at a time with short pauses
    await Promise.all([worker(),worker()]);
    this.busy=null;
    if (job.stop) return {stopped:true, ...job};
    area.n=list.length-job.failed; area.bytes=job.bytes; area.at=Date.now();
    S.offlineAreas=(S.offlineAreas||[]).concat(area); Store.save();
    return job; },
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
OfflineMaps.layer = (t) => { const Lyr=L.TileLayer.extend({ createTile(coords,done){ const img=document.createElement('img'); img.alt=''; const url=this.getTileUrl(coords);
    const miss=()=>{ img.onload=()=>done(null,img); img.src=OfflineMaps.missing(); };
    caches.open(OfflineMaps.CACHE).then(c=>c.match(url)).then(r=>r?r.blob():null).then(b=>{ if (!b) return miss(); const u=URL.createObjectURL(b); img.onload=()=>{ done(null,img); URL.revokeObjectURL(u); }; img.src=u; }).catch(miss);
    return img; } }); return new Lyr(t.url,t.opt); };
// Which saved area (for the current map style) covers a point, if any.
OfflineMaps.covering = (lat,lon,style) => (S.offlineAreas||[]).find(a=>a.style===style&&lat>=a.b[0]&&lat<=a.b[2]&&lon>=a.b[1]&&lon<=a.b[3]) || null;
