/* ===== Field-test checklist for beta testers =====
   Things only a real phone in the woods can prove. Each tester marks Works / Problem / Skipped,
   adds a note, and sends the results through Feedback. Saved on the phone (S.fieldTest). */
const FieldTest = {
  ITEMS:[
    {id:'install', t:'Install to the home screen', how:'In Chrome, open the ⋮ menu and tap "Add to home screen" or "Install app". Open Treeline from the new icon.', look:'It opens full screen, without the browser bar.'},
    {id:'gps', t:'Your location', how:'Setup → "Use my phone\'s location". Allow location when the phone asks.', look:'Your spot fills in close to where you are, and the Forecast updates.'},
    {id:'offline', t:'Offline maps', how:'Stands → switch to the USGS aerial map → save a small area. Then turn on airplane mode, close Treeline, reopen it and look at that area.', look:'The saved area still shows aerial photos with no signal, including when you zoom in.'},
    {id:'stand', t:'Mark a stand and check the slope', how:'With signal, press and hold on the map at one of your stands → Stand. Fill in the name and good winds, then save. Tap the stand.', look:'Within a minute it shows a "Thermals" line about the slope, or says the ground is nearly flat.'},
    {id:'sit', t:'Sit counter', how:'Forecast → "In the stand" → Start my sit. Tap +Doe and +Buck a few times, then End sit and save to journal.', look:'The journal entry has the right counts and roughly the right hours.'},
    {id:'tilt', t:'Angle with the tilt sensor', how:'"In the stand" → "Measure the angle with my phone". Lay the phone flat, screen up, and point its top edge at something below you.', look:'It shows a believable number of degrees down, and the hold updates when you tap Use this angle.'},
    {id:'cam', t:'Trail camera photos', how:'Stands → tap a stand → Trail camera → Add photos. Pick a few real camera photos.', look:'The time on each photo matches when the camera took it, not when you copied it.'},
    {id:'recover', t:'Shot recovery (try it in the yard)', how:'"In the stand" → Mark a shot. Walk 30–50 yards in the direction you aimed, then follow the recovery screen back.', look:'The compass and distance point you roughly the right way, and the trail you walk shows on the map.'},
    {id:'bible', t:'Bible with no service', how:'Open Journal → Bible once with service and read a chapter. Then turn on airplane mode, close the app fully, reopen it and open the Bible again. Try Search and save a verse.', look:'The Bible opens and searches with no service, and your saved verses are still there.'},
    {id:'scout', t:'Scouting marks with no service', how:'Turn on airplane mode but keep location on. Open Stands → Scout, wait for the GPS line, then Mark where I am → Scrape (or anything). Walk a short game trail with Walk a game trail, then Stop.', look:'GPS finds you within a few minutes, the mark lands where you stood, and the walked trail follows your path.'},
    {id:'truck', t:'Find my truck', how:'Stands → Scout → I parked here at your truck. Walk a few hundred yards away and check the arrow and distance.', look:'The arrow points back to the truck and the yards count down as you walk back.'},
    {id:'photo', t:'Measure a group from a photo', how:'Range card → Sight-in (or Range sessions) → Measure my group from a photo. Follow the three steps on a real target.', look:'The group size and center look right compared with measuring with a ruler.'},
    {id:'range', t:'Holds match paper', how:'Locker → set your rifle, scope and load. At the range, shoot at a distance other than your zero (like 200 yd) and compare with the Range card.', look:'Your group lands within a couple of inches of where the card said. Write the distance and the difference in the note.'},
    {id:'wind', t:'Wind and weather match reality', how:'On a hunt or a walk, compare the Forecast wind direction and temperature with what you feel and see.', look:'Wind direction is right more often than not. Note any big misses.'},
    {id:'backup', t:'Backup file', how:'Setup → Download backup file. Save it somewhere you can find it, like Downloads or Drive.', look:'The file saves, and you can see it in your files.'},
    {id:'text', t:'Easy to read', how:'Setup → Text size → Large. Use the app for a few minutes.', look:'Nothing is cut off or overlapping. Note any screen that looks wrong.'}],
  st(id){ S.fieldTest=S.fieldTest||{}; return S.fieldTest[id]||(S.fieldTest[id]={s:'',n:''}); },
  card(){ const done=this.ITEMS.filter(i=>(S.fieldTest||{})[i.id]&&S.fieldTest[i.id].s).length;
    return `<div class="card" id="ftcard"><h3>${ic('check')} Field test checklist</h3>
      <p class="small muted" style="margin:4px 0 8px">For testers: try each of these on your phone, mark how it went, then tap <b>Send my results</b>. ${done}/${this.ITEMS.length} done.</p>
      ${this.ITEMS.map((it,i)=>{ const x=(S.fieldTest||{})[it.id]||{s:'',n:''};
        return `<details class="ftitem" ${x.s?'':''}><summary><span class="ftdot ft-${x.s||'none'}"></span><b>${i+1}. ${esc(it.t)}</b>${x.s?` <span class="tiny muted">· ${x.s==='ok'?'works':x.s==='bad'?'problem':'skipped'}</span>`:''}</summary>
          <p class="small" style="margin:8px 0 4px"><b>How:</b> ${esc(it.how)}</p><p class="small muted" style="margin:0 0 8px"><b>Look for:</b> ${esc(it.look)}</p>
          <div class="seg seg3">${[['ok','Works'],['bad','Problem'],['skip','Skipped']].map(([k,l])=>`<button class="${x.s===k?'on':''}" data-fts="${it.id}|${k}">${l}</button>`).join('')}</div>
          <textarea data-ftn="${it.id}" placeholder="${x.s==='bad'?'What went wrong?':'Notes (optional)'}" style="margin-top:8px;min-height:60px">${esc(x.n)}</textarea></details>`; }).join('')}
      <button class="brass wide" data-ftsend style="margin-top:12px">Send my results</button></div>`; },
  report(){ const L=this.ITEMS.map((it,i)=>{ const x=(S.fieldTest||{})[it.id]||{}; const s=x.s==='ok'?'WORKS':x.s==='bad'?'PROBLEM':x.s==='skip'?'skipped':'not tried';
    return `${i+1}. ${it.t}: ${s}${x.n?`\n   ${x.n.trim()}`:''}`; }); return `Field test results\n\n${L.join('\n')}`; },
  bind(){ $$('[data-fts]').forEach(b=>b.onclick=()=>{ const [id,s]=b.dataset.fts.split('|'), x=this.st(id); x.s=x.s===s?'':s; Store.save();
      const d=b.closest('details'); d.querySelectorAll('[data-fts]').forEach(o=>o.classList.toggle('on',o===b&&x.s===s)); d.querySelector('.ftdot').className=`ftdot ft-${x.s||'none'}`; });
    $$('[data-ftn]').forEach(t=>t.onchange=()=>{ this.st(t.dataset.ftn).n=t.value; Store.save(); });
    const sb=$('[data-ftsend]'); if (sb) sb.onclick=()=>{ $$('[data-ftn]').forEach(t=>{ this.st(t.dataset.ftn).n=t.value; }); Store.save(); Feedback.send('test', this.report()); }; }
};
