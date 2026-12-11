/* ===== Bible, verse of the day, and the Christian reasons behind the app's ethics =====
   Texts: King James Version (public domain; JSON by Arul John, MIT) and World English Bible
   (public domain; JSON by TehShrike). Verses are shown exactly as published, never retyped.
   The full Bibles (about 4 MB each) download once and are kept on the phone for use with no service. */
const Bible = {
  TR:{kjv:{n:'King James Version', a:'KJV', d:'The classic 1611 wording, as printed in 1769.'},
      web:{n:'World English Bible', a:'WEB', d:'A modern, plain-English translation.'}},
  OT:39, data:{}, wait:{}, v:null,
  st(){ const b=S.bible=Object.assign({tr:'kjv',fav:[],b:0,c:1,size:19},S.bible||{}); if (!this.TR[b.tr]) b.tr='kjv'; if (!Array.isArray(b.fav)) b.fav=[]; return b; },
  load(tr){ tr=tr||this.st().tr; if (this.data[tr]) return Promise.resolve(this.data[tr]);
    return this.wait[tr]||(this.wait[tr]=fetch(`bible/${tr}.json`).then(r=>{ if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d=>(this.data[tr]=d)).catch(e=>{ delete this.wait[tr]; throw e; })); },
  verses(){ return this.v?Promise.resolve(this.v):fetch('bible/votd.json').then(r=>r.json()).then(d=>(this.v=d)); },
  name(bi){ return (this.data.kjv||this.data.web||{b:[]}).b[bi]?.[0] || BOOKS[bi]; },
  ref(bi,c,v,v2){ const n=BOOKS[bi]==='Psalms'?'Psalm':BOOKS[bi]; return `${n} ${c}${v?`:${v}${v2&&v2!==v?`–${v2}`:''}`:''}`; },
  showRef(r){ return r.replace(/^Psalms /,'Psalm ').replace(/-(\d+)$/,'–$1'); },
  // Opens a stored reference ("Proverbs 12:10") in the reader.
  goRef(r){ const m=r.match(/^(.+) (\d+):(\d+)/); if (!m) return; const bi=BOOKS.indexOf(m[1]); if (bi<0) return;
    const b=this.st(); b.b=bi; b.c=+m[2]; Store.save(); UIx.bib={mode:'read',hl:+m[3]}; document.querySelector('.sheet')?.remove(); location.hash='bible'; if (location.hash==='#bible') go(); },
  // A verse popup for a stored reference, in the reader's translation.
  async showVerse(r){ let t=''; try{ const d=await this.verses(), x=d.refs[r]; t=x?x[this.st().tr==='web'?1:0]:''; }catch(e){}
    const box=openSheet(`<div class="hd"><h2>${esc(this.showRef(r))}</h2><button class="ghost" data-x>Close</button></div>
      <p class="scripture">${esc(t||'Open the Bible to read this verse.')}</p><p class="tiny muted">${this.TR[this.st().tr].n}</p>
      <button class="ghost wide" data-vgo>${ic('book',18)} Read the whole chapter</button>`);
    box.querySelector('[data-vgo]').onclick=()=>this.goRef(r); }
};
const BOOKS=["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];

/* The app's ethical guidance, with the Christian reasoning behind it. Written for Treeline; the references are Scripture. */
const Faith = {
  ETH:{
    shot:{t:'Animals are God\'s creatures, placed in our care, and a righteous person cares about an animal\'s life. Take only shots you can make cleanly.', r:['Genesis 1:28','Proverbs 12:10']},
    law:{t:'Scripture calls us to respect lawful authority and to be faithful in small things, even when no one is watching. Keep to your state\'s shooting hours, seasons and limits.', r:['Romans 13:1','Luke 16:10']},
    track:{t:'Caring about an animal\'s life means doing all you can to find one you\'ve hit. Treat a neighbor\'s land the way you want yours treated, and ask before you cross a property line.', r:['Proverbs 12:10','Matthew 7:12','Proverbs 22:28']},
    meat:{t:'Game is God\'s provision. Caring for it well and wasting none of it honors the gift.', r:['Genesis 9:3','Proverbs 12:27']}},
  line(k){ const e=this.ETH[k]; if (!e) return '';
    return `<div class="faith small"><b>${ic('book',14)} Why it matters:</b> ${esc(e.t)} <span class="nowrap">${e.r.map(r=>`<button type="button" class="vref" data-vref="${esc(r)}">${esc(Bible.showRef(r))}</button>`).join(' ')}</span></div>`; }
};
document.addEventListener('click',e=>{ const b=e.target.closest('[data-vref]'); if (b){ e.preventDefault(); e.stopPropagation(); Bible.showVerse(b.dataset.vref); } },true);

/* Verse of the day: shown once a day the first time the app opens, never during a sit or over another window. */
const Votd = {
  key(){ const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; },
  pick(d){ const n=Math.floor((new Date().setHours(12,0,0,0))/DAY); return d.votd[n%d.votd.length]; },
  maybe(){ if (navigator.webdriver && !window.__votdTest) return;   // automated tests opt in
    if (!S.onboarded || S.votdDay===this.key() || S.sit || location.hash==='#stand' || document.querySelector('.sheet,.coach') || Store.locked || this.busy) return;
    this.busy=true; Bible.verses().then(d=>{ this.busy=false; if (document.querySelector('.sheet,.coach') || S.votdDay===this.key()) return; S.votdDay=this.key(); Store.saveLocal(S); this.show(d); }).catch(()=>{ this.busy=false; }); },
  open(){ Bible.verses().then(d=>this.show(d)).catch(()=>toast('Could not open the verse of the day')); },
  show(d){ const [r,k,w]=this.pick(d), tr=Bible.st().tr, t=tr==='web'?w:k;
    const box=openSheet(`<div class="votd"><div class="tiny muted" style="text-transform:uppercase;letter-spacing:.08em">Verse of the day · ${new Date().toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'})}</div>
      <p class="scripture" style="font-size:21px;margin:14px 0 8px">${esc(t)}</p><div style="font-weight:700">${esc(Bible.showRef(r))} <span class="muted small">(${Bible.TR[tr].a})</span></div>
      <div class="row" style="gap:8px;margin-top:16px"><button class="ghost" data-vgo style="flex:1">${ic('book',18)} Read the chapter</button><button class="ghost" data-vshare style="flex:1">${ic('chat',18)} Share</button></div>
      <button class="pri wide" data-x style="margin-top:10px">Amen</button></div>`);
    box.querySelector('[data-vgo]').onclick=()=>Bible.goRef(r);
    box.querySelector('[data-vshare]').onclick=async()=>{ const s=`“${t}” ${Bible.showRef(r)} (${Bible.TR[tr].a})`;
      try{ if (navigator.share){ await navigator.share({text:s}); return; } }catch(e){ if (e&&e.name==='AbortError') return; }
      try{ await navigator.clipboard.writeText(s); toast('Copied'); }catch(e){ toast('Could not share'); } }; }
};

/* ===== The Bible reader ===== */
Screens.bible = { label:'Bible',
  ui(){ return UIx.bib||(UIx.bib={mode:'read'}); },
  render(){ const b=Bible.st(), u=this.ui(), d=Bible.data[b.tr];
    const head=`<div class="row between"><h1>Bible</h1><span class="small muted">${Bible.TR[b.tr].a}</span></div>
      <div class="seg seg3" style="margin:6px 0 12px">${[['read','Read'],['search','Search'],['favs','Saved']].map(([k,l])=>`<button class="${u.mode===k||(k==='read'&&u.mode==='books')?'on':''}" data-bm="${k}">${l}</button>`).join('')}</div>`;
    if (!d){ if (!u.err) Bible.load(b.tr).then(()=>{ if (location.hash==='#bible') go(); }).catch(()=>{ u.err=1; if (location.hash==='#bible') go(); });
      return `<div class="wrap">${head}<div class="card">${u.err?`<p><b>The Bible isn't on this phone yet.</b></p><p class="small">Connect to the internet once and open this screen. Treeline saves the whole Bible to your phone (about 4 MB), and after that it works with no service.</p><button class="pri wide" data-bretry>Try again</button>`
        :`<p><b>Getting the Bible ready…</b></p><p class="small muted">Saving it to your phone so it works with no service. This happens once.</p>`}</div></div>`; }
    if (u.mode==='books') return `<div class="wrap">${head}${this.books(d)}</div>`;
    if (u.mode==='search') return `<div class="wrap">${head}${this.search(d)}</div>`;
    if (u.mode==='favs') return `<div class="wrap">${head}${this.favs(d)}</div>`;
    return `<div class="wrap">${head}${this.read(d)}</div>`; },
  read(d){ const b=Bible.st(), u=this.ui(), bk=d.b[b.b]||d.b[0], n=bk[1].length; b.c=Math.min(Math.max(1,b.c),n);
    const vs=bk[1][b.c-1], fav=new Set(b.fav.filter(f=>f.startsWith(`${b.b}:${b.c}:`)).map(f=>+f.split(':')[2]));
    const nav=`<div class="row" style="gap:8px;margin:12px 0"><button class="ghost" data-bprev style="flex:1" ${b.b===0&&b.c===1?'disabled':''}>‹ Back</button><button class="ghost" data-bnext style="flex:1" ${b.b===65&&b.c===n?'disabled':''}>Next ›</button></div>`;
    return `<button class="ghost wide" data-bm="books" style="justify-content:space-between"><span class="os" style="font-size:22px">${esc(Bible.ref(b.b,b.c))}</span><span class="small">Change ▾</span></button>
      <div class="row" style="gap:8px;margin-top:8px;justify-content:flex-end"><span class="tiny muted">Text size</span><button class="ghost tiny" data-bsz="-1" aria-label="Smaller text">A−</button><button class="ghost tiny" data-bsz="1" aria-label="Larger text">A+</button></div>
      <div class="card scripture" style="font-size:${b.size}px">${vs.map((t,i)=>t?`<span class="vs ${u.hl===i+1?'hl':''} ${fav.has(i+1)?'fav':''}" data-bv="${i+1}" id="v${i+1}"><sup>${i+1}</sup>${esc(t)} </span>`:`<span class="vs tiny muted"><sup>${i+1}</sup>(Not in this translation's main text.) </span>`).join('')}</div>
      <p class="tiny muted">Tap a verse to save or share it.</p>${nav}
      <p class="tiny muted">${esc(Bible.TR[b.tr].n)} · public domain${b.tr==='kjv'?' · KJV data by Arul John':''}</p>`; },
  books(d){ const b=Bible.st(), u=this.ui();
    if (u.pick!=null){ const n=d.b[u.pick][1].length;
      return `<button class="ghost" data-bpick="-1">‹ All books</button><h2 style="margin:10px 0">${esc(BOOKS[u.pick])}</h2>
        <div class="chgrid">${[...Array(n)].map((_,i)=>`<button class="ghost ${u.pick===b.b&&i+1===b.c?'on':''}" data-bch="${i+1}">${i+1}</button>`).join('')}</div>`; }
    const g=(a,z,t)=>`<h3 style="margin:14px 0 6px">${t}</h3><div class="bkgrid">${BOOKS.slice(a,z).map((n,i)=>`<button class="ghost ${a+i===b.b?'on':''}" data-bpick="${a+i}">${esc(n)}</button>`).join('')}</div>`;
    return g(0,Bible.OT,'Old Testament')+g(Bible.OT,66,'New Testament'); },
  search(d){ const u=this.ui(), q=(u.q||'').trim();
    let res='';
    if (q.length>=3){ const ql=q.toLowerCase(), hits=[]; let total=0;
      d.b.forEach(([,ch],bi)=>ch.forEach((vs,ci)=>vs.forEach((t,vi)=>{ if (t.toLowerCase().includes(ql)){ total++; if (hits.length<150) hits.push([bi,ci+1,vi+1,t]); } })));
      const mark=t=>{ const i=t.toLowerCase().indexOf(ql); return i<0?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+q.length))+'</mark>'+esc(t.slice(i+q.length)); };
      res=`<p class="small muted">${total?`${total} verse${total>1?'s':''}${total>hits.length?`, showing the first ${hits.length}`:''}`:'No verses found. Try a shorter word.'}</p>
        ${hits.map(([bi,c,v,t])=>`<button class="weekrow" style="grid-template-columns:1fr;text-align:left" data-bgo="${bi}:${c}:${v}"><span><b>${esc(Bible.ref(bi,c,v))}</b><br><span class="small">${mark(t)}</span></span></button>`).join('')}`; }
    else if (q) res='<p class="small muted">Type at least 3 letters.</p>';
    return `<form data-bsearch class="row" style="gap:8px"><input id="b_q" type="search" value="${esc(q)}" placeholder="Search words, like shepherd" style="flex:1" aria-label="Search the Bible"><button class="pri" style="flex:none">Search</button></form>${res}`; },
  favs(d){ const b=Bible.st(); if (!b.fav.length) return '<p class="small muted">No saved verses yet. While reading, tap a verse and choose Save.</p>';
    return b.fav.map(f=>{ const [bi,c,v]=f.split(':').map(Number), t=d.b[bi]?.[1][c-1]?.[v-1]||'';
      return `<button class="weekrow" style="grid-template-columns:1fr;text-align:left" data-bgo="${f}"><span><b>${esc(Bible.ref(bi,c,v))}</b><br><span class="small">${esc(t)}</span></span></button>`; }).join(''); },
  verseSheet(v){ const b=Bible.st(), d=Bible.data[b.tr], t=d.b[b.b][1][b.c-1][v-1], k=`${b.b}:${b.c}:${v}`, on=b.fav.includes(k), r=Bible.ref(b.b,b.c,v);
    const box=openSheet(`<div class="hd"><h2>${esc(r)}</h2><button class="ghost" data-x>Close</button></div><p class="scripture">${esc(t)}</p>
      <div class="row" style="gap:8px"><button class="${on?'ghost':'brass'}" data-vsave style="flex:1">${on?'Remove from saved':'Save'}</button><button class="ghost" data-vshare style="flex:1">${ic('chat',18)} Share</button></div>`);
    box.querySelector('[data-vsave]').onclick=()=>{ b.fav=on?b.fav.filter(x=>x!==k):[k,...b.fav]; Store.save(); box.remove(); toast(on?'Removed':'Saved'); go(); };
    box.querySelector('[data-vshare]').onclick=async()=>{ const s=`“${t}” ${r} (${Bible.TR[b.tr].a})`;
      try{ if (navigator.share){ await navigator.share({text:s}); return; } }catch(e){ if (e&&e.name==='AbortError') return; }
      try{ await navigator.clipboard.writeText(s); toast('Copied'); }catch(e){ toast('Could not share'); } }; },
  bind(){ const b=Bible.st(), u=this.ui(), d=Bible.data[b.tr];
    $$('[data-bm]').forEach(x=>x.onclick=()=>{ u.mode=x.dataset.bm; u.pick=u.mode==='books'?b.b:null; u.hl=null; go(); });
    const rt=$('[data-bretry]'); if (rt) rt.onclick=()=>{ u.err=0; go(); };
    if (!d) return;
    const step=dir=>{ let bi=b.b, c=b.c+dir; if (c<1){ bi--; c=d.b[bi][1].length; } else if (c>d.b[bi][1].length){ bi++; c=1; } if (bi<0||bi>65) return; b.b=bi; b.c=c; u.hl=null; Store.save(); go(); window.scrollTo(0,0); };
    const p=$('[data-bprev]'); if (p) p.onclick=()=>step(-1); const n=$('[data-bnext]'); if (n) n.onclick=()=>step(1);
    $$('[data-bsz]').forEach(x=>x.onclick=()=>{ b.size=Math.min(30,Math.max(14,b.size+2*x.dataset.bsz)); Store.save(); go(); });
    $$('[data-bv]').forEach(x=>x.onclick=()=>this.verseSheet(+x.dataset.bv));
    $$('[data-bpick]').forEach(x=>x.onclick=()=>{ const i=+x.dataset.bpick; u.pick=i<0?null:i; go(); window.scrollTo(0,0); });
    $$('[data-bch]').forEach(x=>x.onclick=()=>{ b.b=u.pick; b.c=+x.dataset.bch; u.mode='read'; u.pick=null; u.hl=null; Store.save(); go(); window.scrollTo(0,0); });
    $$('[data-bgo]').forEach(x=>x.onclick=()=>{ const [bi,c,v]=x.dataset.bgo.split(':').map(Number); b.b=bi; b.c=c; u.mode='read'; u.hl=v; Store.save(); go(); });
    const f=$('[data-bsearch]'); if (f) f.onsubmit=e=>{ e.preventDefault(); u.q=$('#b_q').value; go(); };
    if (u.mode==='read' && u.hl){ const el=$('#v'+u.hl); if (el) setTimeout(()=>el.scrollIntoView({block:'center'}),50); }
  }
};
