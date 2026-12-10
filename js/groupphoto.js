/* ===== Measure a group from a photo of your target =====
   1) Photo of the target, taken square-on. 2) Set the scale: tap two marks a known distance apart
   (two grid lines, or the edges of the bull). 3) Tap your aim point. 4) Tap each bullet hole.
   Treeline measures group size and how far the group center is from your aim, in inches and MOA,
   and can send it to the Sight-in helper or log it as a range group. */
const GroupPhoto = {
  open(opts={}){
    const st={step:'photo', url:null, w:0, h:0, scale:[], known:1, aim:null, holes:[], zoom:1, yd:opts.yd||Screens.zero.st.yd||100};
    const box=openSheet(`<div class="hd"><h2>Measure from a photo</h2><button class="ghost" data-x>Close</button></div><div id="gp_body"></div>`);
    const body=box.querySelector('#gp_body');
    const pxPerIn=()=>{ if (st.scale.length<2||!(st.known>0)) return null; const [a,b]=st.scale; return Math.hypot(a.x-b.x,a.y-b.y)/st.known; };
    const res=()=>{ const k=pxPerIn(); if (!k||!st.aim||!st.holes.length) return null;
      const pts=st.holes.map(p=>({x:(p.x-st.aim.x)/k, y:-(p.y-st.aim.y)/k}));   // inches; +x right, +y up
      const cx=pts.reduce((a,p)=>a+p.x,0)/pts.length, cy=pts.reduce((a,p)=>a+p.y,0)/pts.length;
      let es=0; for (let i=0;i<pts.length;i++) for (let j=i+1;j<pts.length;j++) es=Math.max(es,Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y));
      const mr=pts.reduce((a,p)=>a+Math.hypot(p.x-cx,p.y-cy),0)/pts.length, moa=Ballistics.inPerUnit('MOA',+st.yd||100);
      return {n:pts.length, cx, cy, es, mr, moa}; };
    const prompt={scale:`<b>Step 1 of 3: set the size.</b> Tap two marks a known distance apart, like two grid lines or opposite edges of the bullseye.`,
      aim:`<b>Step 2 of 3:</b> tap the spot you aimed at.`, holes:`<b>Step 3 of 3:</b> tap the center of each bullet hole.`};
    const draw=()=>{
      if (st.step==='photo'){ body.innerHTML=`<p class="small">Take the photo straight on, with the whole target in the frame. A slanted photo makes the measurement off.</p>
          <label class="brass wide camadd" style="justify-content:center;min-height:56px;cursor:pointer">${ic('camera',20)} Take or choose a photo<input type="file" accept="image/*" capture="environment" data-gpf hidden></label>
          <label for="gp_yd" style="margin-top:12px">Distance to the target (yd)</label><input id="gp_yd" type="number" inputmode="numeric" value="${st.yd}">`;
        body.querySelector('#gp_yd').onchange=e=>st.yd=+e.target.value||100;
        body.querySelector('[data-gpf]').onchange=e=>{ const f=e.target.files[0]; if (!f) return; st.url=URL.createObjectURL(f); const im=new Image(); im.onload=()=>{ st.w=im.naturalWidth; st.h=im.naturalHeight; st.step='scale'; draw(); }; im.src=st.url; };
        return; }
      const r=res(), k=pxPerIn(), dot=(p,c,rr)=>`<circle cx="${p.x}" cy="${p.y}" r="${rr*st.w/400}" fill="${c}" stroke="#fff" stroke-width="${st.w/400}"/>`;
      let ov=''; st.scale.forEach(p=>ov+=dot(p,'#2a7fff',5)); if (st.scale.length===2) ov+=`<line x1="${st.scale[0].x}" y1="${st.scale[0].y}" x2="${st.scale[1].x}" y2="${st.scale[1].y}" stroke="#2a7fff" stroke-width="${st.w/300}"/>`;
      if (st.aim) ov+=`<g stroke="#e0662b" stroke-width="${st.w/250}"><line x1="${st.aim.x-st.w/30}" x2="${st.aim.x+st.w/30}" y1="${st.aim.y}" y2="${st.aim.y}"/><line y1="${st.aim.y-st.w/30}" y2="${st.aim.y+st.w/30}" x1="${st.aim.x}" x2="${st.aim.x}"/></g>`;
      st.holes.forEach((p,i)=>ov+=dot(p,'#d8b46a',4)+`<text x="${p.x+st.w/80}" y="${p.y-st.w/80}" font-size="${st.w/28}" fill="#fff" stroke="#000" stroke-width="${st.w/600}">${i+1}</text>`);
      if (r&&k){ ov+=`<circle cx="${st.aim.x+r.cx*k}" cy="${st.aim.y-r.cy*k}" r="${st.w/90}" fill="none" stroke="#3bd16f" stroke-width="${st.w/300}"/>`; }
      body.innerHTML=`<div class="callout small" style="margin-bottom:8px">${prompt[st.step]||''}</div>
        <div class="gpwrap" style="overflow:auto;max-height:55vh;border-radius:10px;background:#000"><div style="position:relative;width:${st.zoom*100}%">
          <img src="${st.url}" alt="Your target" style="width:100%;display:block">
          <svg viewBox="0 0 ${st.w} ${st.h}" style="position:absolute;inset:0;width:100%;height:100%" data-gpsvg>${ov}</svg></div></div>
        <div class="row" style="margin-top:8px;flex-wrap:wrap"><div class="seg">${[1,2,3].map(z=>`<button class="${st.zoom===z?'on':''}" data-gpz="${z}">${z}x</button>`).join('')}</div>
          <button class="ghost" data-gpundo>Undo</button>${st.step!=='scale'?'<button class="ghost" data-gpback>Back</button>':''}</div>
        ${st.step==='scale'&&st.scale.length===2?`<label for="gp_k">How far apart are those two marks? (inches)</label><input id="gp_k" type="number" inputmode="decimal" step=".25" value="${st.known}"><button class="pri wide" data-gpnext style="margin-top:10px">Next</button>`:''}
        ${st.step==='holes'?`<div class="card" style="margin-top:10px">${r?`<dl class="kv"><dt>Shots</dt><dd>${r.n}</dd>
            <dt>Group size</dt><dd>${r1(r.es)}" (${r1(r.es/r.moa)} MOA)</dd>
            <dt>Group center</dt><dd>${r1(Math.abs(r.cy))}" ${r.cy<0?'low':'high'}, ${r1(Math.abs(r.cx))}" ${r.cx<0?'left':'right'}</dd>
            <dt>Mean radius</dt><dd>${r1(r.mr)}" (${r1(r.mr/r.moa)} MOA)</dd></dl>
            <p class="tiny muted">Size is center to center of the two farthest holes. At ${esc(st.yd)} yd, 1 MOA is ${r1(r.moa)}".</p>
            <div class="row" style="margin-top:8px"><button class="brass" data-gpzero>Use for sight-in</button><button data-gplog>Log as a range group</button></div>`:'<p class="small muted">Tap each bullet hole.</p>'}</div>`:''}`;
      const svg=body.querySelector('[data-gpsvg]');
      svg.onclick=e=>{ const b=svg.getBoundingClientRect(), p={x:(e.clientX-b.left)/b.width*st.w, y:(e.clientY-b.top)/b.height*st.h};
        if (st.step==='scale'){ if (st.scale.length>=2) st.scale=[]; st.scale.push(p); }
        else if (st.step==='aim'){ st.aim=p; st.step='holes'; }
        else if (st.step==='holes') st.holes.push(p);
        const sc=body.querySelector('.gpwrap'), keep=[sc.scrollLeft,sc.scrollTop]; draw(); const s2=body.querySelector('.gpwrap'); s2.scrollLeft=keep[0]; s2.scrollTop=keep[1]; };
      body.querySelectorAll('[data-gpz]').forEach(b=>b.onclick=()=>{ st.zoom=+b.dataset.gpz; draw(); });
      body.querySelector('[data-gpundo]').onclick=()=>{ if (st.step==='holes'&&st.holes.length) st.holes.pop(); else if (st.step==='holes'){ st.aim=null; st.step='aim'; } else if (st.step==='scale') st.scale.pop(); else if (st.step==='aim'){ st.step='scale'; } draw(); };
      const bk=body.querySelector('[data-gpback]'); if (bk) bk.onclick=()=>{ st.step=st.step==='holes'?'aim':'scale'; if (st.step==='aim'){ st.aim=null; st.holes=[]; } draw(); };
      const nx=body.querySelector('[data-gpnext]'); if (nx) nx.onclick=()=>{ st.known=+body.querySelector('#gp_k').value; if (!(st.known>0)){ toast('Enter the distance between the two marks'); return; } st.step='aim'; draw(); };
      const gz=body.querySelector('[data-gpzero]'); if (gz) gz.onclick=()=>{ const r=res(); Object.assign(Screens.zero.st,{yd:+st.yd, vIn:r1(Math.abs(r.cy)), vDir:r.cy<0?'low':'high', hIn:r1(Math.abs(r.cx)), hDir:r.cx<0?'left':'right'}); UIx.zmode='type'; box.remove(); location.hash='zero'; go(); toast('Filled in from your photo'); };
      const gl=body.querySelector('[data-gplog]'); if (gl) gl.onclick=()=>{ const r=res(); box.remove(); UIx.gYd=+st.yd; RangeLog.add();
        setTimeout(()=>{ const s=$('.sheet:last-of-type')||document; const i=s.querySelector('#g_in'), hl=s.querySelector('#g_hl'), n=s.querySelector('#g_n'); if (i) i.value=r1(Math.abs(r.cy)); if (hl) hl.value=r.cy<0?'-1':'1'; if (n) n.value=`${r.n} shots, ${r1(r.es)}" group (measured from photo)`; },50); }; };
    draw(); }
};
