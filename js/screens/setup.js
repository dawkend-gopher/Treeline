/* ===== Setup ===== */
Screens.setup = { label:'Setup',
  // Whitetail settings are edited as a draft. Nothing changes until Save, which returns to the Forecast.
  wtDraft(){ if (!UIx.wt){ const [m,d]=Rut.set()?S.rutDate.split('-').map(Number):[0,0];
      UIx.wt={tg:CONFIG.targets[S.deerTarget]?S.deerTarget:'any', m, d, moon:Math.round(+S.moonW||0), calib:S.calib!==false}; }
    return UIx.wt; },
  wtDirty(){ const w=this.wtDraft(), [m,d]=Rut.set()?S.rutDate.split('-').map(Number):[0,0];
    return w.tg!==S.deerTarget || w.m!==m || w.d!==d || w.moon!==Math.round(+S.moonW||0) || w.calib!==(S.calib!==false); },
  wtPeak(w){ if (!w.m||!w.d) return ''; const dt=new Date(2001,w.m-1,Math.min(w.d,new Date(2001,w.m,0).getDate()));
    return `Peak rut activity (bucks chasing and cruising in daylight) starts about <b>${new Date(dt.getTime()-14*DAY).toLocaleDateString([], {month:'long',day:'numeric'})}</b>.`; },
  whitetail(){
    const w=this.wtDraft(), MO=['','January','February','March','April','May','June','July','August','September','October','November','December'], C=Calib.compute();
    const step=(n,t,tip)=>`<div class="wtstep"><span class="wtn">${n}</span><b>${t}</b> ${tip?q(tip):''}</div>`;
    return `<div class="card" id="wtcard"><h3>${ic('target')} Whitetail score</h3>
      <p class="small muted" style="margin:4px 0 0">Make your choices, then tap <b>Save</b> at the bottom.</p>
      ${step(1,"What are you after?",'target')}
      <div class="seg seg3">${Object.entries(CONFIG.targets).map(([k,v])=>`<button class="${w.tg===k?'on':''}" data-wtg="${k}">${esc(v.label.replace(' (meat)',''))}</button>`).join('')}</div>
      <div class="help">${w.tg==='doe'?'Does follow food: early and late season score higher.':w.tg==='buck'?'Bucks follow the rut and avoid pressure: the rut and stand rest count most.':'A balance of the two.'}</div>
      ${step(2,"Your area's breeding date",'rutdate')}
      <a class="btnlink" href="https://www.mdwfp.com/wildlife-hunting/wildlife-species-program/deer-program/deer-breeding-date-map" target="_blank" rel="noopener"><button class="ghost" style="width:100%">${ic('map',18)} Open the MDWFP breeding date map</button></a>
      <div class="help">Find your county on the map and read its date. Outside Mississippi, use your state wildlife agency's rut or breeding map.</div>
      <div class="row" style="gap:8px;margin-top:8px"><select id="rd_m" aria-label="Month" style="flex:2"><option value="0">Month…</option>${[9,10,11,12,1,2].map(i=>`<option value="${i}" ${w.m===i?'selected':''}>${MO[i]}</option>`).join('')}</select>
        <select id="rd_d" aria-label="Day" style="flex:1"><option value="0">Day…</option>${[...Array(31)].map((_,i)=>`<option value="${i+1}" ${w.d===i+1?'selected':''}>${i+1}</option>`).join('')}</select></div>
      <div class="help" id="rdpeak">${this.wtPeak(w)||(w.m||w.d?'Pick both a month and a day.':'Until you set it, the rut counts as neutral in the score.')}</div>
      ${step(3,'How much should the moon count?','moonw')}
      <div class="row" style="gap:10px"><input id="s_moon" type="range" min="0" max="15" step="1" value="${w.moon}" style="flex:1"><b id="moonv" style="min-width:3em;text-align:right">${w.moon}%</b></div>
      <div class="help">Studies haven't found a consistent moon effect, so it starts at 5%. Set 0 to ignore it, or up to 15% if you trust the moon.</div>
      ${step(4,'Learn from my journal','')}
      <label style="justify-content:space-between;margin:0">Tune the score to what I see<input type="checkbox" data-calib ${w.calib?'checked':''} style="width:26px;min-height:26px;flex:none"></label>
      <div class="help">${C.mult?`Using ${C.n} logged sits.`:`Starts after ${Calib.MIN} sits logged with this version (${C.n} so far).`}</div>
      <div class="wtsave"><div class="tiny" id="wtdirty" style="color:var(--ox);min-height:1.2em">${this.wtDirty()?'You have unsaved changes.':''}</div>
        <button class="brass" data-wtsave style="width:100%">${ic('check',18)} Save and see my forecast</button>
        ${this.wtDirty()?'<button class="ghost" data-wtundo style="width:100%;margin-top:8px">Undo changes</button>':''}</div></div>`; },
  render(){
    const L=S.location;
    return `<div class="wrap"><h1>Setup</h1>
      <div class="card"><h3>${ic('book')} Bible</h3><p class="small muted" style="margin:4px 0 8px">Which translation to read, here and in the verse of the day.</p>
        ${Object.entries(Bible.TR).map(([k,v])=>`<label style="justify-content:flex-start;gap:10px;margin:6px 0"><input type="radio" name="s_bible" value="${k}" ${Bible.st().tr===k?'checked':''} style="width:22px;min-height:22px;flex:none"><span><b>${v.n}</b><br><span class="tiny muted">${v.d}</span></span></label>`).join('')}
        <div class="help">${Bible.data[Bible.st().tr]?'Saved on this phone. Works with no service.':'Downloads once (about 4 MB) the next time you open the Bible with service.'}</div></div>
      <div class="card"><h3>${ic('pin')} Hunting spot</h3>
        <label for="s_name">Name</label><input id="s_name" data-loc="name" value="${esc(L.name)}">
        <label for="s_coords">Coordinates</label><input id="s_coords" data-coords value="${L.lat}, ${L.lon}" inputmode="decimal">
        <div class="help">In Google Maps, press and hold your stand, copy the numbers that pop up (like 32.2732, -89.9859), and paste them here.</div>
        <button style="margin-top:12px" data-gps>${ic('pin',18)} Use my phone's location</button></div>
      <div class="card"><h3>${ic('target')} What you're hunting</h3><div class="choice">${Object.entries(CONFIG.species).map(([k,v])=>`<button class="${S.species===k?'on':''}" data-sp="${k}">${esc(v.label)}</button>`).join('')}</div>
        <label for="s_legal">Legal light, minutes before and after ${q('legal')}</label><input id="s_legal" type="number" inputmode="decimal" data-legal value="${S.legalMin}">
        <label for="s_alt">Elevation at your spot (ft)</label><input id="s_alt" type="number" inputmode="decimal" data-alt value="${S.env.altFt}"></div>
      <div class="card"><h3>${ic('eye')} Text size</h3><p class="small muted" style="margin:4px 0 8px">Make everything bigger and easier to read.</p>
        <div class="seg seg3">${[[1,'Normal'],[1.15,'Large'],[1.3,'Extra large']].map(([v,l])=>`<button class="${(+S.textScale||1)===v?'on':''}" data-tz="${v}">${l}</button>`).join('')}</div></div>
      ${S.species==='deer'?this.whitetail():''}
      ${ON_CLAUDE?'':`<div class="card"><h3>${ic('rifle')} Install Treeline</h3><p class="small" style="margin-top:4px">Put Treeline on your home screen so it opens like an app and works offline in the woods.</p>
        ${UIx.installEvt?`<button class="brass" data-install>Install app</button>`:`<p class="small muted">In Chrome, tap the ⋮ menu, then <b>Add to Home screen</b> (or <b>Install app</b>). If it's already installed, you're set.</p>`}</div>`}
      <div class="card"><h3>${ic('arc')} Ballistics</h3>
        <label style="justify-content:space-between">Use the G7 BC when a load has one ${q('g7')}<input type="checkbox" data-g7 ${S.useG7!==false?'checked':''} style="width:26px;min-height:26px;flex:none"></label></div>
      <div class="card"><h3>${ic('chat')} Send feedback</h3><p class="small muted" style="margin:4px 0 10px">Found a bug or have an idea? This opens a message with your app version and phone details already filled in. Your rifles, stands and journal are not included.</p>
        <textarea id="fb_t" placeholder="What happened, or what would you like to see?"></textarea>
        <div class="row" style="margin-top:10px"><button class="brass" data-fb="bug">Report a problem</button><button data-fb="idea">Suggest an idea</button></div></div>
      ${FieldTest.card()}
      <details class="card"><summary><b>Data sources and credits</b></summary>
        <ul class="small" style="padding-left:20px;margin-top:8px">
          <li><a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo.com</a> (CC BY 4.0)</li>
          <li>Weather alerts: U.S. National Weather Service (public domain). Treeline is not a warning service.</li>
          <li>USGS aerial and topo maps: U.S. Geological Survey, The National Map (public domain)</li>
          <li>Satellite map: Esri, Maxar, Earthstar Geographics and the GIS user community</li>
          <li>Street and Topo maps: © OpenStreetMap contributors; OpenTopoMap (CC BY-SA)</li>
          <li>Map engine: Leaflet. Fonts: Oswald and Source Sans 3 (SIL Open Font License)</li>
          <li>Ammo specs: each manufacturer's published data, with sources listed in the ammo picker. Brand names belong to their owners.</li>
        </ul></details>
      <div class="card"><h3>${ic('check')} Help</h3><div class="row"><button data-tours>Replay the guided tours</button><button data-wiz>Run first-time setup again</button></div></div>
      <div class="card" id="datacard"><h3>${ic('gear')} Your data</h3>
        <p class="small">${Store.mode==='cloud'?'Your rifles and settings save to your Claude account and follow you to any device where you open this page.':'Your rifles, stands and journal are saved on this phone only.'}</p>
        ${ON_CLAUDE||Store.mode==='cloud'?'':`<dl class="kv small" style="margin-bottom:12px"><dt>Last backup</dt><dd>${Backup.daysSince()==null?'Never':Backup.daysSince()===0?'Today':Backup.daysSince()+' days ago'}</dd>
          <dt>Storage</dt><dd>${UIx.persist===true?'Protected':UIx.persist===false?'Chrome may clear it':'Checking…'}</dd></dl>
          ${UIx.persist===false?`<p class="tiny muted" style="margin-top:-4px">Chrome only promises to keep a site's data once it's installed or used often. Installing Treeline to your home screen usually fixes this. Backups are your safety net either way.</p>`:''}`}
        ${ON_CLAUDE?'':`<div class="row" style="margin-bottom:10px"><button class="brass" data-dlfile>Download backup file</button><label class="btnlike" style="margin:0"><input type="file" id="s_file" accept=".json,application/json" style="display:none"><span style="display:inline-flex;min-height:46px;align-items:center;padding:0 18px;border:1px solid var(--line);border-radius:12px;background:var(--panel);cursor:pointer">Restore from file</span></label></div>`}
        <div class="row"><button data-copy>Copy backup</button><button data-restore>Restore from backup</button></div>
        <textarea id="s_backup" style="margin-top:12px" placeholder="Paste a backup here, then tap Restore"></textarea>
        ${Backup.safety()?`<div class="warn small" style="margin-top:12px">A safety copy from ${new Date(Backup.safety().at).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} is saved (before your last ${esc(Backup.safety().why)}). <button class="ghost" data-undo style="margin-top:6px">Undo and go back to it</button></div>`:''}
        ${Snapshots.list().length?`<h3 style="margin-top:16px">Automatic snapshots</h3><p class="tiny muted">A copy from each of the last ${Snapshots.MAX} days you opened Treeline, kept on this phone.</p>
          ${Snapshots.list().map((x,i)=>`<button class="ghost" style="margin-top:6px" data-snap="${i}">${new Date(x.at).toLocaleString([], {weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} · ${arr(x.data.rifles).length} rifle(s), ${arr(x.data.log).length} sit(s)</button>`).join('')}`:''}
        <button class="ghost" style="margin-top:12px" data-reset>Reset to sample data</button></div>
      ${CHANNEL==='dev'?`<div class="card"><h3>Preview copy</h3><p class="small">This is the test version at /dev/. It keeps its own data, separate from the real app, so nothing you do here touches anyone's real data.</p>
        <button data-devcopy>Copy my real data into the preview</button></div>`:''}
      <p class="tiny muted" style="text-align:center">Treeline ${esc(RELEASE.version)}${CHANNEL==='dev'?' · preview':''} · data format ${SCHEMA}</p>
      <div class="card"><h3>How the numbers work</h3><p class="small">Sun, moon and solunar times are calculated on your phone from your coordinates, so they work with no signal. For whitetail, the hunt score is built from GPS-collar research and weighted for does, bucks or any deer (tap any hour on the Forecast to see each factor and how strong its evidence is). Other species use simpler rule-of-thumb scores. Ballistics use a standard drag model (G1/G7) with your BC, velocity, scope height, temperature and elevation. They'll get you on paper fast, but always confirm on paper before you hunt.</p></div></div>`;
  },
  bind(){
    $('[data-loc]').onchange=e=>{ S.location.name=e.target.value; Store.save(); };
    $('[data-coords]').onchange=e=>{ const m=e.target.value.match(/(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/);
      if (!m || Math.abs(+m[1])>90 || Math.abs(+m[2])>180){ toast('Couldn\'t read those coordinates'); return; }
      S.location.lat=+m[1]; S.location.lon=+m[2]; Store.save(); Weather.load(true).then(()=>toast('Location saved')); };
    $('[data-gps]').onclick=()=>{ if (!navigator.geolocation){ toast('Location isn\'t available here'); return; }
      navigator.geolocation.getCurrentPosition(p=>{ S.location.lat=+p.coords.latitude.toFixed(4); S.location.lon=+p.coords.longitude.toFixed(4); Store.save(); Weather.load(true); go(); },
        ()=>toast('Location is blocked here. Paste coordinates instead.'),{timeout:10000}); };
    $$('[data-tz]').forEach(b=>b.onclick=()=>{ S.textScale=+b.dataset.tz; Store.save(); go(); });
    if ($('#wtcard')){ const W=this.wtDraft(), dirty=()=>{ $('#wtdirty').textContent=this.wtDirty()?'You have unsaved changes.':''; };
      $$('[data-wtg]').forEach(b=>b.onclick=()=>{ W.tg=b.dataset.wtg; go(); });
      const rd=()=>{ W.m=+$('#rd_m').value; W.d=+$('#rd_d').value; $('#rdpeak').innerHTML=this.wtPeak(W)||'Pick both a month and a day.'; dirty(); };
      $('#rd_m').onchange=rd; $('#rd_d').onchange=rd;
      $('#s_moon').oninput=e=>{ W.moon=+e.target.value; $('#moonv').textContent=W.moon+'%'; dirty(); };
      $('[data-calib]').onchange=e=>{ W.calib=e.target.checked; dirty(); };
      const undo=$('[data-wtundo]'); if (undo) undo.onclick=()=>{ UIx.wt=null; go(); };
      $('[data-wtsave]').onclick=()=>{
        if ((W.m&&!W.d)||(!W.m&&W.d)){ toast('Pick both a month and a day for your breeding date'); $('#rd_m').focus(); return; }
        S.deerTarget=W.tg; S.moonW=W.moon; S.calib=W.calib;
        if (W.m&&W.d) S.rutDate=`${String(W.m).padStart(2,'0')}-${String(Math.min(W.d,new Date(2001,W.m,0).getDate())).padStart(2,'0')}`;
        Store.save(); UIx.wt=null; UIx.weekKey=null; UIx.scrollTo='#seasoncard'; toast('Saved'); location.hash='forecast'; }; }
    if (UIx.focusWt){ UIx.focusWt=false; const c=$('#wtcard'); if (c) setTimeout(()=>c.scrollIntoView({block:'start'}),50); }
    $$('[data-sp]').forEach(b=>b.onclick=()=>{ S.species=b.dataset.sp; Store.save(); go(); });
    $$('[name=s_bible]').forEach(x=>x.onchange=()=>{ Bible.st().tr=x.value; Store.save(); Bible.load(x.value).then(()=>{ if (location.hash==='#setup') go(); }).catch(()=>{}); go(); });
    $('[data-legal]').onchange=e=>{ S.legalMin=+e.target.value||0; Store.save(); };
    $('[data-alt]').onchange=e=>{ S.env.altFt=+e.target.value||0; Store.save(); };
    $$('[data-snap]').forEach(b=>b.onclick=()=>{ if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Tap again to go back to this snapshot'; return; }
      if (Snapshots.restore(+b.dataset.snap)){ toast('Restored. A safety copy of your current data was kept.'); go(); } });
    const dc=$('[data-devcopy]'); if (dc) dc.onclick=()=>{ try{ const o=JSON.parse(localStorage.getItem('treeline.v1')||'null'); if (!o) throw 0;
      Backup.keepSafety('copy from real app'); S=upgrade(o); S.onboarded=true; Store.save(); toast('Copied. Your real data was not changed.'); go(); }catch(e){ toast('No real-app data found on this phone'); } };
    $$('[data-fb]').forEach(b=>b.onclick=()=>Feedback.send(b.dataset.fb, $('#fb_t').value));
    FieldTest.bind();
    $('[data-g7]').onchange=e=>{ S.useG7=e.target.checked; Store.save(); toast(S.useG7?'Using G7 when available':'Using G1 only'); };
    $('[data-tours]').onclick=()=>{ S.tours={}; Store.save(); toast('Tours will play as you open each tab'); };
    $('[data-wiz]').onclick=()=>Wizard.open();
    const ins=$('[data-install]'); if (ins) ins.onclick=async()=>{ const e=UIx.installEvt; UIx.installEvt=null; try{ e.prompt(); await e.userChoice; }catch(_){} go(); };
    const dl=$('[data-dlfile]'); if (dl) dl.onclick=()=>{ Backup.download().then(go); };
    const fi=$('#s_file'); if (fi) fi.onchange=async()=>{ try{ const o=JSON.parse(await fi.files[0].text()); if (!o.rifles||!o.rifles.length) throw 0; if ((+o.schema||1)>SCHEMA){ toast('That backup is from a newer Treeline. Reload the app first.'); return; } Backup.keepSafety('restore'); const ph=o._photos; delete o._photos; S=upgrade(o); S.onboarded=true; Store.save(); const n=ph?await Photos.importAll(ph):0; toast(`Restored${n?` with ${n} photos`:''}. A safety copy of your old data was kept.`); go(); }catch(e){ toast('That file isn\'t a Treeline backup'); } };
    $('[data-copy]').onclick=async()=>{ const txt=JSON.stringify(S); $('#s_backup').value=txt;
      try{ await navigator.clipboard.writeText(txt); S.lastBackup=Date.now(); Store.save(); toast('Backup copied'); }catch(e){ $('#s_backup').select(); toast('Select the text and copy it'); } };
    $('[data-restore]').onclick=e=>{ const b=e.currentTarget; try{ const o=JSON.parse($('#s_backup').value); if (!o.rifles||!o.rifles.length) throw 0; if ((+o.schema||1)>SCHEMA){ toast('That backup is from a newer Treeline. Reload the app first.'); return; }
      if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Tap again: this replaces everything here'; return; }
      Backup.keepSafety('restore'); S=upgrade(o); Store.save(); toast('Restored. A safety copy of your old data was kept.'); go(); }catch(e){ toast('That backup didn\'t read correctly'); } };
    $('[data-reset]').onclick=e=>{ const b=e.currentTarget; if (!b.dataset.sure){ b.dataset.sure=1; b.textContent='Tap again to erase everything'; return; } Backup.keepSafety('reset'); S=defaults(); S.onboarded=true; Store.save(); go(); };
    const un=$('[data-undo]'); if (un) un.onclick=()=>{ if (Backup.undo()){ toast('Back to your safety copy'); go(); } };
  }
};

