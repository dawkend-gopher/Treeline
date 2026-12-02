/* ===== Under the hood =====
   A plain-English, live explanation of the ballistics math, shown at the bottom of the Range card tab.
   Numbers here are computed from the selected rifle and load. Edit CONF to change the confidence ratings,
   and ERR to change the assumed measurement uncertainty. */
const Explain = {
  // How sure Treeline is about each kind of answer (0–100) and why.
  CONF: [
    {k:'Solver math vs. maker tables', v:97, lvl:'Very high', why:'Checked against 5 published factory tables: within 2 fps, 0.3" of drop and 0.2" of wind at 500 yd. See Accuracy check below.'},
    {k:'Sight-in clicks', v:93, lvl:'High', why:'Exact geometry. Limited by your group size (5 shots beat 3). If your scope\'s clicks aren\'t true to spec, the Check scope clicks test corrects them.'},
    {k:'Drops to 300 yd', v:90, lvl:'High', why:'Within about 1" when your velocity and zero are right. Velocity is the biggest unknown.'},
    {k:'300–500 yd', v:74, lvl:'Moderate–high', why:'The math is proven; your inputs are the limit. True your velocity with range sessions at 300+ yd and expect about 1–2".'},
    {k:'Past 500 yd', v:58, lvl:'Moderate', why:'Spin drift, earth\'s rotation and jump are included. Groups out past about 600 yd let range sessions true your BC as well as your speed.'},
    {k:'Wind', v:55, lvl:'Moderate', why:'The math matches the makers\' wind tables. Reading the wind is the hard part: a 2 mph misread moves the bullet noticeably.'},
    {k:'Uphill / downhill', v:88, lvl:'High', why:'Gravity is scaled by the cosine of the angle. Accurate at hunting angles.'},
    {k:'Reticle hash marks', v:85, lvl:'High', why:'Correct if the reticle you picked matches your scope and you\'re on the power where the marks are true.'},
    {k:'Barrel-length adjustment', v:50, lvl:'Moderate', why:'25 fps per inch is a rule of thumb. Real rifles vary from about 10 to 50. A chronograph beats it.'},
    {k:'Moving-deer lead', v:60, lvl:'Moderate', why:'Flight time is accurate; the deer\'s speed is a guess (3 mph walk). Waiting for it to stop is always the better shot.'},
    {k:'Switching loads', v:28, lvl:'Low', why:'Only accounts for speed and BC. Barrel vibration and recoil can shift impact (even sideways). Always confirm on paper.'}
  ],
  // Published factory tables Treeline was checked against (G1 BC, 1.5" sight height, 200 yd zero, standard air).
  BENCH: [
    {n:'Federal Gold Medal .308 168 gr SMK', u:'https://www.federalpremium.com/rifle/gold-medal/gold-medal-sierra-matchking/11-GM308M.html', pub:-51.5, tl:-51.5, v:2, w:0.2},
    {n:'Hornady Superformance .308 150 gr SST', u:'https://www.hornady.com/ammunition/rifle/308-win-150-gr-sst-superformance', pub:-40.7, tl:-40.7, v:1, w:null},
    {n:'Federal Power-Shok .30-06 150 gr SP', u:'https://www.federalpremium.com/rifle/power-shok/11-3006A.html', pub:-51.3, tl:-51.0, v:2, w:0.2},
    {n:'Federal Terminal Ascent 6.5 CM 130 gr', u:'https://www.federalpremium.com/rifle/terminal-ascent/11-P65CRDTA1.html', pub:-43.1, tl:-43.1, v:1, w:0.1},
    {n:'Federal Fusion .300 Win Mag 180 gr', u:'https://www.federalpremium.com/rifle/fusion/11-F300WFS3.html', pub:-39.4, tl:-39.3, v:1, w:0.1}
  ],
  // Typical velocity uncertainty (fps) for each velocity source, and BC uncertainty. These are estimates.
  ERR: {trued:15, chronograph:20, adjusted:60, box:75, bcPct:5, windMph:2},
  STEPS: [
    {t:'Velocity', i:'gauge', b:'Starts from the best number available: your trued speed, then your chronograph, then the box speed adjusted 25 fps per inch for barrel length.'},
    {t:'Air', i:'cloud', b:'Air density from temperature, the barometer at your spot (or standard air for your elevation) and humidity. Damp air is slightly thinner. Plus the speed of sound, because drag climbs sharply as a bullet nears it. "Use today\'s weather" fills these in.'},
    {t:'Drag', i:'wind', b:'Standard G1 or G7 drag curves, the same reference curves every ballistics app uses, scaled by the bullet\'s BC. G7 fits long boat-tail bullets better.'},
    {t:'Flight', i:'arc', b:'The bullet is flown about one foot at a time. Each step applies gravity and air drag, with crosswind treated as constant all the way to the target.'},
    {t:'Small effects', i:'wind', b:'Spin drift (bullet stability from your twist, bullet length and weight), earth\'s rotation for your latitude, and crosswind jump, using Bryan Litz\'s published formulas. Sighting in cancels whatever these do at your zero distance.'},
    {t:'Zero', i:'target', b:'Finds the exact barrel angle that crosses your line of sight at the zero distance, by narrowing it down 40 times. Every drop number comes from that angle.'},
    {t:'Clicks', i:'scope', b:'Inches become MOA (1.047" per 100 yd) or MIL (3.6" per 100 yd), divided by your click value (corrected by your scope test, if you did one) and rounded.'},
    {t:'Truing', i:'target', b:'Range sessions compare real groups to predictions and find the speed that fits them. With groups out past about 600 yd, they can solve for speed and BC together.'}
  ],
  srcKey(src){ return src==='trued'?'trued':src==='chronograph'?'chronograph':/adjusted/.test(src)?'adjusted':'box'; },
  // How much the drop could move at each distance if velocity, BC or wind is a little off.
  spread(r,l){
    const e={...S.env, windMph:0, inclineDeg:0}, L=Lp(r,l), m=effMV(r,l), dv=this.ERR[this.srcKey(m.src)], yds=[200,300,400,500];
    const base=Ballistics.table(r,L,e,yds), fast=Ballistics.table(r,{...L,mv:L.mv+dv},e,yds), lowbc=Ballistics.table(r,{...L,bc:L.bc*(1-this.ERR.bcPct/100)},e,yds);
    const w0=Ballistics.table(r,L,{...e,windMph:this.ERR.windMph,windClock:3},yds);
    return {dv, src:m.src, rows:base.map((b,i)=>{ const v=Math.abs((fast[i]||b).dropIn-b.dropIn), c=Math.abs((lowbc[i]||b).dropIn-b.dropIn);
      return {yd:b.yd, v, c, elev:Math.hypot(v,c), wind:Math.abs((w0[i]||b).driftIn)}; })}; },
  // Side-view flight path (height exaggerated so the arc is visible), with a bullet that flies along it.
  flight(r,l){
    const max=Math.max(300,+S.env.max||400), yds=[]; for (let y=0;y<=max;y+=Math.max(5,max/60)) yds.push(Math.round(y));
    const T=Ballistics.table(r,Lp(r,l),{...S.env,windMph:0,inclineDeg:0},yds.filter(y=>y>0)), pts=[{yd:0,dropIn:-(+r.sightIn||1.5)},...T];
    const lo=Math.min(...pts.map(p=>p.dropIn)), hi=Math.max(...pts.map(p=>p.dropIn),2), W=340, H=150, P={l:10,r:10,t:16,b:22};
    const X=yd=>P.l+yd/max*(W-P.l-P.r), Y=v=>P.t+(hi-v)/(hi-lo)*(H-P.t-P.b), d=pts.map((p,i)=>`${i?'L':'M'}${X(p.yd).toFixed(1)},${Y(p.dropIn).toFixed(1)}`).join('');
    const z=+r.zeroYd, near=T.find((p,i)=>i&&T[i-1].dropIn<0&&p.dropIn>=0), anim=!calm();
    let tick=''; for (let y=100;y<=max;y+=100) tick+=`<text x="${X(y)}" y="${H-6}" font-size="9" text-anchor="middle" fill="#9fb3a6">${y}</text><line x1="${X(y)}" x2="${X(y)}" y1="${P.t}" y2="${H-P.b}" stroke="#2f5a43" stroke-dasharray="2 4"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Side view of your bullet's flight path">
      ${tick}<line x1="${P.l}" x2="${W-P.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#d8b46a" stroke-width="1" stroke-dasharray="5 4"/>
      <text x="${W-P.r}" y="${Y(0)-5}" font-size="9" text-anchor="end" fill="#d8b46a">line of sight</text>
      <path id="uh_path" d="${d}" fill="none" stroke="#7fd1a0" stroke-width="2.4" ${anim?'class="uh-draw"':''}/>
      ${near?`<circle cx="${X(near.yd)}" cy="${Y(0)}" r="3.5" fill="none" stroke="#f4efe3"/><text x="${X(near.yd)}" y="${Y(0)+14}" font-size="9" text-anchor="middle" fill="#f4efe3">crosses ~${Math.round(near.yd)}</text>`:''}
      <circle cx="${X(z)}" cy="${Y(0)}" r="4" fill="#d8b46a"/><text x="${X(z)}" y="${Y(0)-8}" font-size="9" text-anchor="middle" fill="#d8b46a">zero ${z}</text>
      ${anim?`<circle r="3.5" fill="#ff6b1a"><animateMotion dur="2.6s" repeatCount="indefinite" calcMode="linear"><mpath href="#uh_path"/></animateMotion></circle>`:''}</svg>
      <div class="tiny" style="color:#9fb3a6">Height is stretched so the arc is visible. At ${max} yd the bullet is ${r1(Math.abs(T[T.length-1].dropIn))}" ${T[T.length-1].dropIn<0?'below':'above'} your line of sight.</div>`; },
  // Live numbers for the small effects on the current load at 300 and 500 yd.
  smallFx(r,l){ if (S.env.extras===false) return `<div class="uh-sec"><div class="uh-label">SMALL EFFECTS</div><p class="small" style="color:#cfd9d2;margin:0">Turned off in Conditions. Turn on "Include spin drift, earth's rotation and crosswind jump" to see them.</p></div>`;
    const t=tbl(r,l,{...S.env,windMph:10,windClock:9,inclineDeg:0},[300,500]); if (!t.length) return ''; const a=t[0], b=t[t.length-1];
    const f=(v,pos,neg)=>Math.abs(v)<.05?'—':`${r1(Math.abs(v))}" ${v>0?pos:neg}`;
    return `<div class="uh-sec"><div class="uh-label">SMALL EFFECTS ON YOUR LOAD</div>
      <div class="uh-grid"><span class="uh-h"></span><span class="uh-h">300 yd</span><span class="uh-h">500 yd</span>
        <span>Spin drift</span><span>${f(a.spinIn,'right','left')}</span><span>${f(b.spinIn,'right','left')}</span>
        <span>Earth's rotation</span><span>${f(a.corIn,'right','left')}</span><span>${f(b.corIn,'right','left')}</span>
        <span>Crosswind jump</span><span>${f(a.jumpIn,'up','down')}</span><span>${f(b.jumpIn,'up','down')}</span></div>
      <p class="tiny" style="color:#9fb3a6;margin-top:6px">Jump shown for a 10 mph wind from the left. Bullet stability (SG) ${a.sg!=null?r1(a.sg):'—'}${a.sgEst?' is an assumed typical value. Add your barrel twist (Edit rifle) and bullet length (Edit load) to calculate it':', calculated from your twist, bullet length and weight'}.</p></div>`; },
  card(r,l){
    if (!(+l.bc>0 && effMV(r,l).v>0)) return '';
    const m=effMV(r,l), L=Lp(r,l), at=Ballistics.atmos(+S.env.tempF,+S.env.altFt), sp=this.spread(r,l), ang=Ballistics.zeroAngle({mv:L.mv,bc:L.bc,model:L.model,sightIn:+r.sightIn,tempF:+S.env.tempF,altFt:+S.env.altFt},+r.zeroYd);
    const lvlC=v=>v>=80?'#7fd1a0':v>=50?'#d8b46a':'#e08a74';
    return `<details class="card uh" id="underhood" ${UIx.uhOpen?'open':''}><summary><span>${ic('gauge')} <b>Under the hood</b></span><span class="tiny">How Treeline does the math, and how sure it is</span></summary>
      <div class="uh-sec"><div class="uh-label">YOUR BULLET RIGHT NOW</div>${this.flight(r,l)}
        <div class="uh-stats">
          <div><b>${m.v}</b><span>fps · ${esc(m.src)}</span></div>
          <div><b>${L.model} ${L.bc}</b><span>drag model · BC</span></div>
          <div><b>${Math.round(at.dens*100)}%</b><span>air density vs. sea level</span></div>
          <div><b>${Math.round(at.sound)}</b><span>fps speed of sound</span></div>
          <div><b>${r1(ang/DEG*60)}</b><span>MOA barrel tilt for zero</span></div>
          <div><b>${r.zeroYd}</b><span>yd zero · ${r.sightIn}" scope height</span></div></div></div>
      <div class="uh-sec"><div class="uh-label">HOW A NUMBER IS MADE</div><div class="uh-steps">
        ${this.STEPS.map((s,i)=>`<details class="uh-step"><summary><span class="uh-n">${i+1}</span>${ic(s.i,18)} ${s.t}</summary><p class="small">${esc(s.b)}</p></details>`).join('')}</div></div>
      <div class="uh-sec"><div class="uh-label">HOW FAR OFF COULD IT BE? <span class="uh-q">${q('uncert')}</span></div>
        <p class="small" style="margin:0 0 8px;color:#cfd9d2">If your speed is off by ${sp.dv} fps (typical for a ${esc(sp.src.startsWith('adjusted')?'barrel-adjusted box':sp.src)} speed), your BC by ${this.ERR.bcPct}%, or your wind call by ${this.ERR.windMph} mph:</p>
        <div class="uh-grid"><span class="uh-h">Yards</span><span class="uh-h">Up / down</span><span class="uh-h">Left / right</span>
          ${sp.rows.map(x=>`<span><b>${x.yd}</b></span><span><i class="uh-bar" style="width:${Math.min(100,x.elev*12)}%"></i>±${r1(x.elev)}"</span><span><i class="uh-bar w" style="width:${Math.min(100,x.wind*12)}%"></i>±${r1(x.wind)}"</span>`).join('')}</div>
        <p class="tiny" style="color:#9fb3a6;margin-top:6px">${m.src==='trued'?'Your speed is trued, so this is about as tight as it gets.':'Truing your velocity with range sessions shrinks the up/down column the most.'}</p></div>
      <div class="uh-sec"><div class="uh-label">CONFIDENCE</div>
        ${this.CONF.map(c=>`<div class="uh-conf"><div class="row between"><span class="small"><b>${esc(c.k)}</b></span><span class="tiny" style="color:${lvlC(c.v)}">${c.lvl}</span></div>
          <div class="uh-meter"><i style="width:${c.v}%;background:${lvlC(c.v)}"></i></div><div class="tiny" style="color:#9fb3a6">${esc(c.why)}</div></div>`).join('')}</div>
      ${this.smallFx(r,l)}
      <div class="uh-sec"><div class="uh-label">ACCURACY CHECK</div>
        <p class="small" style="margin:0 0 8px;color:#cfd9d2">Treeline vs. the drop at 500 yd printed by each ammo maker (same BC, sight height, zero and standard air):</p>
        ${this.BENCH.map(b=>`<div class="uh-bench"><a href="${b.u}" target="_blank" rel="noopener">${esc(b.n)}</a><span>Maker ${b.pub}"</span><span>Treeline ${b.tl}"</span><b>${Math.abs(b.tl-b.pub)<.05?'match':'±'+r1(Math.abs(b.tl-b.pub))+'"'}</b></div>`).join('')}
        <p class="tiny" style="color:#9fb3a6;margin-top:6px">Speeds agreed within 2 fps and 10 mph wind drift within 0.2" across all five, out to 500 yd. Makers\' tables are calculations too, so this proves the math, not your rifle. Your rifle\'s real speed and zero still have to be confirmed on paper.</p></div>
      <div class="uh-sec"><div class="uh-label">STILL NOT MODELED</div><ul class="small" style="margin:0;padding-left:18px;color:#cfd9d2">
        <li>The up/down part of earth's rotation, which depends on which way you're facing (under 1" inside 500 yd)</li>
        <li>BCs that change as the bullet slows (G7 BCs help with this on boat-tail bullets)</li>
        <li>Wind that changes between you and the target, and scope cant or tracking errors</li></ul>
        <p class="tiny" style="color:#9fb3a6;margin-top:8px">Always confirm your rifle on paper before you hunt.</p></div>
    </details>`; }
};
