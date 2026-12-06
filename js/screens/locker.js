/* ===== Rifle Locker ===== */
Screens.locker = { label:'Locker',
  // "Pick my scope" at the top of the rifle form: fills reticle, click value and the power the marks are true at.
  scopeTop(o){ return ()=>{ const t=o.reticle==='My scope (picked from the list)'&&o.scopeRet;
    return `<div class="callout small" style="margin:6px 0 4px">${t?`${ic('scope',16)} <b>${esc(o.scopeRet.name)}</b>${o.scopeRet.derived?'<div class="tiny muted">The post-tip hold is worked out from Leupold\'s chart. Check it on paper.</div>':''}`:'Pick your scope and Treeline fills in the reticle, click value and the power its marks are true at.'}
      <button type="button" class="brass wide" data-pickscope style="margin-top:8px">${t?'Change scope':'Pick my scope from the list'}</button></div>`; }; },
  scopeSheet(box,o){ box.addEventListener('click',e=>{ if (!e.target.closest('[data-pickscope]')) return;
    scopePicker((ent,top)=>{ box.redraw();   // keep anything typed so far
      o.scopeRet=ScopeDB.reticle(ent,top); o.scopeId=ent.id; o.reticle='My scope (picked from the list)'; o.clickValue=ent.click; o.clickUnit=ent.cu; o.retMag=ent.kind==='plex'?'':top;
      const set=(k,v)=>{ const el=box.querySelector('#f_'+k); if (el) el.value=v; };
      set('reticle',o.reticle); set('clickValue',o.clickValue); set('clickUnit',o.clickUnit); set('retMag',o.retMag); box.redraw(); toast('Scope filled in'); }); }); },
  // One load as a full-width tile. Tap the tile to select it; Sight in / Edit buttons sit along the bottom.
  loadTile(r,l){
    const sel=l.id===r.activeLoadId&&r.id===S.activeRifleId, zero=l.id===r.zeroLoadId, c=correction(r,l), has=+l.mv>0||+l.mvChrono>0||+l.mvTrued>0, m=has?effMV(r,l):null;
    const bc=usesG7(l)?l.bc7:(l.bc||'—'), bcm=usesG7(l)?'G7':esc(l.model||'G1');
    const sw = zero ? `<div class="lt-zero">${ic('check',18)} Your scope is sighted in with this load</div>`
      : `<div class="lt-switch"><span class="tiny">When you switch to this load</span><b>${c.up||c.right?`Dial ${dirWord(c.up,'UP','DOWN')}${c.right?`, ${dirWord(c.right,'RIGHT','LEFT')}`:''}`:'No change needed'}</b>
          <span class="tiny">${c.source==='confirmed'?'Confirmed at the range':'Estimate. Confirm with a shot or two.'}</span></div>`;
    return `<div class="ltile ${sel?'sel':''}" data-sel="${r.id}|${l.id}" role="button" tabindex="0" aria-pressed="${sel}" aria-label="${esc(l.name)}${sel?', selected':', tap to select'}">
      <div class="lt-top"><div class="lt-name">${esc(l.name)}</div><div class="lt-badges">${zero?'<span class="badge">Zero load</span>':''}${sel?`<span class="badge sel">${ic('check',14)} Selected</span>`:'<span class="tiny muted">Tap to select</span>'}</div></div>
      <div class="tiny muted">${esc(l.kind||'Factory')}${l.kind==='Handload'&&l.powder?` · ${esc(l.powder)} ${esc(l.charge)} gr`:''}</div>
      <div class="lt-stats"><div><b>${m?m.v:'—'}</b><span>fps${m?` · ${esc(m.src)}`:''}</span></div><div><b>${l.grains||'—'}</b><span>grain bullet</span></div><div><b>${bc}</b><span>${bcm} BC</span></div></div>
      ${sw}
      <div class="lt-actions"><button data-sight="${r.id}|${l.id}">${ic('target',20)} Sight in</button><button data-editl="${r.id}|${l.id}">${ic('edit',20)} Edit</button></div></div>`; },
  render(){
    return `<div class="wrap"><div class="row between"><h1>Rifle locker</h1><button class="brass" data-addrifle>${ic('plus',18)} Add rifle</button></div>
      <p class="small muted">Your scope is sighted in with the <b>Zero load</b>. Other loads show what to dial when you switch to them.</p>
      ${S.rifles.map(r=>{ const inUse=r.id===S.activeRifleId, ret=reticleOf(r);
        return `<div class="card rcard ${inUse?'inuse':''}">
        <div class="rc-head"><div><h2>${esc(r.name)}</h2><div class="small muted">${esc(r.caliber||'Caliber not set')}</div></div>${inUse?'<span class="badge">In use</span>':`<button class="brass" data-act="${r.id}">Use this rifle</button>`}</div>
        <div class="rc-chips"><span>${r.clickValue} ${esc(r.clickUnit)} per click</span><span>${r.zeroYd} yd zero</span>${+r.barrelIn?`<span>${r.barrelIn}" barrel</span>`:''}${ret.unit?`<span>${esc(ret.name)}</span>`:''}</div>
        ${r.notes?`<p class="small muted" style="margin:8px 0 0">${esc(r.notes)}</p>`:''}
        <button class="ghost wide" data-editr="${r.id}" style="margin-top:10px">${ic('edit',18)} Edit rifle and scope</button>
        <div class="rc-label">Loads (${r.loads.length})</div>
        ${r.loads.map(l=>this.loadTile(r,l)).join('')}
        <button class="addtile" data-addload="${r.id}">${ic('plus',20)} Add a load</button>
        ${S.rifles.length>1?`<button class="ghost" data-delr="${r.id}" style="margin-top:10px">Delete this rifle</button>`:''}</div>`; }).join('')}
      <div class="warn safety tiny">Handload fields are for your records only. This app never suggests powder charges; use a published load manual.</div></div>`;
  },
  bind(){
    const on=(sel,fn)=>$$(`[${sel}]`).forEach(b=>b.onclick=()=>fn(b.getAttribute(sel)));
    on('data-act',id=>{ S.activeRifleId=id; Store.save(); go(); });
    $$('.ltile button').forEach(b=>b.addEventListener('click',e=>e.stopPropagation()));
    $$('.ltile').forEach(t=>t.onkeydown=e=>{ if (e.key==='Enter'||e.key===' '){ e.preventDefault(); t.click(); } });
    on('data-sel',v=>{ const [rid,lid]=v.split('|'); S.activeRifleId=rid; S.rifles.find(r=>r.id===rid).activeLoadId=lid; Store.save(); go(); });
    on('data-sight',v=>{ const [rid,lid]=v.split('|'); S.activeRifleId=rid; S.rifles.find(r=>r.id===rid).activeLoadId=lid; Store.save(); location.hash='zero'; });
    on('data-editr',id=>{ const r=S.rifles.find(x=>x.id===id), o={...r}; Screens.locker.scopeSheet(sheet('Edit rifle',CONFIG.rifleFields,o,v=>{ Object.assign(r,v); Store.save(); go(); },'',Screens.locker.scopeTop(o)),o); });
    on('data-addrifle',()=>{ const lid=uid(); const r={id:uid(),name:'New rifle',caliber:'',sightIn:1.5,clickUnit:'MOA',clickValue:.25,zeroYd:100,twist:'',notes:'',zeroLoadId:lid,activeLoadId:lid,
      loads:[{id:lid,name:'First load',kind:'Factory',grains:'',bc:'',model:'G1',mv:'',notes:'',fixUp:null,fixRight:null}]};
      this.scopeSheet(sheet('New rifle',CONFIG.rifleFields,r,o=>{ S.rifles.push(o); S.activeRifleId=o.id; Store.save(); go(); },'',this.scopeTop(r)),r); });
    on('data-editl',v=>{ const [rid,lid]=v.split('|'), r=S.rifles.find(x=>x.id===rid), l=loadOf(r,lid);
      const extra=`<div class="row" style="margin-top:16px">${l.id!==r.zeroLoadId?`<button data-mkzero>Make this the zero load</button>`:''}${r.loads.length>1?`<button class="ghost" data-dell>Delete load</button>`:''}</div>`;
      const box=sheet('Edit load',CONFIG.loadFields,{...l},o=>{ Object.assign(l,o); Store.save(); go(); },extra,PICK_BTN);
      box.addEventListener('click',e=>{
        if (e.target.closest('[data-pickammo]')) ammoPicker(r.caliber, ent=>fillLoadForm(box,ent));
        if (e.target.closest('[data-mkzero]')){ r.zeroLoadId=l.id; r.loads.forEach(x=>{x.fixUp=null;x.fixRight=null;}); Store.save(); box.remove(); toast('Zero load changed'); go(); }
        const d=e.target.closest('[data-dell]'); if (d){ if (d.dataset.sure){ r.loads=r.loads.filter(x=>x.id!==l.id); if (r.zeroLoadId===l.id) r.zeroLoadId=r.loads[0].id; if (r.activeLoadId===l.id) r.activeLoadId=r.loads[0].id; Store.save(); box.remove(); go(); }
          else { d.dataset.sure=1; d.textContent='Tap again to delete'; } } }); });
    on('data-addload',rid=>{ const r=S.rifles.find(x=>x.id===rid);
      const box=sheet('New load',CONFIG.loadFields,{id:uid(),name:'New load',kind:'Factory',grains:'',bc:'',model:'G1',mv:'',notes:'',fixUp:null,fixRight:null},o=>{ r.loads.push(o); Store.save(); go(); },'',PICK_BTN);
      box.addEventListener('click',e=>{ if (e.target.closest('[data-pickammo]')) ammoPicker(r.caliber, ent=>fillLoadForm(box,ent)); }); });
    on('data-delr',id=>{ const b=$(`[data-delr="${id}"]`); if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Tap again to delete'; return; }
      S.rifles=S.rifles.filter(r=>r.id!==id); S.activeRifleId=S.rifles[0].id; Store.save(); go(); });
  }
};

