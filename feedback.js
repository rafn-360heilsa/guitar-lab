/* Guitar lab: the honest take report.
   After a take, show exactly what the mic measured: every expected strum on a timing chart,
   per-beat landing and timing, tempo drift, the pass rules with his numbers, one tip,
   and a plain list of what the mic cannot judge. Nothing here is invented: every number comes from the take. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const ms=v=>Math.round(v*1000);
const LAB8=["1","&","2","&","3","&","4","&"];
const lab=(n,c)=>n===8?LAB8[c]:String(c+1);
/* least-squares slope of y over x */
function slope(xs,ys){const n=xs.length;if(n<2)return 0;const mx=xs.reduce((a,b)=>a+b,0)/n,my=ys.reduce((a,b)=>a+b,0)/n;let nu=0,de=0;for(let i=0;i<n;i++){nu+=(xs[i]-mx)*(ys[i]-my);de+=(xs[i]-mx)**2}return de?nu/de:0}

/* r: result of grade() (with slots, hits, xs, dt, tol, med). */
function analyse(r,bpm){
 const ex=new Set(r.xs||[]),slots=r.slots||[],exp=slots.filter(s=>s.sym!=="-"),air=slots.filter(s=>s.sym==="-"),got=exp.filter(s=>r.hits.has(s.t));
 const rel=got.map(s=>r.hits.get(s.t)-r.med),tol=r.tol;
 const inb=rel.filter(d=>Math.abs(d)<=tol).length,early=rel.filter(d=>d<-tol).length,late=rel.filter(d=>d>tol).length;
 const wobble=ms(median(rel.map(Math.abs)));
 /* tempo: if his strums drift against the click by `k` seconds per second, he plays at bpm/(1+k) */
 const t0=slots.length?slots[0].t:0,tx=got.map(s=>s.t-t0),dy=got.map(s=>r.hits.get(s.t));
 const tempo=k=>Math.round(bpm/(1+k));let all=null,a=null,b=null;
 if(got.length>=6)all=tempo(slope(tx,dy));
 const h=got.length>>1;if(h>=6){a=tempo(slope(tx.slice(0,h),dy.slice(0,h)));b=tempo(slope(tx.slice(h),dy.slice(h)))}
 /* per position in the bar */
 const C=slots.reduce((m,s)=>Math.max(m,s.cell+1),0),cells=[];
 for(let c=0;c<C;c++){const e=exp.filter(s=>s.cell===c),g=e.filter(s=>r.hits.has(s.t)),ai=air.filter(s=>s.cell===c);
  cells.push({c,exp:e.length,got:g.length,off:g.length?ms(median(g.map(s=>r.hits.get(s.t)-r.med))):null,air:ai.length,xhit:ai.filter(s=>ex.has(s.t)).length})}
 return{exp:exp.length,got:got.length,miss:exp.length-got.length,air:air.length,xhit:air.filter(s=>ex.has(s.t)).length,inb,early,late,wobble,all,a,b,cells,C,offset:ms(r.med)}}

