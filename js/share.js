/* ===== Share stands and food sources with a hunting buddy =====
   No accounts or server: the places are packed into a link (or a small file). Opening the link
   in Treeline offers to add them. Only names, coordinates, height, good winds, food type and
   status travel. Notes, journal, photos and cameras never do. */
const Share = {
  pack(stands,foods){
    const o={v:1, s:stands.filter(x=>x.lat).map(x=>[x.name,+x.lat,+x.lon,x.height||'',(x.goodWinds||[]).join('')]),
      f:foods.filter(x=>x.lat).map(x=>[x.name,+x.lat,+x.lon,x.type||'',Foods.statusAt(x,Date.now())||''])};
    const b=btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    return `${location.origin}${location.pathname}#import=${b}`; },
  unpack(code){ try{ const b=code.replace(/-/g,'+').replace(/_/g,'/'); const o=JSON.parse(decodeURIComponent(escape(atob(b+'==='.slice((b.length+3)%4)))));
    if (o.v!==1) return null; const W=w=>String(w||'').match(/NE|NW|SE|SW|N|E|S|W/g)||[];
    return {stands:(o.s||[]).map(([name,lat,lon,height,gw])=>({name:String(name).slice(0,60),lat:+lat,lon:+lon,height:+height||'',goodWinds:W(gw)})).filter(x=>Math.abs(x.lat)<=90&&Math.abs(x.lon)<=180),
      foods:(o.f||[]).map(([name,lat,lon,type,status])=>({name:String(name).slice(0,60),lat:+lat,lon:+lon,type:FOOD_TYPES.includes(type)?type:'',status:FOOD_STATUS.includes(status)?status:''})).filter(x=>Math.abs(x.lat)<=90&&Math.abs(x.lon)<=180)}; }catch(e){ return null; } },
  // Pick what to share, then use the phone's share menu (or copy the link).
  open(){ const box=openSheet(`<div class="hd"><h2>Share places</h2><button class="ghost" data-x>Close</button></div>
      <p class="small muted">Send stands and food sources to a hunting buddy. They tap the link and Treeline offers to add them. Your notes, journal and photos are never included.</p>
      ${S.stands.filter(x=>x.lat).map(x=>`<label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" data-shs="${x.id}" checked style="width:24px;min-height:24px;flex:none"> ${ic('tree',16)} ${esc(x.name)}</label>`).join('')}
      ${(S.foods||[]).filter(x=>x.lat).map(x=>`<label class="row" style="gap:10px;margin:6px 0"><input type="checkbox" data-shf="${x.id}" checked style="width:24px;min-height:24px;flex:none"> ${ic('target',16)} ${esc(x.name)}</label>`).join('')}
      <button class="pri wide" data-shgo style="margin-top:14px">Share link</button>`);
    box.querySelector('[data-shgo]').onclick=async()=>{
      const st=S.stands.filter(x=>box.querySelector(`[data-shs="${x.id}"]`)?.checked), fd=(S.foods||[]).filter(x=>box.querySelector(`[data-shf="${x.id}"]`)?.checked);
      if (!st.length&&!fd.length){ toast('Pick at least one place'); return; }
      const url=this.pack(st,fd), text=`Treeline places: ${[...st,...fd].map(x=>x.name).join(', ')}`;
      try{ if (navigator.share){ await navigator.share({title:'Treeline places',text,url}); box.remove(); return; } }catch(e){ if (e&&e.name==='AbortError') return; }
      try{ await navigator.clipboard.writeText(url); toast('Link copied. Paste it in a text to your buddy.'); box.remove(); }catch(e){ prompt('Copy this link:',url); } }; },
  // Called at start-up and when the link is opened.
  check(){ const m=location.hash.match(/^#import=([A-Za-z0-9_-]+)/); if (!m) return false;
    const d=this.unpack(m[1]); history.replaceState(null,'',location.pathname+'#stands');
    if (!d||(!d.stands.length&&!d.foods.length)){ toast('That share link didn\'t work'); return true; }
    const dup=(a,list)=>list.some(x=>x.lat&&Math.abs(x.lat-a.lat)<1e-4&&Math.abs(x.lon-a.lon)<1e-4);
    const ns=d.stands.filter(x=>!dup(x,S.stands)), nf=d.foods.filter(x=>!dup(x,S.foods||[]));
    const box=openSheet(`<div class="hd"><h2>Add shared places?</h2><button class="ghost" data-x>Not now</button></div>
      ${ns.length||nf.length?`<ul class="small" style="padding-left:18px">${ns.map(x=>`<li>Stand: <b>${esc(x.name)}</b>${x.goodWinds.length?` (good winds ${x.goodWinds.join(', ')})`:''}</li>`).join('')}${nf.map(x=>`<li>Food source: <b>${esc(x.name)}</b>${x.status?` (${esc(x.status)})`:''}</li>`).join('')}</ul>
      <button class="pri wide" data-shadd>Add ${ns.length+nf.length} place${ns.length+nf.length>1?'s':''}</button>`:'<p class="small">You already have all of these places.</p>'}`);
    const add=box.querySelector('[data-shadd]'); if (add) add.onclick=()=>{
      ns.forEach(x=>S.stands.push({id:uid(),notes:'Shared with me',...x}));
      nf.forEach(x=>S.foods.push({id:uid(),name:x.name,lat:x.lat,lon:x.lon,type:x.type,notes:'Shared with me',updates:x.status?[{t:Date.now(),status:x.status}]:[]}));
      Store.save(); box.remove(); toast('Added'); go(); };
    return true; }
};
