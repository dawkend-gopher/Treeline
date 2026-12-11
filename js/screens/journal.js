/* ===== Hunt journal =====
   Each sit stores what you saw plus the conditions at that time (filled in automatically).
   Harvests add details and photos. "What's working" compares your sits to find patterns. */
Screens.journal = { label:'Journal',
  snapshot(t,standId){
    const st=S.stands.find(x=>x.id===standId), lat=st&&st.lat?st.lat:S.location.lat, lon=st&&st.lon?st.lon:S.location.lon;
    const d=new Date(t); d.setHours(0,0,0,0); const day=Astro.day(d.getTime(),lat,lon,S.legalMin,CONFIG.solunar);
    const wx=Weather.at(t), sp=huntSpec(), hs=huntScore({t,day,...wx},sp);
    const sol=hs.parts.find(p=>p.k==='solunar'), lt=hs.parts.find(p=>p.k==='light');
    return {score:hs.score, wind:wx.wind, dir:wx.dir!=null?compass(wx.dir):null, temp:wx.temp, pTrend:wx.pTrend, wxSrc:wx.src,
      inSol:sol?sol.v>=.75:false, edge:lt?lt.v>=.7:false, moon:day.moon.name,
      fx:sp.whitetail?Object.fromEntries(hs.parts.map(p=>[p.k,Math.round(p.v*100)/100])):undefined, rutN:Rut.days(t)!=null?Math.round(Rut.days(t)):undefined,
      food:(()=>{ const st=S.stands.find(x=>x.id===standId), nf=Foods.nearStand(st,t); return nf.length?`${nf[0].f.type||nf[0].f.name} (${Foods.statusAt(nf[0].f,t).toLowerCase()})`:undefined; })()};
  },
  calibCard(){ if (S.species!=='deer') return ''; const C=Calib.compute();
    if (!C.mult) return `<div class="tiny muted" style="margin-top:12px">After ${Calib.MIN} sits logged with this version (${C.n} so far), Treeline will start tuning the score to what you actually see.</div>`;
    if (S.calib===false) return `<div class="tiny muted" style="margin-top:12px">Score tuning is off (Setup).</div>`;
    const ch=Object.entries(C.mult).filter(([k,x])=>Math.abs(x-1)>=.05).sort((a,b)=>Math.abs(b[1]-1)-Math.abs(a[1]-1));
    return `<h3 style="font-size:17px;margin:14px 0 6px">Score tuned to your sits</h3><p class="small" style="margin:0">${ch.length?ch.map(([k,x])=>`<b>${esc(FACTOR_LABELS[k]||k)}</b> ${x>1?'counts more':'counts less'} (${x>1?'+':''}${Math.round((x-1)*100)}%)`).join(' · '):'Your sits match the research weights so far, so nothing changed.'}</p><p class="tiny muted">Based on ${C.n} sits. Changes are capped at 30% and grow as you log more.</p>`; },
  seen: e => (+e.bucks||0)+(+e.does||0)+(+e.other||0) || +e.seen || 0,

  /* ---------- What's working: compare groups of sits ---------- */
  patterns(){
    const L=S.log; if (L.length<3) return '';
    const tg=S.species==='deer'?S.deerTarget:'any', what=tg==='doe'?'does':tg==='buck'?'bucks':'seen', seenT=e=>Calib.seenFor(e,tg);
    const bar=(k,avg,max,n,extra='')=>`<div class="why" style="grid-template-columns:8em minmax(0,1fr) 6em;margin-bottom:4px"><span class="small">${esc(k)}</span><div class="meter"><i style="width:${Math.round(avg/max*100)}%;background:var(--brassbg)"></i></div><span class="tiny muted">${r1(avg)} ${what} · ${n} sit${n>1?'s':''}${extra}</span></div>`;
    const groups=[
      ['Wind direction', e=>e.dir],
      ['Stand', e=>e.standName],
      ['Barometer', e=>e.pTrend==null?null:e.pTrend<=-.6?'falling':e.pTrend>=.6?'rising':'steady'],
      ['Temperature', e=>e.temp==null?null:e.temp<40?'below 40°F':e.temp<60?'40–60°F':'60°F and up'],
      ['Solunar', e=>e.inSol?'in a period':'between periods'],
      ['Rut timing', e=>e.rutN==null?null:e.rutN<-35?'early season':e.rutN<-21?'pre-rut':e.rutN<0?'peak rut activity':e.rutN<10?'lockdown':e.rutN<35?'post-rut':'late season'],
      ['Day of week', e=>e.t?['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(e.t).getDay()]:null],
      ['Food near the stand', e=>(S.foods||[]).length?(e.food||'nothing producing'):null],
      ['Time of day', e=>e.edge?'dawn or dusk':'midday'],
      ['Moon', e=>e.moon]];
    const group=fn=>{ const m={}; for (const e of L){ const k=fn(e); if (k==null||k==='') continue; (m[k]=m[k]||[]).push(e); }
      return Object.entries(m).map(([k,v])=>({k,n:v.length,avg:v.reduce((a,e)=>a+seenT(e),0)/v.length,bucks:v.reduce((a,e)=>a+(+e.bucks||0),0)})).sort((a,b)=>b.avg-a.avg); };
    let html='';
    // Does Treeline's score actually match what you see?
    const hi=L.filter(e=>e.score>=70), lo=L.filter(e=>e.score<55);
    if (hi.length>=2 && lo.length>=2){ const a=hi.reduce((s,e)=>s+seenT(e),0)/hi.length, b=lo.reduce((s,e)=>s+seenT(e),0)/lo.length;
      html+=`<div class="callout small" style="margin:10px 0">${a>b*1.2?`<b>The hunt score is working for you.</b> High-score sits (70+) averaged ${r1(a)} ${what} vs ${r1(b)} on low-score sits.`:a<b*.85?`<b>The hunt score hasn't matched your sits yet.</b> High-score sits averaged ${r1(a)} ${what} vs ${r1(b)} on low-score ones. Your stands may follow their own rules, so lean on the patterns below.`:`<b>So far, high- and low-score sits look about the same</b> (${r1(a)} vs ${r1(b)} ${what}). Keep logging.`}</div>`; }
    // Best stand + wind combinations
    const combos=group(e=>e.standName&&e.dir?`${e.standName} · ${e.dir}`:null).filter(x=>x.n>=2).slice(0,3);
    if (combos.length){ const max=Math.max(...combos.map(x=>x.avg),1); html+=`<h3 style="font-size:17px;margin:14px 0 6px">Best stand and wind</h3>${combos.map(x=>bar(x.k,x.avg,max,x.n)).join('')}`; }
    for (const [name,fn] of groups){ const list=group(fn); if (list.length<2) continue; const max=Math.max(...list.map(x=>x.avg),1);
      html+=`<h3 style="font-size:17px;margin:14px 0 6px">${name}</h3>${list.map(x=>bar(x.k,x.avg,max,x.n,x.bucks?` · ${x.bucks} buck${x.bucks>1?'s':''}`:'')).join('')}`; }
    html+=this.calibCard();
    return html?`<div class="card"><h3>${ic('book')} What's working for you</h3><p class="small muted" style="margin:4px 0 0">Average ${tg==='doe'?'does':tg==='buck'?'bucks':'deer'} seen per sit${tg!=='any'?` (you're hunting ${tg==='doe'?'does':'mature bucks'}; change it on the Forecast)`:''}. A group with only 1–2 sits is a hint, not a pattern.</p>${html}</div>`:'';
  },

  render(){
    const all=[...S.log].sort((a,b)=>b.t-a.t), L=UIx.jFilter==='harvest'?all.filter(e=>e.harvest):all;
    const seen=all.reduce((a,e)=>a+this.seen(e),0), bucks=all.reduce((a,e)=>a+(+e.bucks||0),0), kills=all.filter(e=>e.harvest).length, meatLb=all.reduce((a,e)=>a+(e.harvest&&+(e.h||{}).meatLb||0),0);
    return `<div class="wrap"><div class="row between"><h1>Hunt journal</h1><button class="brass" id="logbtn" data-log>${ic('plus',18)} Log a sit</button></div>
      <a href="#bible" style="text-decoration:none"><button class="ghost" style="margin-top:8px;width:100%">${ic('book',18)} Bible</button></a>
      <button class="ghost" data-votd style="margin-top:8px;width:100%">${ic('sun',18)} Verse of the day</button>
      ${S.log.length?`<button class="ghost" data-wrapup style="margin-top:8px;width:100%">${ic('book',18)} Season wrap-up</button>`:''}
      ${(S.shots||[]).length?`<a href="#recover" style="text-decoration:none"><button class="ghost" style="margin-top:8px">${ic('target',18)} Shots and recovery (${S.shots.length})</button></a>`:''}
      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:14px 0">${[[all.length,'sits'],[all.length?r1(seen/all.length):'0','seen / sit'],[bucks,'bucks seen'],[kills,'harvested']].map(([v,l])=>`<div class="card" style="margin:0;text-align:center;padding:10px 4px"><div class="big">${v}</div><div class="tiny muted">${l}</div></div>`).join('')}</div>${meatLb?`<p class="small" style="margin:-4px 0 10px">${ic('drop',14)} <b>${Math.round(meatLb)} lb</b> of venison logged this season.</p>`:''}
      ${this.patterns() || `<p class="small muted">${all.length<3?'Log three sits and Treeline starts showing which winds, stands and conditions produce for you.':'Patterns show up once your sits differ in wind, stand, barometer or time of day.'}</p>`}
      ${all.length?`<div class="row between" style="margin:6px 0 10px"><div class="seg"><button class="${UIx.jFilter!=='harvest'?'on':''}" data-jf="all">All sits</button><button class="${UIx.jFilter==='harvest'?'on':''}" data-jf="harvest">Harvests</button></div><button class="ghost" data-csv>${ic('down',18)} Spreadsheet</button></div>`:''}
      ${L.map(e=>this.card(e)).join('') || (all.length?'<p class="small muted">No harvests logged yet.</p>':'')}</div>`;
  },
  card(e){ const h=e.harvest&&e.h||{}, n=this.seen(e), split=(+e.bucks||+e.does)?` (${+e.bucks||0} buck${+e.bucks===1?'':'s'}, ${+e.does||0} doe${+e.does===1?'':'s'}${+e.other?`, ${+e.other} other`:''})`:'';
    return `<div class="card"><div class="hd"><div><h3>${new Date(e.t).toLocaleDateString([], {weekday:'short',month:'short',day:'numeric'})} · ${fmtT(e.t)}</h3><div class="small muted">${esc(e.standName||S.location.name)}${e.hours?` · ${e.hours} h`:''}</div></div>${e.harvest?'<span class="badge">Harvest</span>':''}</div>
      <div class="small" style="margin-top:6px"><b>${n}</b> seen${split} · score ${e.score} · ${e.dir?`${Math.round(e.wind)} mph ${e.dir} · `:''}${e.temp!=null?Math.round(e.temp)+'°F · ':''}${esc(e.moon||'')}</div>
      ${e.harvest&&(h.sex||h.points||h.weight||h.dist)?`<div class="small" style="margin-top:4px">${[h.sex,h.age?`age ${h.age}`:'',h.points?`${h.points} points`:'',h.weight?`${h.weight} lb`:'',h.dist?`shot at ${h.dist} yd`:'',h.gun].filter(Boolean).map(esc).join(' · ')}</div>`:''}
      ${e.harvest&&(h.meat||h.meatLb||h.processor)?`<div class="small" style="margin-top:4px">${ic('drop',14)} ${[h.meat,h.meatLb?`${h.meatLb} lb of meat`:'',h.processor].filter(Boolean).map(esc).join(' · ')}</div>`:''}
      ${e.harvest&&Date.now()-e.t<3*DAY&&!['In the freezer','At the processor'].includes(h.meat)?Meat.card(e.t,'Meat care for this deer'):''}
      ${(e.photos||[]).length?`<div class="thumbs">${e.photos.map(id=>`<img data-photo="${id}" alt="Photo from this sit" data-big="${id}">`).join('')}</div>`:''}
      ${e.notes?`<p class="small muted" style="margin:6px 0 0">${esc(e.notes)}</p>`:''}
      <div class="row" style="margin-top:8px"><button class="ghost" data-elog="${e.id}">${ic('edit',18)} Edit</button><button class="ghost" data-dlog="${e.id}">Delete</button></div></div>`; },

  /* ---------- Add or edit a sit ---------- */
  edit(old){
    const isNew=!old||!old.id;
    const e=old?JSON.parse(JSON.stringify(old)):{photos:[],bucks:0,does:0,other:0,hours:3,h:{}}; e.h=e.h||{}; e.photos=e.photos||[];
    if (!isNew && !old.bucks && !old.does && !old.other && old.seen) e.other=old.seen;      // sits logged before buck/doe counts
    const dt=new Date(old?old.t:Date.now()); dt.setMinutes(dt.getMinutes()-dt.getTimezoneOffset()); const local=dt.toISOString().slice(0,16);
    const r=rifle(), l=curLoad(), gun=e.h.gun||`${r.name}${l?' · '+l.name:''}`, added=[];
    const num=(id,label,v,step=1)=>`<div><label for="${id}">${label}</label><input id="${id}" type="number" inputmode="decimal" step="${step}" min="0" value="${esc(v??'')}"></div>`;
    const box=openSheet(`<div class="hd"><h2>${isNew?(e.harvest?'Log your harvest':'Log a sit'):'Edit sit'}</h2><button class="ghost" data-x>Close</button></div>
      <label for="lg_t">When you started</label><input id="lg_t" type="datetime-local" value="${local}">
      <label for="lg_s">Stand</label><select id="lg_s"><option value="">${esc(S.location.name)}</option>${S.stands.map(st=>`<option value="${st.id}" ${st.id===(old&&old.standId!==undefined?e.standId:S.activeStandId)?'selected':''}>${esc(st.name)}</option>`).join('')}</select>
      <div class="f2">${num('lg_h','Hours sat',e.hours,.5)}${num('lg_b','Bucks seen',e.bucks)}${num('lg_d','Does seen',e.does)}${num('lg_o','Other / not sure',e.other)}</div>
      <label style="margin-top:12px"><input type="checkbox" id="lg_k" style="width:22px;min-height:22px" ${e.harvest?'checked':''}> I harvested an animal</label>
      <div id="lg_hv" ${e.harvest?'':'hidden'}><div class="f2">
        <div><label for="lg_sx">Buck or doe</label><select id="lg_sx">${['','Buck','Doe','Other'].map(x=>`<option ${e.h.sex===x?'selected':''}>${x}</option>`).join('')}</select></div>
        ${num('lg_pt','Points',e.h.points)}${num('lg_w','Weight (lb)',e.h.weight)}${num('lg_ds','Shot distance (yd)',e.h.dist)}</div>
        <label for="lg_g">Rifle and load</label><input id="lg_g" value="${esc(gun)}">
        <label for="lg_age">Estimated age</label><div class="row" style="gap:8px"><input id="lg_age" value="${esc(e.h.age||'')}" placeholder="e.g. 2.5+" style="flex:1"><button type="button" class="ghost" data-agekey style="flex:none">Help me age it</button></div>
        <h3 style="font-size:16px;margin:14px 0 4px">${ic('drop',16)} Meat</h3>
        <div class="f2"><div><label for="lg_ms">Where it is now</label><select id="lg_ms">${['','Hanging','In a cooler','At the processor','Processing it myself','In the freezer'].map(x=>`<option ${e.h.meat===x?'selected':''}>${x}</option>`).join('')}</select></div>
          ${num('lg_ml','Meat (lb)',e.h.meatLb)}</div>
        <label for="lg_pr">Processor (optional)</label><input id="lg_pr" value="${esc(e.h.processor||'')}" placeholder="Name and phone"></div>
      <label>Photos</label><div class="thumbs" id="lg_ph">${e.photos.map(id=>`<span class="thumbw"><img data-photo="${id}" alt="Photo"><button type="button" class="thumbx" data-rmph="${id}" aria-label="Remove photo">×</button></span>`).join('')}</div>
      <label class="filebtn">${ic('camera',18)} Add photos<input type="file" accept="image/*" multiple id="lg_f" hidden></label>
      <label for="lg_no">Notes</label><textarea id="lg_no" placeholder="Two does came in from the creek at 6:50">${esc(e.notes||'')}</textarea>
      <p class="tiny muted">Wind, temperature, barometer, moon and hunt score are filled in automatically from the forecast for that time.</p>
      <button class="pri wide" data-savelog>${isNew?'Save sit':'Save changes'}</button>`);
    Photos.fill(box);
    const v=id=>box.querySelector('#'+id).value;
    box.querySelector('#lg_k').onchange=ev=>{ box.querySelector('#lg_hv').hidden=!ev.target.checked; };
    box.querySelector('#lg_f').onchange=async ev=>{ for (const f of ev.target.files){ try{ const id=await Photos.add(f); added.push(id); e.photos.push(id);
        box.querySelector('#lg_ph').insertAdjacentHTML('beforeend',`<span class="thumbw"><img data-photo="${id}" alt="Photo"><button type="button" class="thumbx" data-rmph="${id}" aria-label="Remove photo">×</button></span>`); }catch(err){ toast('Couldn\'t add that photo'); } }
      Photos.fill(box); ev.target.value=''; };
    box.addEventListener('click',ev=>{ if (ev.target.closest('[data-agekey]')){ Aging.open(a=>{ const i=box.querySelector('#lg_age'); if (i) i.value=a; }); return; } });
    box.addEventListener('click',ev=>{ const x=ev.target.closest('[data-rmph]'); if (!x) return; const id=x.dataset.rmph; e.photos=e.photos.filter(p=>p!==id); x.parentElement.remove(); });
    // Closing without saving throws away photos added in this sheet.
    box.querySelector('[data-x]').addEventListener('click',()=>Photos.del(added));
    box.querySelector('[data-savelog]').onclick=()=>{
      const t=new Date(v('lg_t')).getTime()||Date.now(), sid=v('lg_s'), st=S.stands.find(x=>x.id===sid);
      const rec={...e, t, standId:sid||null, standName:st?st.name:S.location.name, hours:+v('lg_h')||'', bucks:+v('lg_b')||0, does:+v('lg_d')||0, other:+v('lg_o')||0,
        harvest:box.querySelector('#lg_k').checked, notes:v('lg_no'), photos:e.photos};
      rec.seen=rec.bucks+rec.does+rec.other;
      rec.h=rec.harvest?{sex:v('lg_sx'), points:+v('lg_pt')||'', weight:+v('lg_w')||'', dist:+v('lg_ds')||'', gun:v('lg_g'), meat:v('lg_ms'), meatLb:+v('lg_ml')||'', processor:v('lg_pr'), age:v('lg_age')}:{};
      // Conditions are re-read only if the time or stand changed (so edits don't overwrite them with today's forecast).
      if (isNew || old.t!==t || (old.standId||'')!==(sid||'')) Object.assign(rec, this.snapshot(t,sid));
      if (isNew) rec.id=uid();
      S.log = isNew ? S.log.concat(rec) : S.log.map(x=>x.id===old.id?rec:x);
      Store.save(); box.remove(); toast(isNew?'Sit logged':'Sit updated'); go(); };
  },
  big(id){ Photos.url(id).then(u=>{ if (!u) return; openSheet(`<div class="hd"><h2>Photo</h2><button class="ghost" data-x>Close</button></div><img src="${u}" alt="Photo from this sit" style="width:100%;border-radius:12px">`); }); },

  /* ---------- Export all sits as a spreadsheet (CSV opens in Sheets or Excel) ---------- */
  csv(){
    const cols=[['Date',e=>new Date(e.t).toLocaleDateString()],['Start',e=>fmtT(e.t)],['Stand',e=>e.standName],['Hours',e=>e.hours],['Bucks',e=>e.bucks??''],['Does',e=>e.does??''],['Other',e=>e.other??''],['Total seen',e=>this.seen(e)],
      ['Harvest',e=>e.harvest?'yes':''],['Buck/doe',e=>(e.h||{}).sex],['Points',e=>(e.h||{}).points],['Weight lb',e=>(e.h||{}).weight],['Shot yd',e=>(e.h||{}).dist],['Rifle and load',e=>(e.h||{}).gun],
      ['Hunt score',e=>e.score],['Wind mph',e=>e.wind!=null?Math.round(e.wind):''],['Wind from',e=>e.dir],['Temp F',e=>e.temp!=null?Math.round(e.temp):''],['Pressure trend',e=>e.pTrend!=null?r1(e.pTrend):''],['Moon',e=>e.moon],['Solunar period',e=>e.inSol?'yes':'no'],['Photos',e=>(e.photos||[]).length],['Notes',e=>e.notes]];
    const cell=x=>{ const s=String(x??''); return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s; };
    const text=[cols.map(c=>c[0]).join(','), ...[...S.log].sort((a,b)=>a.t-b.t).map(e=>cols.map(c=>cell(c[1](e))).join(','))].join('\r\n');
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+text],{type:'text/csv'})); a.download=`treeline-journal-${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); toast('Spreadsheet saved to Downloads'); },

  bind(){
    const vd=$('[data-votd]'); if (vd) vd.onclick=()=>Votd.open();
    const wu=$('[data-wrapup]'); if (wu) wu.onclick=()=>WrapUp.open();
    $$('[data-log]').forEach(b=>b.onclick=()=>this.edit(null));
    $$('[data-elog]').forEach(b=>b.onclick=()=>this.edit(S.log.find(e=>e.id===b.dataset.elog)));
    $$('[data-jf]').forEach(b=>b.onclick=()=>{ UIx.jFilter=b.dataset.jf; go(); });
    const c=$('[data-csv]'); if (c) c.onclick=()=>this.csv();
    $$('[data-big]').forEach(im=>im.onclick=()=>this.big(im.dataset.big));
    $$('[data-dlog]').forEach(b=>b.onclick=()=>{ if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Tap again to delete'; return; }
      S.log=S.log.filter(x=>x.id!==b.dataset.dlog); Store.save(); go(); });
    Photos.fill($('#view'));
  }
};
