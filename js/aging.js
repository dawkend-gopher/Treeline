/* ===== Estimating a deer's age =====
   Jawbone key from Maryland DNR ("Aging deer from the lower jaw", 2023) with caveats from University of
   Missouri Extension G9484. Live-buck body guide from University of Missouri Extension G9485.
   Past 2.5 years, any field age is an estimate; only a lab (cementum annuli) is reliable. */
const Aging = {
  SRC:[['Maryland DNR: Aging deer from the lower jaw','https://dnr.maryland.gov/wildlife/Documents/Aging_Deer_Jawbones.pdf'],
    ['University of Missouri Extension G9484: Aging a deer by examining its jawbone','https://extension.missouri.edu/g9484'],
    ['University of Missouri Extension G9485: Techniques for aging live deer','https://extension.missouri.edu/publications/g9485']],
  BODY:[['1.5','Thin body, long legs, thin neck, tight belly.'],['2.5','A little thicker than a yearling, legs still look long, neck thinner than older bucks.'],
    ['3.5','Muscular "racehorse" look, neck moderately swollen in the rut, chest a bit deeper than the rump, belly still tight.'],
    ['4.5','Thick and muscular, legs look in proportion, neck very swollen in the rut, belly sags slightly but the back stays straight.'],
    ['5.5+','Thick body, neck blends into the shoulders in the rut, belly and back sag.']],
  // Opens the jawbone key; onPick(ageLabel) saves the result.
  open(onPick){ let step=1;
    const box=openSheet(`<div class="hd"><h2>How old is it?</h2><button class="ghost" data-x>Close</button></div><div id="ag_b"></div>`);
    const b=box.querySelector('#ag_b'), pick=a=>{ box.remove(); onPick&&onPick(a); };
    const draw=()=>{
      const Q={1:['Count the teeth on one side of the lower jaw (the cheek teeth, behind the gap).',[['4 or 5 teeth','fawn'],['6 teeth',2]]],
        2:['Look at the 3rd tooth from the front. How many points (cusps) does it have?',[['3 cusps','1.5 (17 mo)'],['2 cusps',3]]],
        3:['Look at the 3rd tooth and the last (6th) tooth. Is there wear with a brown stripe (dentine) showing?',[['No wear or brown stripe yet; the last tooth may not be fully up','1.5 (18 mo)'],['Both are worn with a brown stripe','2.5+']]]};
      const [q,opts]=Q[step];
      b.innerHTML=`<p class="small muted">Jawbone check, step ${step} of 3. Pull the cheek back or remove the lower jaw to see the teeth.</p><p style="font-weight:600">${q}</p>
        ${opts.map(([l,v])=>`<button class="ghost" style="width:100%;margin:6px 0;text-align:left;justify-content:flex-start" data-ag="${v}">${esc(l)}</button>`).join('')}
        ${step>1?'<button class="ghost tiny" data-agb style="margin-top:6px">Back</button>':''}
        <details style="margin-top:12px"><summary class="small"><b>Live buck? Estimate by body shape</b></summary>
          ${this.BODY.map(([a,t])=>`<button class="ghost" style="width:100%;margin:6px 0;text-align:left;justify-content:flex-start;flex-direction:column;align-items:flex-start" data-ag="${a} (body)"><b>${a} years</b><span class="small muted">${esc(t)}</span></button>`).join('')}
          <p class="tiny muted">Body shape changes with the season: bucks look best before the rut and can lose up to a quarter of their weight after it, so older bucks can look younger. It's a rough sort into younger and mature.</p></details>
        <p class="tiny muted" style="margin-top:10px">Past 2.5 years, any field age is an estimate. Teeth wear differently with diet and soil, and an early-born yearling can pass for an adult late in the season. Only a lab test (cementum annuli) is reliable for older deer.</p>
        <details><summary class="tiny muted">Sources</summary><ul class="tiny" style="padding-left:18px">${this.SRC.map(([n,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul></details>`;
      b.querySelectorAll('[data-ag]').forEach(x=>x.onclick=()=>{ const v=x.dataset.ag; if (/^\d$/.test(v)){ step=+v; draw(); } else pick(v==='fawn'?'fawn (6 mo or younger)':v); });
      const bk=b.querySelector('[data-agb]'); if (bk) bk.onclick=()=>{ step--; draw(); }; };
    draw(); }
};
