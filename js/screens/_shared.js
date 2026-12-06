/* Shared screen state and helpers. Each screen lives in its own file. */
/* ---------- 6. SCREENS ---------- */
const NAVICON = {forecast:'sun', stands:'tree', range:'arc', journal:'book', locker:'rifle'};
const TABBAR = ['forecast','stands','range','journal','locker'];
const UIx = {dayOff:0, hour:null, holes:[], tScale:8, zmode:'tap'};
/* ---------- Sit planner: which stand to hunt at a given time ----------
   Right wind matters most (your scent must blow away from where deer come from).
   Once you've logged 2+ sits at a stand in that wind, how it actually produced counts too. */
const Planner = {
  rank(t){ const w=Weather.at(t); if (w.dir==null||!S.stands.length) return null;
    const D=['N','NE','E','SE','S','SW','W','NW'], lab=compass(w.dir), i=D.indexOf(lab), near=[D[(i+1)%8],D[(i+7)%8]];
    const tg=S.species==='deer'?S.deerTarget:'any', seen=e=>Calib.seenFor(e,tg), all=S.log.length?S.log.reduce((a,e)=>a+seen(e),0)/S.log.length:0;
    const list=S.stands.map(st=>{ const g=st.goodWinds||[], fit=g.includes(lab)?1:g.some(x=>near.includes(x))?.5:g.length?0:null;
      const h=S.log.filter(e=>e.standId===st.id&&e.dir===lab), n=h.length, avg=n?h.reduce((a,e)=>a+seen(e),0)/n:null;
      const last=S.log.filter(e=>e.standId===st.id&&e.t<t-6*HOUR).reduce((a,e)=>Math.max(a,e.t),0), rest=last?(t-last)/DAY:null;
      const restPen=rest==null||rest>=4.5?0:(tg==='buck'?1:.35)*(rest<1.5?1:rest<2.5?.6:.3);
      // Thermals: on light-wind days the slope drift acts like a second wind. Treat it as "wind from" the opposite way.
      const td=g.length?Thermals.dir(st,t):null, ts=td!=null?Thermals.strength(st,w.wind):0, tLab=td!=null?compass((td+180)%360):null;
      const thermBad=ts>=2 && tLab && !g.includes(tLab), thermPen=thermBad?(ts===3?.8:.4):0;
      const score=(fit==null?.3:fit)*2 + (n>=2&&all>0?Math.min(1.5,avg/all)*.8:0) - restPen - thermPen;
      return {st,fit,n,avg,score,rest,thermBad}; }).sort((a,b)=>b.score-a.score);
    return {lab, mph:w.wind, list}; },
  // The one stand to recommend, or null if none has a workable wind.
  pick(t){ const r=this.rank(t); if (!r) return null; const b=r.list.find(x=>x.fit==null||x.fit>=.5); return {...r, best:b||null}; },
  why(x,lab){ return x.fit===1?`${lab} wind is right`:x.fit===.5?`${lab} wind is close`:'no good winds set yet'; },
  hist(x,lab){ return (x.thermBad?' · but thermals may carry scent the wrong way':'')+(x.n>=2?` · ${r1(x.avg)} seen per sit in ${lab} (${x.n} sits)`:'')+(x.rest!=null&&x.rest<4.5?` · sat ${Math.max(1,Math.round(x.rest))} day${Math.round(x.rest)>1?'s':''} ago`:''); }
};
function standPick(t){ const p=Planner.pick(t); if (!p) return '';
  return `<span>${ic('tree',18)} ${p.best?`Sit <b>${esc(p.best.st.name)}</b> (${esc(Planner.why(p.best,p.lab))}${esc(Planner.hist(p.best,p.lab))})`:`No stand fits a ${p.lab} wind, so hunt where you can play it best`}</span>`; }
const VERDICT = s => s>=75?'Great day to hunt':s>=60?'Good day to hunt':s>=45?'Fair day':'Slow day';

const Screens = {};
