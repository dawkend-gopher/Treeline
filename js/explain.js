/* ===== Under the hood =====
   A plain-English, live explanation of the ballistics math, shown at the bottom of the Range card tab.
   Numbers here are computed from the selected rifle and load. Edit CONF to change the confidence ratings,
   and ERR to change the assumed measurement uncertainty. */
const Explain = {
  // How sure Treeline is about each kind of answer (0–100) and why.
  CONF: [
    {k:'Sight-in clicks', v:92, lvl:'High', why:'Exact geometry. Limited by your group size (5 shots beat 3) and whether your scope\'s clicks are true to spec.'},
    {k:'Drops to 300 yd', v:85, lvl:'High', why:'Within about 1–2" when your velocity and zero are right. Velocity is the biggest unknown.'},
    {k:'300–500 yd', v:62, lvl:'Moderate', why:'Can be 2–5" off until trued. Log range sessions at 300+ yd to tighten it to about 1–2".'},
    {k:'Past 500 yd', v:40, lvl:'Lower', why:'Small effects Treeline skips start to add up. Use a dedicated long-range solver out there.'},
    {k:'Wind', v:55, lvl:'Moderate', why:'The math is sound, but your wind reading limits it: a 2 mph misread moves the bullet noticeably.'},
    {k:'Uphill / downhill', v:88, lvl:'High', why:'Gravity is scaled by the cosine of the angle. Accurate at hunting angles.'},
    {k:'Reticle hash marks', v:85, lvl:'High', why:'Correct if the reticle you picked matches your scope and you\'re on the power where the marks are true.'},
    {k:'Barrel-length adjustment', v:50, lvl:'Moderate', why:'25 fps per inch is a rule of thumb. Real rifles vary from about 10 to 50.'},
    {k:'Switching loads', v:28, lvl:'Low', why:'Only accounts for speed and BC. Barrel vibration and recoil can shift impact (even sideways). Always confirm on paper.'}
  ],
  // Typical velocity uncertainty (fps) for each velocity source, and BC uncertainty. These are estimates.
  ERR: {trued:15, chronograph:20, adjusted:60, box:75, bcPct:5, windMph:2},
  STEPS: [
    {t:'Velocity', i:'gauge', b:'Starts from the best number available: your trued speed, then your chronograph, then the box speed adjusted 25 fps per inch for barrel length.'},
    {t:'Air', i:'cloud', b:'Air density from temperature and elevation (standard atmosphere), plus the speed of sound, because drag climbs sharply as a bullet nears it.'},
    {t:'Drag', i:'wind', b:'Standard G1 or G7 drag curves, the same reference curves every ballistics app uses, scaled by the bullet\'s BC. G7 fits long boat-tail bullets better.'},
    {t:'Flight', i:'arc', b:'The bullet is flown about one foot at a time. Each step applies gravity and air drag, with crosswind treated as constant all the way to the target.'},
    {t:'Zero', i:'target', b:'Finds the exact barrel angle that crosses your line of sight at the zero distance, by narrowing it down 40 times. Every drop number comes from that angle.'},
    {t:'Clicks', i:'scope', b:'Inches become MOA (1.047" per 100 yd) or MIL (3.6" per 100 yd), divided by your click value and rounded.'}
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
      <div class="uh-sec"><div class="uh-label">NOT MODELED YET</div><ul class="small" style="margin:0;padding-left:18px;color:#cfd9d2">
        <li>Spin drift: about 1–2" to the right at 400–500 yd</li><li>Aerodynamic jump and the earth's rotation: usually under 1" at hunting distances</li>
        <li>Today's real barometer and humidity (uses standard air for your elevation)</li><li>Velocity changes with ammo temperature</li></ul>
        <p class="tiny" style="color:#9fb3a6;margin-top:8px">All of these are small inside 400 yd. Always confirm your rifle on paper before you hunt.</p></div>
    </details>`; }
};
