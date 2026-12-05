/* Gítarævintýrið: learning the guitar itself, the kids' tuner and the guitar map.
   Order follows children's method books: parts of the guitar, sitting and holding, the thumb (no pick at this age),
   finger numbers, where to press, string names. Research: knowledge/claude/kids-guitar-teaching-research-2026-12-05.md.
   Loaded before app.js, which calls GKLearn(K) once with its shared helpers. */
(function(root){
root.GKLearn=function(K){
const {E,L,STR,esc}=K;
const NN=["C","Cís","D","Dís","E","F","Fís","G","Gís","A","B","H"],OPEN_MIDI=[40,45,50,55,59,64];
const nameOf=m=>NN[((m%12)+12)%12];
const sfreq=(si,f)=>E.OPEN[si]*Math.pow(2,f/12);
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const svgPt=(svg,ev)=>{const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
const shake=el=>{el.classList.remove("shake");void el.offsetWidth;el.classList.add("shake")};
const sy=i=>24+30*i;/* string rows in K.neckSVG */
const strOfY=y=>Math.max(0,Math.min(5,Math.round((y-24)/30)));
/* skin and wood are kept clearly apart in colour so no picture can be misread */
const SKIN="#f8d9bd",SKIN2="#c98f62",WOOD="#c9772e",WOOD2="#7a4a1c";

/* ---------- pictures ---------- */
function guitarSVG(){const fy=[80,97,113,128,142,155,167,178];
 return`<svg viewBox="0 0 200 400" class="gtr" role="img" aria-label="Gítar">
 <g data-t="bukur"><path d="M100 190 C30 190 26 250 52 270 C4 296 10 392 100 392 C190 392 196 296 148 270 C174 250 170 190 100 190Z" fill="${WOOD}" stroke="${WOOD2}" stroke-width="3"/></g>
 <g data-t="hljodop"><circle cx="100" cy="258" r="24" fill="#3a2414" stroke="#f3e2c0" stroke-width="4"/></g>
 <g data-t="stoll"><rect x="62" y="330" width="76" height="14" rx="4" fill="#4a2c17"/></g>
 <g data-t="hals"><rect x="86" y="62" width="28" height="146" fill="#8a5a36"/></g>
 <g data-t="bond">${fy.map(y=>`<rect x="86" y="${y-1.5}" width="28" height="3" fill="#efe3c8"/><rect x="80" y="${y-6}" width="40" height="12" fill="transparent"/>`).join("")}</g>
 <g data-t="haus"><path d="M84 62 L80 10 Q100 2 120 10 L116 62Z" fill="#6b3f22"/></g>
 <g data-t="skrufur">${[18,34,50].map(y=>`<circle cx="68" cy="${y}" r="8" fill="#d6d6de" stroke="#8a8a99" stroke-width="2"/><rect x="74" y="${y-2}" width="9" height="4" fill="#b8b8c4"/><circle cx="132" cy="${y}" r="8" fill="#d6d6de" stroke="#8a8a99" stroke-width="2"/><rect x="117" y="${y-2}" width="9" height="4" fill="#b8b8c4"/>`).join("")}<rect x="56" y="6" width="22" height="56" fill="transparent"/><rect x="122" y="6" width="22" height="56" fill="transparent"/></g>
 <g data-t="strengir">${[0,1,2,3,4,5].map(i=>{const x0=89+i*4.4,x1=80+i*8;return`<line x1="${x0}" y1="62" x2="${x1}" y2="336" stroke="#f7f3ea" stroke-width="${1.9-i*0.15}"/><line x1="${x0}" y1="62" x2="${x1}" y2="336" stroke="transparent" stroke-width="7"/>`}).join("")}</g></svg>`}

/* a child seen from the front, sitting with the guitar. v: "good", "down" (neck points down), "flat" (guitar lies face up) */
function kidSVG(v){const ang=v==="down"?18:v==="flat"?0:-16,cx=92,cy=146,r=ang*Math.PI/180;
 const hx=cx+78*Math.cos(r),hy=cy+78*Math.sin(r),headY=v==="flat"?58:46,sc=v==="flat"?"scale(1,.3)":"";
 return`<svg viewBox="0 0 200 230" class="kid"><rect x="46" y="160" width="108" height="10" rx="4" fill="#c49a6c"/><rect x="52" y="170" width="7" height="52" fill="#a67c52"/><rect x="141" y="170" width="7" height="52" fill="#a67c52"/>
 <path d="M86 160 L80 220 M114 160 L120 220" stroke="#35507a" stroke-width="15" stroke-linecap="round"/>
 <rect x="70" y="72" width="60" height="92" rx="22" fill="#3e7bfa"/>
 <circle cx="100" cy="${headY}" r="23" fill="${SKIN}"/><path d="M78 ${headY-8} Q100 ${headY-34} 122 ${headY-8} Q112 ${headY-22} 100 ${headY-20} Q88 ${headY-22} 78 ${headY-8}Z" fill="#7a4a24"/>
 <circle cx="92" cy="${headY+(v==="flat"?4:0)}" r="2.6" fill="#1d2433"/><circle cx="108" cy="${headY+(v==="flat"?4:0)}" r="2.6" fill="#1d2433"/><path d="M92 ${headY+10} Q100 ${headY+15} 108 ${headY+10}" stroke="#1d2433" stroke-width="2" fill="none"/>
 <g transform="rotate(${ang} ${cx} ${cy})"><g transform="translate(${cx} ${cy}) ${sc} translate(${-cx} ${-cy})">
  <rect x="${cx+20}" y="${cy-5}" width="64" height="10" fill="#8a5a36"/><rect x="${cx+82}" y="${cy-7}" width="16" height="14" rx="3" fill="#6b3f22"/>
  <ellipse cx="${cx-30}" cy="${cy}" rx="30" ry="29" fill="${WOOD}" stroke="${WOOD2}" stroke-width="2.5"/><ellipse cx="${cx+2}" cy="${cy}" rx="22" ry="22" fill="${WOOD}" stroke="${WOOD2}" stroke-width="2.5"/><ellipse cx="${cx-16}" cy="${cy}" rx="17" ry="26" fill="${WOOD}"/>
  <circle cx="${cx-4}" cy="${cy}" r="8" fill="#3a2414" stroke="#f3e2c0" stroke-width="2"/><rect x="${cx-40}" y="${cy-7}" width="6" height="14" rx="2" fill="#4a2c17"/><path d="M${cx-36} ${cy-3} L${cx+96} ${cy-3} M${cx-36} ${cy} L${cx+96} ${cy} M${cx-36} ${cy+3} L${cx+96} ${cy+3}" stroke="#f7f3ea" stroke-width=".8"/></g></g>
 <path d="M78 88 Q62 120 ${cx-14} ${cy-4}" stroke="${SKIN}" stroke-width="10" fill="none" stroke-linecap="round"/>
 <path d="M122 88 Q${(122+hx)/2+6} ${Math.min(hy,120)-6} ${hx-6} ${hy}" stroke="${SKIN}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="${hx-6}" cy="${hy}" r="7" fill="${SKIN}"/></svg>`}

/* a hand, palm towards you. side "L" = left hand (thumb on the right), "R" = right hand (mirror). lab: which labels show */
const FING=[{t:"4",x:42,w:24,top:66},{t:"3",x:70,w:26,top:40},{t:"2",x:100,w:26,top:30},{t:"1",x:130,w:24,top:46}];
function handSVG(side,lab,o){o=o||{};const mir=side==="R",X=x=>mir?220-x:x;
 let s=`<svg viewBox="0 0 220 230" class="hand"><g ${mir?'transform="translate(220 0) scale(-1 1)"':""}>`;
 s+=`<rect x="38" y="108" width="122" height="104" rx="42" fill="${SKIN}"/>`;
 FING.forEach(f=>{s+=`<g data-t="${f.t}" class="fg"><rect x="${f.x}" y="${f.top}" width="${f.w}" height="${140-f.top}" rx="12" fill="${SKIN}" stroke="${SKIN2}" stroke-width="2"/><rect x="${f.x+4}" y="${f.top+4}" width="${f.w-8}" height="12" rx="6" fill="#fff6" /></g>`});
 s+=`<g data-t="T" class="fg"><rect x="150" y="104" width="28" height="76" rx="14" fill="${SKIN}" stroke="${SKIN2}" stroke-width="2" transform="rotate(28 164 178)"/></g></g>`;
 const pos={"4":[54,82],"3":[83,56],"2":[113,46],"1":[142,62],"T":[196,118]};
 Object.keys(pos).forEach(k=>{if(!lab||!lab[k])return;const [x,y]=pos[k];s+=`<g pointer-events="none"><circle cx="${X(x)}" cy="${y}" r="15" fill="${k==="T"?"#35507a":"#ff6b2c"}" stroke="#fff" stroke-width="3"/><text x="${X(x)}" y="${y+6}" class="hlab">${k==="T"?"Þ":k}</text></g>`});
 if(o.cap)s+=`<text x="110" y="226" class="hcap">${esc(o.cap)}</text>`;
 return s+"</svg>"}

/* the top of the guitar at the sound hole with the right hand lying over it: blue sleeve, palm, four fingers with nails resting
   below string 1, and the thumb (with its nail) on a string. bad: the whole hand has slid up and the fingers hang into the sound hole */
function thumbSVG(bad,arrow){let s=`<svg viewBox="0 0 340 236" class="thumb"><rect x="0" y="0" width="340" height="236" rx="16" fill="${WOOD}"/><circle cx="120" cy="94" r="62" fill="#3a2414" stroke="#7a4a1c" stroke-width="5"/>`;
 STR.forEach((st,i)=>{const y=34+i*24;s+=`<line x1="0" x2="340" y1="${y}" y2="${y}" stroke="#f7f3ea" stroke-width="${4.4-i*0.55}"/><circle cx="16" cy="${y}" r="10" fill="${st.col}"/><text x="16" y="${y+4.5}" class="tsn">${st.n}</text>`});
 const dy=bad?-66:0,O=`stroke="${SKIN2}" stroke-width="2.5"`;
 s+=`<g transform="translate(0 ${dy})">`;
 /* sleeve and palm */
 s+=`<rect x="292" y="150" width="60" height="64" rx="10" fill="#3e7bfa"/><rect x="286" y="146" width="14" height="72" rx="6" fill="#2b5fd0"/><rect x="214" y="144" width="82" height="76" rx="24" fill="${SKIN}" ${O}/>`;
 /* four fingers pointing left, each with a nail */
 [0,1,2,3].forEach(i=>{const y=164+i*15,x=[150,140,144,158][i];s+=`<rect x="${x}" y="${y}" width="${232-x}" height="14" rx="7" fill="${SKIN}" ${O}/><rect x="${x+3}" y="${y+3}" width="11" height="8" rx="4" fill="#fff" opacity=".75"/>`});
 /* thumb: short and wide, pointing up to string 4, with a nail */
 s+=`<g transform="rotate(-24 240 156)"><rect x="228" y="84" width="26" height="80" rx="13" fill="${SKIN}" ${O}/><rect x="233" y="88" width="16" height="13" rx="6" fill="#fff" opacity=".75"/></g></g>`;
 if(arrow)s+=`<g class="pulse"><path d="M176 62 L176 100" stroke="#ff6b2c" stroke-width="7" stroke-linecap="round"/><path d="M164 92 L176 112 L188 92Z" fill="#ff6b2c"/></g>`;
 if(bad)s+=`<text x="300" y="60" class="bigx">✗</text>`;
 return s+"</svg>"}

/* close-up of one string over frets 1..3, for "where do I press". marks: [{x,ok}] */
const PW=[30,170,310];
function pressSVG(o){o=o||{};let s=`<svg viewBox="0 0 340 160" class="press"><rect x="0" y="26" width="340" height="104" rx="10" fill="#8a5a36"/>`;
 PW.forEach((x,i)=>{s+=`<rect x="${x-4}" y="26" width="8" height="104" fill="#e9dcc0"/><text x="${x}" y="150" class="pfn">${i+1}</text>`});
 s+=`<text x="100" y="18" class="pzn">band 2</text><text x="240" y="18" class="pzn">band 3</text>`;
 if(o.zone)s+=`<rect x="${PW[o.zone-1]-44}" y="30" width="38" height="96" rx="12" fill="#1f9d55" opacity=".45" class="pulse"/>`;
 s+=`<line x1="0" x2="340" y1="78" y2="78" stroke="#f7f3ea" stroke-width="4"/>`;
 (o.marks||[]).forEach(m=>{s+=m.ok?`<circle cx="${m.x}" cy="78" r="16" fill="#1f9d55" stroke="#fff" stroke-width="3"/><text x="${m.x}" y="84" class="pmk">✓</text>`:`<circle cx="${m.x}" cy="78" r="16" fill="#e5484d" stroke="#fff" stroke-width="3"/><text x="${m.x}" y="84" class="pmk">✗</text>`});
 return s+"</svg>"}

/* the head of the guitar, front view, with this string's peg lit. type "33" (3 a side, most acoustic and classical) or "6" (all on one side).
   No numbers or letters: the lit string runs in its own colour from the nut to its peg. turn: "cw"/"ccw" draws a big turn arrow on that peg;
   mark: "ok" (thumbs up on the peg) or "flip" (the arrow shakes: other way) */
function headSVG(cur,type,turn,mark){const col=i=>STR[i].col;let s=`<svg viewBox="-32 -6 224 234" class="khead">`;
 const nutX=i=>58+i*8.8,pegs=[];
 if(type==="6"){s+=`<path d="M50 218 L46 14 Q70 2 104 20 L112 218Z" fill="#6b3f22"/>`;const ys=[188,158,128,98,68,38];for(let i=0;i<6;i++)pegs.push({i,x:22,y:ys[i],px:60,py:ys[i],side:"L"})}
 else{s+=`<path d="M48 218 L38 22 Q80 0 122 22 L112 218Z" fill="#6b3f22"/>`;const Y=[140,96,52];/* strings 6 and 1 go to the pegs nearest the nut, 4 and 3 to the ones at the tip */[0,1,2].forEach(i=>pegs.push({i,x:20,y:Y[i],px:58,py:Y[i],side:"L"}));[5,4,3].forEach((i,k)=>pegs.push({i,x:140,y:Y[k],px:102,py:Y[k],side:"R"}))}
 s+=`<rect x="46" y="214" width="68" height="7" fill="#f6ead8"/>`;
 pegs.forEach(p=>{const on=p.i===cur;s+=`<line x1="${nutX(p.i)}" y1="216" x2="${p.px}" y2="${p.py}" stroke="${on?col(p.i):"#e9e1d2"}" stroke-width="${on?5:1.6}" class="${on?"kstr-on":""}"/><circle cx="${p.px}" cy="${p.py}" r="4.5" fill="#ccc"/>`});
 pegs.forEach(p=>{const on=p.i===cur,dir=p.x<80?1:-1;s+=`<rect x="${Math.min(p.x,p.px)+(dir>0?10:-4)}" y="${p.py-3}" width="${Math.abs(p.px-p.x)-6}" height="6" fill="#b8b8c4"/>`;
  if(!on){s+=`<ellipse cx="${p.x}" cy="${p.y}" rx="9" ry="12" fill="#d6d6de" stroke="#8a8a99" stroke-width="2.5"/>`;return}
  s+=`<g class="${turn?"":"pulse"}"><ellipse cx="${p.x}" cy="${p.y}" rx="15" ry="19" fill="${col(p.i)}" stroke="#fff" stroke-width="4"/></g>`;
  if(turn){/* a round arrow around the knob */const cw=turn==="cw",r=30,a0=cw?-150:-30,a1=cw?150:-330,rad=d=>d*Math.PI/180,P=d=>[p.x+r*Math.cos(rad(d)),p.y+r*Math.sin(rad(d))];
   const [x0,y0]=P(a0),[x1,y1]=P(a1),ta=rad(a1)+(cw?Math.PI/2:-Math.PI/2),hx=Math.cos(ta),hy=Math.sin(ta),nx=-hy,ny=hx;
   s+=`<g class="karrow ${mark==="flip"?"flip":""}"><path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 1 ${cw?1:0} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 1 ${cw?1:0} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="#ff6b2c" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M${(x1+hx*16).toFixed(1)} ${(y1+hy*16).toFixed(1)} L${(x1+nx*13).toFixed(1)} ${(y1+ny*13).toFixed(1)} L${(x1-nx*13).toFixed(1)} ${(y1-ny*13).toFixed(1)}Z" fill="#ff6b2c" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></g>`}
  if(mark==="ok")s+=`<text x="${p.x}" y="${p.y+10}" class="kok">👍</text>`});
 return s+"</svg>"}

/* ---------- lessons ---------- */
function lesson(lv,P){const st=P.stage;let miss=0,first=0,asked=0;const alive=P.alive;
 const card=(sayT,html,b,hl)=>new Promise(res=>{st.onclick=null;P.say(sayT);st.innerHTML=`<div class="lcard">${html}</div>`;if(hl){const e=st.querySelector(`[data-t="${hl}"]`);e&&e.classList.add("hint")}P.altBtn("");P.btn(b||"👍",()=>res())});
 /* a tap question: html has [data-t] parts (or opt.pick turns a tap into a value); ok(value) says if it's right */
 const ask=(sayT,html,ok,opt)=>new Promise(res=>{opt=opt||{};asked++;let wr=0,done=false;P.say(sayT);K.V.say("ytta",null,45);
  /* nothing tapped for 8 s: glow the right answer and repeat the instruction */
  const hintT=setTimeout(()=>{if(done||!alive())return;st.querySelectorAll("[data-t]").forEach(e=>{if(ok(e.dataset.t))e.classList.add("hint")});K.V.replay()},8000);st.innerHTML=`<div class="lcard">${html}</div>`;P.btn("");P.altBtn("");
  st.onclick=ev=>{if(done)return;let vals=[];
   if(opt.pick)vals=[].concat(opt.pick(ev)).filter(v=>v!=null);
   else document.elementsFromPoint(ev.clientX,ev.clientY).forEach(e=>{const t=e.closest&&e.closest("[data-t]");if(t&&st.contains(t))vals.push(t.dataset.t)});
   if(!vals.length)return;
   if(vals.some(ok)){done=true;clearTimeout(hintT);if(!wr)first++;P.good();opt.onRight&&opt.onRight(ev);st.querySelectorAll("[data-t]").forEach(e=>{if(ok(e.dataset.t))e.classList.add("okk")});P.after(()=>{st.onclick=null;res()},opt.wait||800)}
   else{wr++;miss++;P.huh();K.V.say("aftur",K.oops,8);shake(st);opt.onWrong&&opt.onWrong(ev,vals);st.querySelectorAll("[data-t]").forEach(e=>{if(ok(e.dataset.t))e.classList.add("hint")});opt.wrongSay&&P.say(opt.wrongSay(vals))}}});
 /* on the real guitar: listen for plucks. cands: frequencies; judge(index) returns "ok", or a message to show */
 const onGuitar=(sayT,si,cands,need,judge)=>new Promise(res=>{let n=0;st.onclick=null;P.say(sayT,si);P.altBtn("");
  const draw=()=>{st.innerHTML=`<div class="lcard">${K.neckSVG(si!=null?{lit:[si],thumb:true}:{})}<div class="stones">${Array.from({length:need},(_,j)=>`<i class="${j<n?"hit":""}"></i>`).join("")}</div></div>`};draw();
  P.btn("▶",async()=>{const okm=await K.startMic();if(!alive())return;
   if(!okm){P.btn("✓",()=>res());return}P.btn("");K.V.say("nuthu");
   P.setUn(K.hear(cands,j=>{if(!alive()||n>=need)return;const r=judge(j);if(r==="ok"){n++;P.good();draw();if(n>=need){P.setUn(null);P.after(res,700)}}else{P.huh();K.V.say("aftur",K.oops,8);shake(st);P.say(r,si)}}))});
  P.altBtn("⏭",()=>{P.setUn(null);res()})});
 const end=skill=>{const stars=miss<=1?3:miss<=3?2:1;
  P.finish(stars,"",`<div class="rep">${K.parentNote(`${first} af ${asked} rétt í fyrstu tilraun. Nú kann barnið: ${esc(skill)}. ★★★ = 1 villa eða færri · ★★ = 3 eða færri.`)}</div>`)};
 const steps=n=>{let k=0;return()=>P.prog(++k,n)};

 const L1={
 async parts(){const PARTS=[["haus","Hausinn"],["skrufur","Skrúfurnar"],["hals","Hálsinn"],["bond","Böndin"],["strengir","Strengirnir"],["hljodop","Gatið"],["bukur","Búkurinn"],["stoll","Stóllinn"]];
  const qs=shuffle(PARTS).slice(0,6),step=steps(PARTS.length+qs.length);
  await card("Gítar! 🎸",guitarSVG(),"→");if(!alive())return;
  for(const p of PARTS){step();await card(p[1],guitarSVG(),"→",p[0]);if(!alive())return}
  for(const p of qs){step();await ask(`👆 ${p[1]}?`,guitarSVG(),v=>v===p[0]);if(!alive())return}
  end("hlutar gítarsins")},
 async hold(){const step=steps(6);
  for(const [t,v] of [["Beint bak 🪑","good"],["Gítarinn við magann","good"],["Hálsinn upp ✈️","good"],["Slakur 🙂","good"]]){step();await card(t,kidSVG(v),"👍");if(!alive())return}
  for(const bad of ["down","flat"]){step();const L=Math.random()<0.5,a=L?["good",bad]:[bad,"good"];
   await ask("Hver er rétt? 👆",`<div class="two">${a.map(v=>`<div data-t="${v}" class="opt">${kidSVG(v)}</div>`).join("")}</div>`,v=>v==="good",{wrongSay:()=>bad==="down"?"Hálsinn upp ✈️":"Gítarinn stendur 🧍"});if(!alive())return}
  end("að sitja og halda á gítarnum")},
 async thumb(){const step=steps(7);
  step();await card("Þumallinn spilar 👍",handSVG("R",{T:1}),"→");if(!alive())return;
  step();await card("Fingurnir hvíla hér",thumbSVG(false,false),"→");if(!alive())return;
  step();await card("Plokk niður ⬇️🎵",thumbSVG(false,true),"→");if(!alive())return;
  step();await ask("Hver plokkar? 👆",handSVG("R",{}),v=>v==="T",{wrongSay:()=>"Þumallinn 👍"});if(!alive())return;
  step();{const L=Math.random()<0.5,a=L?["ok","bad"]:["bad","ok"];
   await ask("Hvor er rétt? 👆",`<div class="two">${a.map(v=>`<div data-t="${v}" class="opt">${thumbSVG(v==="bad",false)}</div>`).join("")}</div>`,v=>v==="ok",{wrongSay:()=>"Ekki ofan í gatið 🙈"})}if(!alive())return;
  step();await onGuitar("👍 × 3",0,E.OPEN,3,j=>j===0?"ok":"🔄");if(!alive())return;
  step();await onGuitar("👍 × 3",5,E.OPEN,3,j=>j===5?"ok":"🔄");if(!alive())return;
  end("að plokka með þumlinum")},
 async fingers(){const step=steps(9),lab={};
  P.prog(0,9);await new Promise(res=>{const NAME={"1":"Fingur 1 ☝️","2":"Fingur 2","3":"Fingur 3","4":"Fingur 4","T":"Þumall: ekkert númer 🙈"};
   const draw=()=>{st.innerHTML=`<div class="lcard">${handSVG("L",lab)}</div>`};P.say("👆 1 2 3 4");K.V.say("ytta",null,45);draw();P.btn("");P.altBtn("");
   st.onclick=ev=>{const t=document.elementsFromPoint(ev.clientX,ev.clientY).map(e=>e.closest&&e.closest("[data-t]")).find(e=>e&&st.contains(e));if(!t)return;const k=t.dataset.t;lab[k]=1;K.ding();P.say(NAME[k]);draw();
    if(Object.keys(lab).length===5){st.onclick=null;P.btn("→",()=>res())}}});if(!alive())return;
  step();await card("Fingur 2 = band 2",K.neckSVG({lit:[5],dot:[5,2]})+handSVG("L",{"1":1,"2":1,"3":1,"4":1}),"👍");if(!alive())return;
  for(const f of shuffle(["1","2","3","4"])){step();await ask(`👆 ${f}`,handSVG("L",{}),v=>v===f);if(!alive())return}
  for(const b of shuffle([1,2,3])){step();const si=pick([5,4]);await ask(`Band ${b}: fingur? ✋`,K.neckSVG({lit:[si],dot:[si,b]})+handSVG("L",{}),v=>v===String(b),{wrongSay:()=>`${b} = ${b} ✋`});if(!alive())return}
  end("númerin á fingrunum")},
 async press(){const step=steps(9);let marks=[];
  step();await card("Ýttu með oddinum 🔔",handSVG("L",{"1":1}),"→");if(!alive())return;
  step();await card("Hér! Rétt við járnið ✅",pressSVG({zone:2,marks:[{x:170,ok:false},{x:70,ok:false}]}),"→");if(!alive())return;
  step();await card("Þumallinn felur sig 🙈",K.neckSVG({lit:[5],dot:[5,1]}),"👍");if(!alive())return;
  for(const z of [2,3,2,3]){step();marks=[];const wx=PW[z-1];
   await ask(`👆 Band ${z}`,pressSVG({}),v=>v==="ok",{
    pick:ev=>{const sv=st.querySelector("svg.press");if(!sv)return null;const x=svgPt(sv,ev).x;return x>wx-48&&x<wx-6?"ok":Math.abs(x-wx)<=8?"on":(x>PW[z-2]+6&&x<=wx-48)?"far":"band"},
    onRight:ev=>{const sv=st.querySelector("svg.press");st.querySelector(".lcard").innerHTML=pressSVG({marks:[{x:svgPt(sv,ev).x,ok:true}]})},
    onWrong:ev=>{const sv=st.querySelector("svg.press");st.querySelector(".lcard").innerHTML=pressSVG({zone:z,marks:[{x:svgPt(sv,ev).x,ok:false}]})},
    wrongSay:v=>v[0]==="on"?"Aðeins aftar ⬅️":v[0]==="far"?"Nær járninu ➡️":`Band ${z} 🔢`});if(!alive())return}
  step();await onGuitar("☝️ Band 1 · Plokk!",5,[E.OPEN[5],sfreq(5,1)],3,j=>j===1?"ok":"Fastar 💪");if(!alive())return;
  step();await onGuitar("Fingur 3 · Band 3",5,[E.OPEN[5],sfreq(5,1),sfreq(5,2),sfreq(5,3)],2,j=>j===3?"ok":j===0?"Fastar 💪":"Band 3 🔢");if(!alive())return;
  end("hvar á að ýta á strenginn")},
 async names(){const step=steps(10),seen=new Set();
  step();await card("E A D G H E 🐒💃🦎",`<div class="lnames">${STR.map(s=>`<span style="--c:${s.col}"><b>${s.name}</b><small>${s.n}</small></span>`).join("")}</div>`,"Næst →");if(!alive())return;
  step();await new Promise(res=>{P.say("👆 👂");P.btn("");P.altBtn("");const draw=()=>{st.innerHTML=`<div class="lcard">${K.neckSVG({lit:[...seen]})}</div>`};draw();
   st.onclick=ev=>{const sv=st.querySelector("svg.neck");if(!sv)return;const si=strOfY(svgPt(sv,ev).y);seen.add(si);K.pluckS(E.OPEN[si],0,1.1);K.deaf(1.2);P.say(STR[si].name,si);draw();K.wiggle(st,si);if(seen.size===6){st.onclick=null;P.btn("→",()=>res())}}});if(!alive())return;
  const tapQ=[1,2,3,4,0,5],nameQ=[3,2,4,1],qs=shuffle([...shuffle(tapQ).slice(0,4).map(si=>["tap",si]),...shuffle(nameQ).slice(0,3).map(si=>["name",si])]);
  for(const [kind,si] of qs){step();
   if(kind==="tap"){const nm=si===0?"Þykki E":si===5?"Þunni E":STR[si].name;
    await ask(`👆 ${nm}`,K.neckSVG(),v=>v===si,{pick:ev=>{const sv=st.querySelector("svg.neck");return sv?strOfY(svgPt(sv,ev).y):null},onRight:()=>{K.pluckS(E.OPEN[si],0,0.9);K.deaf(1)},wrongSay:v=>`${STR[v[0]].name} 🔄`})}
   else await ask("Nafn? 🤔",`${K.neckSVG({lit:[si]})}<div class="lopts">${["E","A","D","G","H"].map(n=>`<button data-t="${n}" style="--c:${STR[si].col}">${n}</button>`).join("")}</div>`,v=>v===STR[si].name);
   if(!alive())return}
  step();const si=pick([1,2,3]);await onGuitar(`👍 ${STR[si].name}`,null,E.OPEN,2,j=>j===si?"ok":`${STR[j].name} 🔄`);if(!alive())return;
  end("nöfnin á strengjunum: E A D G H E")}};
 (L1[lv.lesson]||L1.parts)()}

/* ---------- the kids' tuner ---------- */
/* For a six-year-old who can't read: no numbers and no words. One string at a time, shown by its colour on a picture of the guitar's head.
   Plokki flies up into the clouds when the string is too high, sinks to the sea when it's too low, and sits in his nest when it's right.
   A big arrow on the lit peg shows which way to turn. The app can't see his hand, so it watches the pitch: going the right way gives a
   rising blip and a thumbs-up on the peg; going the wrong way flips the arrow with a low "boop". Which way is right on his guitar is
   learned from the turns that worked (S.tdir). A happy tune and confetti when the string is in tune. The pitch reading below is unchanged. */
function tuner(P){const st=P.stage,S=K.S,alive=P.alive;let cur=0,done=new Set(),hist=[],sm=null,lastGood=0,lastT=0,okT=0,ref=null,refT=0,refSign=0,wrongS=-1,wrongN=0,state="",cele=false,raf=0,pos=0,live=false,muteT=0,turn=null,mark="",need=0,flipped=false,flipT=0;
 const head=()=>S.head==="6"?"6":"33";S.tdir=S.tdir||{};
 st.innerHTML=`<div class="kt"><div class="ktdots">${STR.map((s,i)=>`<button data-s="${i}" style="--c:${s.col}" aria-label="Strengur ${s.n}"></button>`).join("")}</div>
  <div class="ktmain"><div class="kthead" id="kth"></div><div class="ktmeter" id="ktm"><span class="ktup">☁️</span><div class="ktnest"></div><span class="ktdn">🌊</span><div class="ktbird" id="ktb">${K.PL()}</div><div class="ktsign" id="kts"></div></div></div></div>`;
 const q=s=>st.querySelector(s),sayOnce=(k,t)=>{if(state===k)return;state=k;P.say(t,cur,1)};
 const sign=t=>{const e=q("#kts");if(e&&e.textContent!==t)e.textContent=t};
 const quiet=s=>{muteT=E.now()+s+0.15;K.deaf(s)};
 const vsay=(k,fb,gap)=>K.V.say(k,fb,gap).then(d=>{if(d)quiet(d)});
 const blip=up=>{K.tone(up?660:330,0,0.09,0.14);K.tone(up?990:247,0.09,0.12,0.14);quiet(0.25)};
 const chips=()=>st.querySelectorAll("[data-s]").forEach(b=>{const i=+b.dataset.s;b.classList.toggle("cur",i===cur);b.classList.toggle("done",done.has(i))});
 const side=()=>{if(head()==="6")return"L";return cur<=2?"L":"R"};
 /* which way to turn to tighten on this side: learned, else a first guess */
 const tightDir=()=>S.tdir[head()+side()]||(side()==="L"?"ccw":"cw"),other=d=>d==="cw"?"ccw":"cw";
 const drawHead=()=>{q("#kth").innerHTML=headSVG(cur,head(),turn,mark)};
 const setTurn=(t,m)=>{if(t===turn&&m===mark)return;turn=t;mark=m||"";drawHead()};
 function select(i){cur=i;hist=[];sm=null;okT=0;ref=null;wrongN=0;state="";cele=false;need=0;flipped=false;turn=null;mark="";drawHead();chips();P.prog(done.size,6);sign("");
  P.say("🎵",i,1);if(live)vsay("stilla",null,20)}
 st.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>select(+b.dataset.s));
 const tuned=()=>{cele=true;done.add(cur);quiet(2.2);K.fanfare();K.confetti();try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}setTimeout(()=>vsay("stilltur"),900);
  chips();P.prog(done.size,6);P.say("🎉",cur,1);sign("");setTurn(null,"");q("#ktm").classList.add("in");
  const b=q("#ktb .plokki");b&&(b.classList.remove("hop"),void b.getBoundingClientRect(),b.classList.add("hop"));
  P.after(()=>{q("#ktm").classList.remove("in");const nx=[0,1,2,3,4,5].find(i=>!done.has(i));if(nx===undefined)allDone();else select(nx)},2400)};
 function allDone(){S.tuneDay=K.today();K.save();const n=done.size;
  P.finish(n===6?3:n>=4?2:1,"",`<div class="rep"><div class="dots">${STR.map((s,i)=>`<span class="${done.has(i)?"ok":"so"}" style="--c:${s.col}"></span>`).join("")}</div>${K.parentNote(`${n} af 6 strengjum stilltir. ★★★ = allir sex · ★★ = fjórir eða fleiri.`)}</div>`)}
 /* need: -1 = too low (tighten), +1 = too high (loosen) */
 const showTurn=n=>{const t=n<0?tightDir():other(tightDir());setTurn(flipped?other(t):t,mark)};
 function onPitch(p){const now=E.now(),dt=Math.min(0.1,lastT?now-lastT:0.03);lastT=now;if(cele||!alive()||now<muteT)return;
  if(!p||p.conf<0.88){if(sm!==null&&now-lastGood>1.6){sm=null;hist=[];okT=0;sayOnce("again","🎵")}return}
  let c=1200*Math.log2(p.f/E.OPEN[cur]);if(c>1100&&c<1300)c-=1200;else if(c>1800&&c<2000)c-=1902;
  if(Math.abs(c)>250){let bi=-1,bc=1e9;E.OPEN.forEach((f0,i)=>{let d=1200*Math.log2(p.f/f0);if(d>1100&&d<1300)d-=1200;if(Math.abs(d)<Math.abs(bc)){bc=d;bi=i}});
   if(bi!==cur&&Math.abs(bc)<70){if(bi===wrongS)wrongN++;else{wrongS=bi;wrongN=1}if(wrongN>=3){hist=[];sm=null;sayOnce("w"+bi,"🙈");sign("🙈");
     /* he plucked another string: flash that string's dot */const d=st.querySelector(`[data-s="${bi}"]`);d&&(d.classList.remove("wrong"),void d.offsetWidth,d.classList.add("wrong"))}lastGood=now;return}}
  wrongN=0;hist.push(c);if(hist.length>5)hist.shift();const m=median(hist);sm=sm==null?m:sm+(Math.abs(m-sm)>15?0.6:0.3)*(m-sm);lastGood=now;if(hist.length<3)return;
  const a=Math.abs(sm);
  /* in tune = held inside the green zone for half a second (a slightly wider zone once inside, so it doesn't flicker) */
  if(a<=(okT?8:5)){if(!okT)okT=now;sayOnce("ok","🎯");sign("🎯");setTurn(null,"");ref=null;if(now-okT>=0.5)tuned();return}
  okT=0;const n=sm<0?-1:1;if(n!==need){need=n;flipped=false;mark=""}
  if(sm>110){sayOnce("tight","✋");sign("✋");showTurn(1);vsay("stopp",()=>{K.tone(196,0,0.25,0.12,"square");quiet(0.3)},6);ref=null;return}
  sayOnce(n<0?"low":"high",n<0?"⬆️":"⬇️");sign("");showTurn(n);vsay(n<0?"upp":"nidur",null,12);
  if(ref==null){ref=a;refT=now;refSign=Math.sign(sm)}
  else if(now-refT>0.7){if(Math.sign(sm)!==refSign&&a>5){/* went past the note: turn back a little */need=-need;flipped=false;showTurn(need);setTurn(turn,"flip");blip(false);ref=a;refT=now;refSign=Math.sign(sm)}
   else if(a<ref-8){/* right way: remember which way works on this side of his guitar */const t=turn,dirT=need<0?t:other(t);if(dirT)S.tdir[head()+side()]=dirT,K.save();flipped=false;setTurn(t,"ok");blip(true);ref=a;refT=now}
   else if(a>ref+10){/* worse: show the other way (once; give him 3 s to change hands before flipping again) */if(now-flipT>3){flipT=now;flipped=!flipped;showTurn(need);setTurn(turn,"flip")}blip(false);vsay("hinn",null,8);ref=a;refT=now}}}
 const paint=()=>{if(!alive())return;const v=sm==null||cele?0:Math.sign(sm)*Math.min(1,Math.sqrt(Math.abs(sm)/100));pos+=(v-pos)*0.25;const b=q("#ktb");if(b)b.style.top=(50-40*pos)+"%";
  const m=q("#ktm");m&&m.classList.toggle("near",sm!=null&&Math.abs(sm)<=7);const h=q(".kstr-on");h&&h.classList.toggle("buzz",sm!=null&&E.now()-lastGood<0.3);raf=requestAnimationFrame(paint)};
 select(0);{const c=document.getElementById("cnt");if(c)c.style.visibility="hidden"}
 P.btn("▶",async()=>{const ok=await K.startMic();if(!alive())return;
  if(!ok){P.say("🎙❌");P.btn("✓",()=>{if(!cele)tuned()});return}
  live=true;P.btn("");const off=L.on_("pitch",onPitch);P.setUn(()=>{off();cancelAnimationFrame(raf)});paint();select(cur)});
 P.altBtn("⏭",()=>{if(cele)return;const nx=[1,2,3,4,5].map(d=>(cur+d)%6).find(i=>!done.has(i));if(nx===undefined)allDone();else select(nx)})}

/* ---------- the guitar map: tap anywhere to hear and name it; or play and see where it is ---------- */
function mapPage(view,back){const X0=46,FW=56,FR=5;let sel=null,heard=null,off=null,hist=[];
 const fx=f=>f===0?X0-22:X0+FW*(f-0.5);
 const svg=()=>{let s=`<svg viewBox="0 0 ${X0+FW*FR+14} 210" class="neck gmap"><rect x="${X0}" y="10" width="${FW*FR+8}" height="178" rx="8" fill="#8a5a36"/><rect x="${X0-5}" y="8" width="7" height="182" rx="3" fill="#f6ead8"/>`;
  for(let f=1;f<=FR;f++)s+=`<rect x="${X0+FW*f-2}" y="10" width="4" height="178" fill="#d9c7a8"/><text x="${fx(f)}" y="204" class="fn">${f}</text>`;
  [3,5].forEach(f=>s+=`<circle cx="${fx(f)}" cy="99" r="6" fill="#0002"/>`);
  STR.forEach((st,i)=>{s+=`<line x1="${X0-4}" x2="${X0+FW*FR+8}" y1="${sy(i)}" y2="${sy(i)}" stroke="#efe6d6" stroke-width="${5.2-i*0.7}" stroke-linecap="round"/><circle cx="18" cy="${sy(i)}" r="12" fill="${st.col}"/><text x="18" y="${sy(i)+5.5}" class="sn">${st.n}</text>`});
  const dot=(si,f,cls)=>`<g class="${cls}"><circle cx="${fx(f)}" cy="${sy(si)}" r="14" fill="${STR[si].col}" stroke="#fff" stroke-width="3"/><text x="${fx(f)}" y="${sy(si)+5}" class="fg" style="font-size:12px">${nameOf(OPEN_MIDI[si]+f)}</text></g>`;
  if(heard!=null)for(let si=0;si<6;si++)for(let f=0;f<=FR;f++)if(OPEN_MIDI[si]+f===heard)s+=dot(si,f,"pulse");
  if(sel)s+=dot(sel[0],sel[1],"");return s+"</svg>"};
 const info=()=>{if(!sel&&heard==null)return`<p class="gi mute">👆 🎵</p>`;
  if(heard!=null&&!sel)return`<p class="gi"><b class="gnote">${nameOf(heard)}</b> 🎸</p>`;
  const [si,f]=sel;return`<p class="gi"><b class="gnote" style="color:${STR[si].col}">${nameOf(OPEN_MIDI[si]+f)}</b>${f===0?"🖐️ 0":`☝️ ${Math.min(f,4)}`}</p>`};
 const draw=()=>{view.querySelector("#gm").innerHTML=svg();view.querySelector("#gin").innerHTML=info()};
 view.innerHTML=`<header class="top"><button class="pill btn" id="bk" aria-label="Heim">🏠</button><span class="pill">🗺️</span></header>
  <div class="hero small">${K.PL()}<div class="bubble">👆 👂</div></div><div id="stage"><div id="gm"></div></div><div id="gin"></div>
  <div class="cta"><button class="ghost bigic" id="gl" aria-label="Hlusta">🎙</button></div>`;
 draw();view.querySelector("#bk").onclick=back;
 view.querySelector("#gm").onclick=ev=>{const sv=view.querySelector("#gm svg");if(!sv)return;const p=svgPt(sv,ev),si=strOfY(p.y),f=p.x<X0?0:Math.max(1,Math.min(FR,Math.ceil((p.x-X0)/FW)));sel=[si,f];heard=null;K.pluckS(sfreq(si,f),0,1);K.deaf(1.1);draw()};
 view.querySelector("#gl").onclick=async()=>{const b=view.querySelector("#gl");if(off){off();off=null;b.textContent="🎙";b.classList.remove("on");return}
  if(!(await K.startMic())){b.textContent="🎙❌";return}b.textContent="👂 ■";b.classList.add("on");
  off=L.on_("pitch",p=>{if(!p||p.conf<0.9){hist=[];return}const m=Math.round(69+12*Math.log2(p.f/440));hist.push(m);if(hist.length>4)hist.shift();
   if(hist.length===4&&hist.every(x=>x===m)&&m!==heard&&m>=40&&m<=69){heard=m;sel=null;draw()}})};
 return()=>{off&&off();off=null}}

return{lesson,tuner,mapPage,headSVG}}})(window);