function chart(r){const ex=new Set(r.xs||[]),items=(r.slots||[]).filter(s=>s.sym!=="-"||ex.has(s.t));if(!items.length)return"";
 const n=items.length,step=Math.max(7,Math.min(22,300/n)),W=Math.round(Math.max(300,n*step+30)),H=150,mid=75,R=Math.max(0.06,Math.min(r.dt*0.5,0.15)),sc=52/R,tol=r.tol;
 let g=`<rect x="24" y="${mid-tol*sc}" width="${W-24}" height="${2*tol*sc}" style="fill:var(--ok);opacity:.14"/><line x1="24" x2="${W}" y1="${mid}" y2="${mid}" style="stroke:var(--ok);stroke-width:1;opacity:.6"/>`;
 g+=`<text x="2" y="${mid-44}" style="fill:var(--mute);font:600 11px system-ui,sans-serif">early</text><text x="2" y="${mid+52}" style="fill:var(--mute);font:600 11px system-ui,sans-serif">late</text>`;
 let lastBar=-1;
 items.forEach((s,i)=>{const x=30+i*step;
  if(s.bar!==lastBar){lastBar=s.bar;g+=`<line x1="${x-step/2}" x2="${x-step/2}" y1="10" y2="${H-6}" style="stroke:var(--line);stroke-width:1"/>`;if(s.bar%4===0)g+=`<text x="${x-step/2+2}" y="9" style="fill:var(--mute);font:600 10px system-ui,sans-serif">bar ${s.bar+1}</text>`}
  if(s.sym==="-"){g+=`<circle cx="${x}" cy="18" r="4.5" style="fill:none;stroke:var(--bad);stroke-width:2"/>`;return}
  if(!r.hits.has(s.t)){g+=`<path d="M${x-4} ${H-18}l8 8M${x+4} ${H-18}l-8 8" style="stroke:var(--bad);stroke-width:2.2;stroke-linecap:round"/>`;return}
  const d=r.hits.get(s.t)-r.med,y=mid+Math.max(-R,Math.min(R,d))*sc;
  g+=`<circle cx="${x}" cy="${y.toFixed(1)}" r="4.5" style="fill:${Math.abs(d)<=tol?"var(--ok)":d<0?"var(--early)":"var(--late)"}"/>`});
 return`<div class="tl" role="img" aria-label="Timing of every strum in the take"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg></div>
 <p class="small mute legend"><span style="color:var(--ok)">●</span> on your pulse (±${ms(tol)} ms) · <span style="color:var(--early)">●</span> early · <span style="color:var(--late)">●</span> late · <span style="color:var(--bad)">✕</span> missed · <span style="color:var(--bad)">○</span> hit an air swing. One dot per strum, left to right${W>340?"; swipe the chart sideways to see the whole take":""}.</p>`}

function cellTable(A,pat){if(A.C>8||!A.C)return"";
 const col=A.cells.map(c=>{if(!c.exp&&c.air){return`<div class="bc gap"><b>${lab(A.C,c.c)}</b><span>air</span><span class="${c.xhit?"bad":"ok"}">${c.xhit?c.xhit+" hit":"clear"}</span></div>`}
  const p=c.exp?Math.round(100*c.got/c.exp):0,o=c.off;
  return`<div class="bc"><b>${lab(A.C,c.c)}</b><span class="${p>=90?"ok":p>=70?"amb":"bad"}">${c.got}/${c.exp}</span><span class="${o==null?"":Math.abs(o)<=25?"ok":"amb"}">${o==null?"–":(o>0?"+":"")+o}</span></div>`}).join("");
 return`<div class="bt" style="grid-template-columns:auto repeat(${A.C},minmax(0,1fr))"><div class="bc lab"><b>Beat</b><span>Landed</span><span>ms</span></div>${col}</div>
 <p class="small mute legend">Per beat of the bar. "ms" is how far that beat sat from your own pulse: minus is early, plus is late.</p>`}

