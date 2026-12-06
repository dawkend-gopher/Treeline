/* ===== Thermals: the slow drift of air along slopes =====
   On calm-to-light-wind days, air cools and slides DOWNHILL from evening through early morning,
   then warms and creeps UPHILL from mid-morning to late afternoon. That can carry your scent the
   opposite way from the forecast wind, especially near hills, ridges and creek bottoms.
   Slope at each stand comes from USGS elevation points (public domain), fetched once and saved. */
const Thermals = {
  STEP:120,   // meters out from the stand to sample the slope
  // Fetch the slope around a stand: 5 elevation points (center + N, E, S, W).
  async terrain(st){
    if (!st||!st.lat||!st.lon) return null;
    if (st.terrain && st.terrain.lat===st.lat && st.terrain.lon===st.lon) return st.terrain;
    if (!navigator.onLine) return null;
    const pts=[[st.lat,st.lon],...[0,90,180,270].map(b=>Geo.dest(st.lat,st.lon,b,this.STEP))];
    try{
      const el=await Promise.all(pts.map(async ([la,lo])=>{ const ctl=new AbortController(), tm=setTimeout(()=>ctl.abort(),10000);
        const j=await (await fetch(`https://epqs.nationalmap.gov/v1/json?x=${lo}&y=${la}&units=Feet&wkid=4326&includeDate=false`,{signal:ctl.signal})).json(); clearTimeout(tm);
        const v=parseFloat(j.value); return isFinite(v)&&v>-1000?v:null; }));
      if (el.some(v=>v==null)) return null;
      const ft=this.STEP*3.28084, gN=(el[1]-el[3])/(2*ft), gE=(el[2]-el[4])/(2*ft);   // rise per foot toward north and east
      const grade=Math.hypot(gN,gE)*100, up=(Math.atan2(gE,gN)/DEG+360)%360;
      st.terrain={lat:st.lat, lon:st.lon, elev:Math.round(el[0]), grade:Math.round(grade*10)/10, upDir:Math.round(up), at:Date.now()};
      Store.save(); return st.terrain;
    }catch(e){ return null; }
  },
  // Fill in slope for any stands that don't have it yet (quietly, when online).
  async fillAll(){ let n=0; for (const st of S.stands){ if (!st.terrain||st.terrain.lat!==st.lat||st.terrain.lon!==st.lon){ if (await this.terrain(st)) n++; } } return n; },
  // Which way thermals run at time t: 'down', 'up', or 'switch' (changing over), from sunrise and sunset.
  phase(t){ const day=Astro.day(midnight(Math.floor((t-midnight(0))/DAY)),S.location.lat,S.location.lon,S.legalMin,CONFIG.solunar);
    if (day.sunrise==null||day.sunset==null) return null;
    if (t<day.sunrise+1.5*HOUR || t>day.sunset+.5*HOUR) return 'down';
    if (t<day.sunrise+3*HOUR || t>day.sunset-1.5*HOUR) return 'switch';
    return 'up'; },
  // How strongly thermals matter here: slope grade and the forecast wind speed.
  strength(st,wind){ const g=st&&st.terrain?st.terrain.grade:null; if (g==null) return null;
    if (g<1.5) return 0;                                  // practically flat
    const w=wind==null?6:wind; return w>=12?0:w>=8?1:w>=4?2:3; },  // 0 none … 3 strong
  // The direction thermals push scent (compass degrees), or null.
  dir(st,t){ const p=this.phase(t); if (!st||!st.terrain||!p||p==='switch') return null; return p==='down'?(st.terrain.upDir+180)%360:st.terrain.upDir; },
  // A plain-English line for a stand (or the active stand) at time t.
  note(t,st){ st=st||S.stands.find(x=>x.id===S.activeStandId); if (!st||!st.terrain) return '';
    const w=Weather.at(t), s=this.strength(st,w&&w.wind), p=this.phase(t);
    if (s===0) return st.terrain.grade<1.5?'Thermals: ground here is nearly flat, so they barely matter.':'Thermals: the wind is strong enough to override them.';
    if (s==null||!p) return '';
    const downTo=compass((st.terrain.upDir+180)%360), upTo=compass(st.terrain.upDir), how=['','slightly','noticeably','strongly'][s];
    if (p==='switch') return `Thermals are switching over now: scent may swirl. Ground slopes downhill to the ${downTo} (${st.terrain.grade}% grade).`;
    return p==='down'?`Thermals: cool air is sliding downhill, ${how} pulling scent toward the ${downTo}.`:`Thermals: warm air is rising, ${how} pulling scent uphill toward the ${upTo}.`; }
};
