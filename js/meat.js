/* ===== Meat care: keep venison safe and good to eat =====
   Rules come from extension and health-department guidance (sources listed in SOURCES below):
   bacteria grow quickly above about 40°F, so cool the carcass fast and keep it at 35–40°F;
   don't let it freeze (meat freezes around 26°F) or cycle above and below 40°F. */
const Meat = {
  SOURCES:[
    ['Mississippi State Dept. of Health: Safe Handling for Venison','https://www.msdh.ms.gov/page/43,1454,377.html'],
    ['Clemson Extension: Safe Handling of Wild Game Meats','https://hgic.clemson.edu/factsheet/safe-handling-of-wild-game-meats/'],
    ['Penn State Extension: Care and Handling of Venison','https://extension.psu.edu/proper-care-and-handling-of-venison-from-field-to-table'],
    ['NDSU Extension: Field to Table pocket guide (deer and elk)','https://www.ndsu.edu/agriculture/extension/publications/field-table-pocket-guide-care-and-handling-deer-and-elk'],
    ['Michigan State Extension: Field dressing and carcass temperature','https://www.canr.msu.edu/news/deer_hunters_pack_gear_to_properly_field_dress_your_deer']],
  FIELD:[
    'Field-dress right away. Remove dirt, hair and bloodshot meat.',
    'Prop the rib cage open so air moves through and the carcass cools faster.',
    'Keep it clean and dry: wipe the cavity with paper towels, and if you rinse it, dry it quickly.',
    'Get it off the ground. Put the heart and liver in food-grade bags if you keep them.',
    'Above about 40°F, pack the cavity with ice sealed in plastic bags.'],
  // Hourly temps from t forward (only what the forecast has).
  temps(t,hours=72){ return Weather.range(t,t+hours*HOUR).filter(x=>x.temp!=null); },
  // Advice for a deer down at time t.
  advice(t){
    const H=this.temps(t); if (!H.length) return null;
    const now=H[0].temp, hi24=Math.max(...H.slice(0,24).map(x=>x.temp)), lo24=Math.min(...H.slice(0,24).map(x=>x.temp));
    let cold=0; for (const x of H){ if (x.temp<=40 && x.temp>=26) cold++; else break; }   // hours from t it stays in the safe hanging range
    const freeze=H.slice(0,48).some(x=>x.temp<26), swings=lo24<=40 && hi24>40;
    let level, title, lines=[];
    if (now>=50){ level='bad'; title=`${Math.round(now)}°F: refrigerate within 3–4 hours`;
      lines.push('Above 50°F, Clemson Extension advises getting the carcass refrigerated within three to four hours of the kill.','Pack the cavity with sealed ice bags on the way out, and head to a cooler or processor today.'); }
    else if (now>40 || hi24>40){ level='warn'; title=now>40?`${Math.round(now)}°F: get it to a cooler today`:`It warms past 40°F by ${fmtH((H.find(x=>x.temp>40)||{}).t)}: cooler today`;
      lines.push('Over 40°F, bacteria grow quickly. Plan on a cooler or processor the same day, not hanging outside.');
      if (swings) lines.push('Temperatures swing above and below 40°F in the next day. Those swings hurt flavor and quality, so a steady cooler is better than hanging.'); }
    else { level='good'; title=cold>=H.length?`Cold enough to hang: stays 26–40°F through the forecast`:`Cold enough to hang for about ${Math.floor(cold/24)?`${Math.floor(cold/24)} day${cold>=48?'s':''} and `:''}${cold%24} hours`;
      lines.push(`The forecast stays at or below 40°F until ${cold>=H.length?'the end of the forecast':`${new Date(H[cold-1].t+HOUR).toLocaleDateString([], {weekday:'short'})} ${fmtH(H[cold-1].t+HOUR)}`}. Hang it wrapped in a sheet in a ventilated shed.`,
        'If you age it, Penn State and Michigan State Extension say 40°F or below for two to three days at most. Skip aging for sausage meat.'); }
    if (freeze) lines.push('It drops below 26°F in the next two days. Don\'t let the carcass freeze: freezing before processing can toughen the meat.');
    return {level, title, lines, now, cold}; },
  card(t,heading){ const a=this.advice(t); if (!a) return '';
    const col={good:'var(--green2)',warn:'#b9824a',bad:'var(--ox)'}[a.level];
    return `<div class="card" id="meatcard"><div class="hd"><h3>${ic('drop')} ${esc(heading||'Meat care if you shoot today')}</h3>${q('meat')}</div>
      <div class="callout small" style="border-left-color:${col}"><b>${esc(a.title)}</b></div>
      <ul class="small" style="padding-left:20px;margin:8px 0">${a.lines.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      ${Faith.line('meat')}
      <details><summary class="small"><b>Field care checklist</b></summary><ol class="small" style="padding-left:20px;margin:8px 0">${this.FIELD.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></details>
      <details><summary class="tiny muted">Where this comes from</summary><ul class="tiny" style="padding-left:18px;margin:6px 0">${this.SOURCES.map(([n,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>
        <p class="tiny muted">Forecast air temperature isn't carcass temperature. A big deer in the sun, or a gut-shot one, needs faster cooling than this suggests.</p></details></div>`; }
};
