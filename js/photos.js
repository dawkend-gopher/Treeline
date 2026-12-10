/* ===== Photos =====
   Journal photos are kept in the phone's IndexedDB (roomier than regular storage), shrunk to
   about 1600 px so each is a few hundred KB. Sits store only the photo ids. Downloaded backups
   include the photos, so restoring a backup brings them back. */
const Photos = {
  DB: KEYP+'photos', db:null, urls:{},
  open(){ if (this.db) return Promise.resolve(this.db);
    return new Promise((res,rej)=>{ const r=indexedDB.open(this.DB,1);
      r.onupgradeneeded=()=>r.result.createObjectStore('p');
      r.onsuccess=()=>{ this.db=r.result; res(this.db); }; r.onerror=()=>rej(r.error); }); },
  async tx(mode,fn){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('p',mode), st=t.objectStore('p'); const out=fn(st);
    t.oncomplete=()=>res(out&&'result' in out?out.result:undefined); t.onerror=()=>rej(t.error); }); },
  // Shrink a camera photo to a JPEG no wider/taller than max px.
  async shrink(file,max=1600){
    const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=URL.createObjectURL(file); });
    const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)), c=document.createElement('canvas');
    c.width=Math.round(img.naturalWidth*k); c.height=Math.round(img.naturalHeight*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(img.src);
    return new Promise(res=>c.toBlob(res,'image/jpeg',.82)); },
  async add(file){ const id=uid(), blob=await this.shrink(file); await this.tx('readwrite',st=>st.put(blob,id)); return id; },
  async url(id){ if (this.urls[id]) return this.urls[id]; const b=await this.tx('readonly',st=>st.get(id)); if (!b) return null; return this.urls[id]=URL.createObjectURL(b); },
  async del(ids){ for (const id of ids||[]){ await this.tx('readwrite',st=>st.delete(id)); if (this.urls[id]){ URL.revokeObjectURL(this.urls[id]); delete this.urls[id]; } } },
  // For backups: every photo still used by a sit, as text.
  async exportAll(){ const ids=new Set([...S.log.flatMap(e=>e.photos||[]),...(S.cams||[]).map(c=>c.photo),...(S.marks||[]).map(m=>m.photo).filter(Boolean)]), out={};
    for (const id of ids){ const b=await this.tx('readonly',st=>st.get(id)).catch(()=>null); if (b) out[id]=await new Promise(r=>{ const fr=new FileReader(); fr.onload=()=>r(fr.result); fr.readAsDataURL(b); }); }
    return out; },
  async importAll(map){ let n=0; for (const [id,data] of Object.entries(map||{})){ try{ const b=await (await fetch(data)).blob(); await this.tx('readwrite',st=>st.put(b,id)); n++; }catch(e){} } return n; },
  // Clean-up: remove photos nothing refers to anymore (not a sit, a snapshot, or the safety copy).
  async gc(){ const keep=new Set(); const add=d=>{ for (const e of arr(d&&d.log)) for (const id of e.photos||[]) keep.add(id); for (const c of arr(d&&d.cams)) keep.add(c.photo); for (const m of arr(d&&d.marks)) if (m.photo) keep.add(m.photo); };
    add(S); for (const s of Snapshots.list()) add(s.data); add(Backup.safety()&&Backup.safety().data);
    const keys=await this.tx('readonly',st=>st.getAllKeys()); for (const id of keys||[]) if (!keep.has(id)) await this.del([id]); },
  // Fill <img data-photo="id"> elements on screen.
  async fill(root=document){ for (const im of root.querySelectorAll('img[data-photo]')){ if (im.src) continue; const u=await this.url(im.dataset.photo).catch(()=>null); if (u) im.src=u; else im.alt='Photo missing'; } }
};