function words(A,bpm){const out=[];
 out.push(`I heard ${A.got} of ${A.exp} strums${A.miss?`; ${A.miss} didn't come through`:""}.`);
 if(A.got)out.push(`${A.inb} landed on your own pulse (within the green band)${A.early||A.late?`, ${A.early} came early and ${A.late} came late`:""}. Typical wobble: ${A.wobble} ms.`);
 if(A.a&&A.b&&Math.abs(A.b-A.a)>=3)out.push(A.b>A.a?`You sped up: about ${A.a} BPM in the first half, ${A.b} in the second (the click was ${bpm}).`:`You slowed down: about ${A.a} BPM in the first half, ${A.b} in the second (the click was ${bpm}).`);
 else if(A.all&&Math.abs(A.all-bpm)>=2)out.push(`You played at about ${A.all} BPM against the click's ${bpm}.`);
 else if(A.all)out.push(`You held the click's tempo, ${bpm} BPM.`);
 if(A.air)out.push(A.xhit?`${A.xhit} of ${A.air} air swings touched the strings.`:`Every air swing stayed clear of the strings.`);
 return out}

function rules(r,A,consMin){const air=A.air?Math.round(100*A.xhit/A.air):0;
 const row=(ok,t,v)=>`<li class="${ok?"ok":"bad"}"><span>${ok?"✓":"✗"}</span><span>${t}</span><b>${v}</b></li>`;
 return`<ul class="rules">${row(r.hit>=80,"Strums heard (need 80%)",r.hit+"%")}${row(r.cons>=consMin,`On your pulse (need ${consMin}%)`,r.cons+"%")}${A.air?row(air<=25,"Air swings hit (max 25%)",air+"%"):""}</ul>`}

const LIMITS=`<details class="lim"><summary>What the mic can't tell</summary><ul>
<li>Whether a strum went down or up. It only hears when a strum lands.</li>
<li>Whether every string rang, buzzed, or the chord was right inside a strum.</li>
<li>Your fingers, wrist, posture or tension.</li>
<li>Very soft strums in a noisy room. If you're sure you played one I marked missed, it was too quiet for the mic: move the phone closer.</li>
<li>Exact "ahead or behind the click". Phone delay shifts that by a few tens of ms, so I grade how even you are against your own pulse instead.</li></ul></details>`;

/* The take report in two layers. stats(): three numbers with the change from the last take, always visible.
   body(): the timing chart and the pass rules visible, then "Full report" (what I measured in words, per beat,
   the average offset, what the mic can't tell) one tap away. Nothing is dropped; it is only ordered. */
function delta(v,p){if(p==null)return"";const d=v-p;return`<em class="${d>0?"ok":d<0?"bad":"mute"}">${d>0?"▲ +"+d:d<0?"▼ "+d:"same"} vs last</em>`}
function stats(r,o){o=o||{};if(r.self||!r.heard||!r.slots)return"";const A=analyse(r,o.bpm),p=o.prev||{};
 const tempo=A.a&&A.b&&Math.abs(A.b-A.a)>=3?`${A.a}→${A.b}`:A.all?String(A.all):String(o.bpm);
 return`<div class="stats"><div class="stat"><b>${A.got}/${A.exp}</b><span>strums heard</span>${delta(r.hit,p.hit)}</div><div class="stat"><b>${r.cons}%</b><span>on your pulse</span>${delta(r.cons,p.cons)}</div><div class="stat"><b>${esc(tempo)}</b><span>BPM played (click ${o.bpm})</span></div></div>`}
function body(r,o){o=o||{};if(r.self)return`<p class="small mute" style="text-align:center">No mic here, so this is your own rating. Nothing was measured.</p>`;
 if(!r.heard||!r.slots)return LIMITS;
 const A=analyse(r,o.bpm);
 const off=Math.abs(A.offset)>=15?`<p class="small mute">On average your strums sat ${Math.abs(A.offset)} ms ${A.offset<0?"ahead of":"behind"} the click. I don't grade that number, because phone delay can shift it.</p>`:"";
 return`<div class="rep"><h3 style="margin-top:6px">Every strum</h3>${chart(r)}<h3 style="margin-top:10px">How it was graded</h3>${rules(r,A,o.consMin||75)}
 <details class="more"><summary>Full report</summary><h3 style="margin-top:4px">What I measured</h3><ul class="said">${words(A,o.bpm).map(t=>`<li>${esc(t)}</li>`).join("")}</ul>${cellTable(A)}${off}${LIMITS}</details></div>`}
/* full report HTML for one take (used where there is no room for the two layers) */
function report(r,o){o=o||{};if(r.self)return body(r,o);if(!r.heard||!r.slots)return LIMITS;return stats(r,o)+body(r,o)}
window.GLF={report,stats,body,analyse,LIMITS};
})();
