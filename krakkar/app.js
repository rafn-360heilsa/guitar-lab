/* Gítarævintýrið: a first guitar game for a six-year-old. Icelandic, few words, lots of pictures.
   The mic listens for single plucked notes (same pitch tracker as the grown-up tuner). Without a mic every step has a "Búið" button. */
(()=>{
/* The phone can hold an old copy of one file and a new copy of another for a few minutes after an update (it happened on 5 Dec:
   new levels with an old app.js, and the first lesson did nothing). If the pieces don't match, reload once to fetch them all fresh. */
const NEED=12;if(!window.GKLearn||!window.GK||window.GK.V!==NEED){let tried=false;try{tried=sessionStorage.getItem("gkfix")==String(NEED);sessionStorage.setItem("gkfix",String(NEED))}catch(e){}
 if(!tried){location.replace(location.pathname+"?u="+Date.now()+location.hash);return}
 document.getElementById("view").innerHTML='<div style="padding:24px;text-align:center;font-weight:800"><p>Appið er að uppfæra sig. Lokaðu því alveg og opnaðu aftur eftir smástund.</p><button onclick="location.reload()" style="min-height:60px;padding:0 24px;border-radius:18px;background:#ff6b2c;color:#fff;font:inherit">↻ Reyna aftur</button></div>';return}
const E=window.GLE,L=window.GLL,{STR,NOTE,IS,TUNES,LEVELS,T}=window.GK,$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const KEY="gitarkrakkar1";let S={v:1,stars:{},stickers:[],days:{}};try{const l=JSON.parse(localStorage.getItem(KEY)||"null");if(l&&l.v===1)S=Object.assign(S,l)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const dstr=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),today=()=>dstr(new Date());
function streak(){let n=0;const d=new Date();if(!S.days[dstr(d)])d.setDate(d.getDate()-1);while(S.days[dstr(d)]){n++;d.setDate(d.getDate()-1)}return n}
/* Daily goal, weekly streak and day stickers (as in Yousician: a goal in minutes, a streak counted in weeks so one missed day doesn't break it).
   Minutes count only while a level is open and the app is in front. A week counts when the child played on at least 3 days. */
S.mins=S.mins||{};S.dstk=S.dstk||{};
const goalMin=()=>S.goal||5,minsToday=()=>Math.floor((S.mins[today()]||0)/60),goalMet=()=>(S.mins[today()]||0)>=goalMin()*60;
const monday=d=>{const x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const weekDays=w=>{let n=0;const d=new Date(w);for(let i=0;i<7;i++){if(S.days[dstr(d)])n++;d.setDate(d.getDate()+1)}return n};
function weekStreak(){const w=monday(new Date());let n=weekDays(w)>=3?1:0;w.setDate(w.getDate()-7);while(weekDays(w)>=3){n++;w.setDate(w.getDate()-7)}return n}
const DAYSTK=["🦒","🐼","🦁","🐸","🐙","🦄","🐝","🦋","🐢","🐬","🦜","🐨","🦔","🐞","🐧","🦩","🐿️","🦖","🐳","🦓"];
let newDay=false;
setInterval(()=>{if(document.hidden||document.body.className!=="play")return;const k=today();S.mins[k]=(S.mins[k]||0)+5;S.days[k]=S.days[k]||1;
 if(goalMet()&&!S.dstk[k]){S.dstk[k]=DAYSTK[Object.keys(S.dstk).length%DAYSTK.length];newDay=true}save()},5000);
const totalStars=()=>Object.values(S.stars).reduce((a,b)=>a+b,0);
/* "Gítarinn minn" lessons and the tuner are always open; the playing path opens one level at a time as before */
const isSide=l=>l.kind==="lesson"||l.kind==="tuner";
const open=i=>{const l=LEVELS[i];if(!l)return false;if(isSide(l)||l.free||S.stars[l.id]>0)return true;let j=i-1;while(j>=0&&isSide(LEVELS[j]))j--;return j<0||S.stars[LEVELS[j].id]>0};
const freqOf=n=>E.OPEN[NOTE[n][0]]*Math.pow(2,NOTE[n][1]/12);

/* ---------- sound ---------- */
/* the app's own sounds come back through the mic: attacks that fall inside these windows are ignored */
let deafs=[];const deaf=s=>{const n=E.now();deafs.push([n-0.05,n+s+0.12]);if(deafs.length>6)deafs.shift()},deafAt=t=>deafs.some(d=>t>=d[0]&&t<=d[1]);
function beep(f,t0,dur,vol,type){const c=E.ac(),o=c.createOscillator(),g=c.createGain(),t=c.currentTime+(t0||0);o.type=type||"sine";o.frequency.value=f;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol||0.2,t+0.008);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);o.connect(g).connect(c.destination);o.start(t);o.stop(t+dur+0.03)}
const ding=()=>{beep(1568,0,0.12,0.16);beep(2093,0.09,0.2,0.16);deaf(0.32)};
const oops=()=>{beep(233,0,0.16,0.1,"triangle");beep(196,0.12,0.2,0.1,"triangle");deaf(0.4)};
const fanfare=()=>{[523,659,784,1047,1319].forEach((f,i)=>beep(f,i*0.11,0.35,0.18,"triangle"));deaf(1)};
const pluckS=(f,t0,dur)=>{beep(f,t0,Math.max(0.25,dur),0.26,"triangle");beep(f*2,t0,Math.max(0.2,dur*0.6),0.06)};
const click=(t0,acc)=>beep(1900,t0,0.035,acc?0.32:0.22);

/* ---------- microphone ---------- */
let mic=false,noMic=!(L&&L.supported&&L.supported());
async function startMic(){E.ac();if(noMic)return false;if(mic&&L.on&&L.health==="ok")return true;try{await L.ensure();L.soft=true;mic=true;return true}catch(e){if(!mic)noMic=true;return false}}
/* Same as the grown-up app: when the phone sleeps iOS can stop the mic. Say so plainly, and one tap brings it back (no new permission prompt unless iOS ended it). */
function micWarn(h){let b=document.getElementById("micwarn");const bad=L&&L.wanted&&(h==="needtap"||h==="stalled"||h==="silent");
 if(!bad){if(b)b.remove();return}
 if(!b){b=document.createElement("button");b.id="micwarn";b.type="button";b.style.cssText="position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:60;min-height:56px;background:var(--hot);color:#fff;border:0;border-radius:16px;font-weight:800;font-size:18px;box-shadow:0 6px 20px rgba(0,0,0,.3)";
  b.onclick=async()=>{b.textContent="Kveiki á hljóðnemanum…";try{await L.restart();micWarn(L.health)}catch(e){b.textContent="Náði ekki í hljóðnemann. Leyfðu hann í Stillingum og ýttu aftur."}};document.body.appendChild(b)}
 b.textContent=h==="stalled"?"🎙 Tengi hljóðnemann aftur… (ýttu til að hjálpa)":"🎙 Hljóðneminn datt út. Ýttu hér til að kveikja á honum aftur."}
if(L&&L.on_)L.on_("health",micWarn);
const micReady=startMic;
/* Which note was just plucked? The checking lives in live.js (PluckDet): the note's harmonics must jump at the attack,
   explain most of the new sound, still be there a third of a second later, and be thin steady lines.
   Talking, bumps, music and background noise fail that. cands: frequencies; onPluck(index, info). */
function hear(cands,onPluck){const pd=new L.PluckDet(cands);const un=[L.on_("onset",o=>pd.trigger(o.t)),L.on_("weak",o=>pd.trigger(o.t))];
 const iv=setInterval(()=>{if(!L.on)return;let rs=[];try{rs=pd.tick(L.clock(),L.spec)}catch(e){return}rs.forEach(r=>{if(!deafAt(r.t0))onPluck(r.i,r)})},40);
 return()=>{clearInterval(iv);un.forEach(f=>f())}}

/* ---------- pictures ---------- */
const PLOKKI=`<svg viewBox="0 0 120 130" class="plokki" aria-hidden="true"><ellipse cx="60" cy="122" rx="30" ry="5" fill="#0002"/><path d="M38 118l-8 6h14zM78 118l-6 6h16z" fill="#ff8a1f"/><ellipse cx="60" cy="78" rx="34" ry="42" fill="#1d1d2b"/><ellipse cx="60" cy="88" rx="22" ry="30" fill="#fff"/><circle cx="60" cy="38" r="26" fill="#1d1d2b"/><ellipse cx="50" cy="40" rx="13" ry="15" fill="#fff"/><ellipse cx="72" cy="40" rx="11" ry="14" fill="#fff"/><circle cx="52" cy="38" r="4.5" fill="#1d1d2b"/><circle cx="70" cy="38" r="4" fill="#1d1d2b"/><circle cx="53.5" cy="36.5" r="1.5" fill="#fff"/><circle cx="71.2" cy="36.8" r="1.3" fill="#fff"/><path d="M54 50q24 -9 38 6q-15 15 -38 7z" fill="#ff6b2c"/><path d="M54 50q7 -3 13 -3l-1 18q-7 0 -12 -2z" fill="#35507a"/><path d="M68 47q4 8 -1 18" stroke="#ffd43b" stroke-width="3.5" fill="none"/><path d="M78 48q4 7 0 14" stroke="#c2410c" stroke-width="2.5" fill="none"/><path d="M26 70q-12 14 -4 30q8 -8 10 -22z" fill="#1d1d2b" class="wing"/><path d="M94 70q12 14 4 30q-8 -8 -10 -22z" fill="#1d1d2b"/></svg>`;
/* Plokki's clothes: surprises that turn up as the stars add up (never shown as a price: research on rewards, see the research file) */
const FIT=[{id:"trefill",n:"trefil",at:4,svg:`<path d="M38 60q22 12 44 0l2 9q-24 13 -48 0z" fill="#e5484d"/><path d="M72 66l4 24l-10 -2l-2 -20z" fill="#c9353a"/>`},
 {id:"hufa",n:"húfu",at:10,svg:`<path d="M36 26q24 -30 48 0z" fill="#3e7bfa"/><rect x="33" y="22" width="54" height="9" rx="4.5" fill="#fff"/><circle cx="60" cy="4" r="6" fill="#fff"/>`},
 {id:"gleraugu",n:"sólgleraugu",at:18,svg:`<rect x="40" y="31" width="19" height="13" rx="5" fill="#1d1d2b"/><rect x="63" y="31" width="18" height="13" rx="5" fill="#1d1d2b"/><path d="M59 36h4M40 35l-6 -3M81 35l6 -3" stroke="#1d1d2b" stroke-width="3"/>`},
 {id:"heyrnartol",n:"heyrnartól",at:27,svg:`<path d="M34 40q0 -32 26 -32q26 0 26 32" stroke="#ff6b2c" stroke-width="5" fill="none"/><rect x="28" y="32" width="11" height="20" rx="5" fill="#ff6b2c"/><rect x="81" y="32" width="11" height="20" rx="5" fill="#ff6b2c"/>`},
 {id:"vikingur",n:"víkingahjálm",at:38,svg:`<path d="M36 28q24 -28 48 0z" fill="#9aa7b8"/><rect x="34" y="24" width="52" height="7" rx="3" fill="#5d6b82"/><path d="M38 24q-14 -6 -10 -22q4 10 14 14zM82 24q14 -6 10 -22q-4 10 -14 14z" fill="#fff8e1" stroke="#c9b68c" stroke-width="1.5"/>`},
 {id:"korona",n:"kórónu",at:50,svg:`<path d="M40 24l-2 -20l11 10l11 -14l11 14l11 -10l-2 20z" fill="#ffd43b" stroke="#e0a800" stroke-width="2"/><circle cx="60" cy="16" r="3" fill="#e5484d"/>`}];
S.fits=S.fits||[];
const PL=()=>{const f=FIT.find(x=>x.id===S.fit);return f?PLOKKI.replace("</svg>",f.svg+"</svg>"):PLOKKI};
const newFit=()=>{const t=totalStars(),f=FIT.find(x=>t>=x.at&&!S.fits.includes(x.id));if(!f)return null;S.fits.push(f.id);S.fit=f.id;return f};
const X0=46,FW=72,Y0=24,DY=30,fx=f=>f===0?X0-18:X0+FW*(f-0.5),sy=i=>Y0+DY*i;
/* neck: thick string (6) on top, as the child sees it looking down. opt: {lit:[stringIdx], dot:[si,fret], num:true} */
function neckSVG(o){o=o||{};const lit=o.lit||[];/* 4 frets, or 5 when a note sits on fret 5 (A on string 1 in Jólasveinar) */
 const NF=Math.max(4,o.nf||0,...[o.dot||[0,0]].concat(o.dots||[]).map(d=>d[1]||0));let s=`<svg viewBox="0 0 ${350+FW*(NF-4)} 198" class="neck"><rect x="${X0}" y="10" width="${FW*NF+8}" height="178" rx="8" fill="#8a5a36"/><rect x="${X0-5}" y="8" width="7" height="182" rx="3" fill="#f6ead8"/>`;
 for(let f=1;f<=NF;f++)s+=`<rect x="${X0+FW*f-2}" y="10" width="4" height="178" fill="#d9c7a8"/><text x="${X0+FW*(f-0.5)}" y="197" class="fn">${f}</text>`;
 s+=`<circle cx="${X0+FW*2.5}" cy="99" r="6" fill="#0002"/>`;if(NF>=5)s+=`<circle cx="${X0+FW*4.5}" cy="99" r="6" fill="#0002"/>`;
 STR.forEach((st,i)=>{const on=lit.includes(i);s+=`<line data-str="${i}" x1="${X0-4}" x2="${X0+FW*NF+8}" y1="${sy(i)}" y2="${sy(i)}" stroke="${on?st.col:"#efe6d6"}" stroke-width="${(on?2:0)+5.2-i*0.7}" stroke-linecap="round" class="${on?"lit":""}"/><circle cx="18" cy="${sy(i)}" r="${on?14:12}" fill="${st.col}" class="${on?"pulse":""}" opacity="${lit.length&&!on?0.35:1}"/><text x="18" y="${sy(i)+5.5}" class="sn">${st.n}</text>`});
 (o.dots||[]).forEach(([si,fr])=>{if(fr>0)s+=`<circle cx="${fx(fr)}" cy="${sy(si)}" r="12" fill="${STR[si].col}" stroke="#fff" stroke-width="2"/><text x="${fx(fr)}" y="${sy(si)+5}" class="fg" style="font-size:14px">${fr}</text>`});
 if(o.dot){const [si,fr]=o.dot;if(fr>0)s+=`<circle cx="${fx(fr)}" cy="${sy(si)}" r="15" fill="${STR[si].col}" stroke="#fff" stroke-width="3" class="pulse"/><text x="${fx(fr)}" y="${sy(si)+6}" class="fg">${fr}</text>`;else s+=`<circle cx="${X0+FW*4-10}" cy="${sy(si)}" r="0"/>`}
 return s+"</svg>"}
function wiggle(el,si){const ln=el.querySelector(`[data-str="${si}"]`);if(!ln)return;ln.classList.remove("wig");void ln.getBoundingClientRect();ln.classList.add("wig")}
function confetti(){const c=document.createElement("div");c.className="confetti";const cols=STR.map(s=>s.col);for(let i=0;i<36;i++){const p=document.createElement("i");p.style.cssText=`left:${Math.random()*100}%;background:${cols[i%6]};animation-delay:${Math.random()*0.5}s;animation-duration:${1.6+Math.random()*1.2}s;transform:rotate(${Math.random()*360}deg)`;c.appendChild(p)}document.body.appendChild(c);setTimeout(()=>c.remove(),3200)}

const LRN=window.GKLearn({E,L,STR,esc,neckSVG,wiggle,confetti,ding,oops,pluckS,deaf,startMic,hear,PL,today,save,get S(){return S}});

/* ---------- map ---------- */
const view=$("#view");let stopLevel=null;
function home(){stopLevel&&stopLevel();stopLevel=null;document.body.className="map";const sk=streak(),cur=LEVELS.findIndex((l,i)=>!l.hide&&open(i)&&!S.stars[l.id]);
 view.innerHTML=`<header class="top"><span class="pill">⭐ ${totalStars()}</span>${(()=>{const ws=weekStreak();return ws?`<span class="pill">🔥 ${ws} ${ws===1?"vika":"vikur"}</span>`:sk?`<span class="pill">🔥 ${sk} ${sk===1?"dagur":"dagar"}</span>`:""})()}<button class="pill btn" id="bk">📒 ${S.stickers.length}</button></header>
 <div class="hero">${PL()}<div class="bubble">${goalMet()?"Markmiði dagsins náð! 🎯":totalStars()?"Hæ aftur! Spilum!":"Hæ! Ég heiti Plokki. Spilum á gítar!"}</div></div>
 <div class="goal"><div class="gl"><b>🎯 ${goalMet()?"Búið í dag!":`${minsToday()} af ${goalMin()} mín í dag`}</b>${S.dstk[today()]?`<span class="gs">${S.dstk[today()]}</span>`:""}</div><div class="gbar"><i style="width:${Math.min(100,Math.round(100*(S.mins[today()]||0)/(goalMin()*60)))}%"></i></div>
 <div class="wk">${(()=>{const d=monday(new Date()),t=today();return["M","Þ","M","F","F","L","S"].map(l=>{const k=dstr(d);d.setDate(d.getDate()+1);return`<span class="${S.days[k]?"on":""} ${k===t?"td":""}">${S.days[k]?(S.dstk[k]||"✓"):l}</span>`}).join("")})()}</div><p class="small">3 dagar í viku halda eldinum logandi 🔥</p></div>
 <div class="row2 side"><button class="ghost sidebtn ${S.tuneDay===today()?"":"hot"}" id="tn"><span>🎚️</span>${S.tuneDay===today()?"Stilltur í dag ✓":"Stilla gítarinn fyrst"}</button><button class="ghost sidebtn" id="gk"><span>🗺️</span>Gítarkortið</button></div>
 <div class="path">${LEVELS.map((l,i)=>{if(l.hide)return"";const o=open(i),st=S.stars[l.id]||0;return `${l.g?`<h2>${esc(l.g)}</h2>`:""}<button class="node ${o?"":"lock"} ${i===cur?"cur":""} ${st?"done":""}" data-i="${i}" style="--x:${[0,34,0,-34][i%4]}px" ${o?"":"disabled"} aria-label="${esc(l.t)}"><span class="ic">${o?l.ic:"🔒"}</span><span class="nm">${esc(l.t)}</span><span class="stars">${[1,2,3].map(k=>`<i class="${st>=k?"on":""}">★</i>`).join("")}</span></button>`}).join("")}</div>
 <p class="foot"><a href="#foreldrar">Fyrir foreldra</a></p>`;
 view.querySelectorAll(".node").forEach(b=>b.onclick=()=>{location.hash="bord-"+LEVELS[+b.dataset.i].id});$("#bk").onclick=()=>{location.hash="limmidar"};$("#tn").onclick=()=>{location.hash="bord-stilla"};$("#gk").onclick=()=>{location.hash="kort"};
 const c=view.querySelector(".node.cur");if(c)setTimeout(()=>c.scrollIntoView({block:"center",behavior:"smooth"}),150)}
function stickers(){document.body.className="map";view.innerHTML=`<header class="top"><button class="pill btn" id="bk">← Kort</button><span class="pill">📒 ${S.stickers.length} / ${LEVELS.length}</span></header><h1 class="ttl">Límmiðabókin mín</h1><div class="book">${LEVELS.map(l=>{const has=S.stickers.includes(l.id);return `<div class="stk ${has?"":"no"}"><span>${has?l.st[0]:"❔"}</span><small>${has?esc(l.st[1]):""}</small></div>`}).join("")}</div>
 ${S.fits.length?`<h2 class="ttl" style="margin-top:18px">Fötin hans Plokka</h2><div class="book">${[{id:"",n:"ekkert"},...FIT.filter(f=>S.fits.includes(f.id))].map(f=>`<button class="stk fit ${(S.fit||"")===f.id?"on":""}" data-f="${f.id}">${f.id?PLOKKI.replace("</svg>",f.svg+"</svg>"):PLOKKI}</button>`).join("")}</div>`:""}
 <h2 class="ttl" style="margin-top:18px">Dagsmiðar</h2><p class="small" style="text-align:center">Einn fyrir hvern dag sem markmiðinu er náð.</p><div class="book">${Object.entries(S.dstk).sort().map(([d,e])=>`<div class="stk"><span>${e}</span><small>${esc(d.slice(8)+"."+d.slice(5,7)+".")}</small></div>`).join("")||`<div class="stk no"><span>🎯</span><small>enginn enn</small></div>`}</div>`;$("#bk").onclick=()=>{location.hash=""};view.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{S.fit=b.dataset.f;save();stickers()})}

/* ---------- playing a level ---------- */
function play(i){const lv=LEVELS[i];if(!lv||!open(i)){location.hash="";return}stopLevel&&stopLevel();document.body.className="play";let un=null,alive=true,timers=[],raf=0;
 const after=(f,ms)=>timers.push(setTimeout(()=>{if(alive)f()},ms));
 stopLevel=()=>{alive=false;un&&un();un=null;timers.forEach(clearTimeout);cancelAnimationFrame(raf)};
 view.innerHTML=`<header class="top"><button class="pill btn" id="x" aria-label="Til baka">✕</button><div class="bar"><i id="pg"></i></div><span class="pill" id="cnt"></span><button class="pill btn" id="re" aria-label="Byrja aftur">↻</button></header>
 <div class="hero small">${PL()}<div class="bubble" id="say"></div></div><div id="stage"></div><div id="ribbon"></div><div class="cta"><button class="big" id="go"></button><button class="ghost" id="alt" hidden></button></div>`;
 $("#x").onclick=()=>{location.hash=""};$("#re").onclick=()=>play(i);
 const say=(t,si)=>{$("#say").innerHTML=(si!=null?`<span class="chip" style="--c:${STR[si].col}">${STR[si].n}</span>`:"")+esc(t)},stage=$("#stage"),go=$("#go"),alt=$("#alt"),prog=(a,b)=>{$("#pg").style.width=Math.round(100*a/b)+"%";$("#cnt").textContent=a+"/"+b};
 const btn=(t,f,cls)=>{go.textContent=t;go.onclick=f;go.className="big "+(cls||"");go.hidden=!t},altBtn=(t,f)=>{alt.textContent=t||"";alt.onclick=f||null;alt.hidden=!t};
 const good=()=>{ding();const p=view.querySelector(".plokki");p&&(p.classList.remove("hop"),void p.getBoundingClientRect(),p.classList.add("hop"))};
 function finish(stars,note,rp){stopLevel();stopLevel=null;const first=!S.stars[lv.id];S.stars[lv.id]=Math.max(S.stars[lv.id]||0,stars);const newSt=!S.stickers.includes(lv.id);if(newSt)S.stickers.push(lv.id);S.days[today()]=(S.days[today()]||0)+1;const fit=newFit();save();fanfare();confetti();
  const nx=LEVELS[i+1]&&!LEVELS[i+1].hide&&!lv.hide?LEVELS[i+1]:null,enough=goalMet(),dayNew=newDay&&S.dstk[today()];newDay=false;
  view.innerHTML=`<div class="win"><div class="winstars">${[1,2,3].map(k=>`<i class="${stars>=k?"on":""}" style="animation-delay:${k*0.25}s">★</i>`).join("")}</div><h1>${stars===3?"Frábært!":stars===2?"Vel gert!":"Flott!"}</h1>${newSt?`<div class="newst"><span>${lv.st[0]}</span><small>Nýr límmiði: ${esc(lv.st[1])}</small></div>`:""}
  ${fit?`<div class="newst"><span>🎁</span><small>Óvænt! Plokki fékk ${esc(fit.n)}</small></div>`:""}${dayNew?`<div class="newst"><span>${dayNew}</span><small>Dagsmiði! Markmiði dagsins náð 🎯</small></div>`:""}${PL()}<p class="winmsg">${enough?"Markmiði dagsins náð! 🌙 Þú mátt spila meira eða halda áfram á morgun.":note||""}</p>${rp||""}
  <div class="cta">${enough||!nx?`<button class="big" id="hm">Kort</button><button class="ghost" id="ag">↻ Aftur</button>${nx?`<button class="ghost" id="nx">Spila meira →</button>`:""}`
   :stars<3?`<button class="big" id="ag">↻ Aftur: náðu ★★★</button><button class="ghost" id="nx">Áfram →</button>`:`<button class="big" id="nx">Áfram →</button><button class="ghost" id="ag">↻ Aftur</button>`}
   <div class="row2">${i>0&&!lv.hide?`<button class="ghost" id="pv">← Fyrra borð</button>`:""}${enough||!nx?"":`<button class="ghost" id="hm">Kort</button>`}</div></div></div>`;
  const q=id=>view.querySelector("#"+id);q("nx")&&(q("nx").onclick=()=>{location.hash="bord-"+nx.id});q("hm")&&(q("hm").onclick=()=>{location.hash=""});q("ag").onclick=()=>{scrollTo(0,0);play(i)};q("pv")&&(q("pv").onclick=()=>{location.hash="bord-"+LEVELS[i-1].id})}
 /* the honest part: what the mic actually heard, in few words, with pictures */
 const PARENT=`<details class="foreldri"><summary>Fyrir foreldra: hvað heyrir appið?</summary><p>Hljóðneminn heyrir hvaða nóta kom og hvenær. Hann sér ekki fingurna og heyrir ekki hvort strengurinn suðaði. Ef barnið spilaði rétt en ekkert gerðist var nótan of lág: færið símann nær gítarnum.</p></details>`;
 const NOMIC=`<div class="rep"><p>Enginn hljóðnemi, svo ekkert var mælt. Ýtt var á „Búið“.</p></div>`;
 const starRule=(a,b)=>`<p class="rule">★★★ = ${a?`${a} villur eða færri`:"engin villa"} · ★★ = ${b} eða færri</p>`;
 function noteReport(steps,wrongAt,labelOf,a,b){const N=steps.length,first=wrongAt.filter(x=>!x).length,worst=wrongAt.reduce((m,x,j)=>x>wrongAt[m]?j:m,0);
  return`<div class="rep"><h2>Svona gekk</h2><div class="dots">${steps.map((x,j)=>`<span class="${wrongAt[j]?"so":"ok"}" style="--c:${x.c}" title="${esc(labelOf(j))}">${esc(x.t)}</span>`).join("")}</div>
  <p class="big1">✅ ${first} af ${N} í fyrstu tilraun</p>${first<N?`<p>🟡 ${N-first} ${N-first===1?"þurfti":"þurftu"} aðra tilraun. Erfiðast: <b>${esc(labelOf(worst))}</b></p>`:"<p>Allt rétt í fyrstu tilraun! 🎉</p>"}${starRule(a,b)}${PARENT}</div>`}
 const report=(steps,wrongAt,labelOf,a,b)=>mic?noteReport(steps,wrongAt,labelOf,a,b):NOMIC;
 const starsFor=(miss,a,b)=>miss<=a?3:miss<=b?2:1;

 /* any string, N times */
 function anyGame(){let n=0;const N=lv.n;stage.innerHTML=neckSVG();say(lv.say);prog(0,N);
  const hit=si=>{n++;prog(n,N);stage.innerHTML=neckSVG({lit:[si]});wiggle(stage,si);good();say(`Strengur ${STR[si].n}!`);if(n>=N)after(()=>finish(3),600)};
  btn("Byrja",async()=>{const ok=await startMic();if(!alive)return;if(ok){btn("");say(lv.say);un=hear(E.OPEN,si=>hit(si))}else{say("Plokkaðu streng og ýttu svo");btn("Búið ✓",()=>hit(Math.floor(Math.random()*6)))}})}

 /* pluck the string that is asked for */
 function stringGame(){let seq=lv.seq;if(!seq){seq=[];let prev=-1;for(let k=0;k<lv.n;k++){let s;do{s=lv.pool[Math.floor(Math.random()*lv.pool.length)]}while(s===prev&&lv.pool.length>1);seq.push(s);prev=s}}
  let k=0,miss=0,help=false;const N=seq.length,wrongAt=new Array(N).fill(0);
  const show=()=>{const si=seq[k];prog(k,N);stage.innerHTML=neckSVG(lv.show||help?{lit:[si]}:{});say(lv.show||help?(si===0&&lv.id==="thykkur"?"Þykkasti strengurinn":si===5&&lv.id==="thykkur"?"Þynnsti strengurinn":"Plokkaðu þennan"):"Hvar er hann?",si)};
  const right=()=>{wiggle(stage,seq[k]);good();k++;help=false;if(k>=N){prog(N,N);after(()=>finish(starsFor(miss,1,3),"",report(seq.map(si=>({c:STR[si].col,t:STR[si].n})),wrongAt,j=>"strengur "+STR[seq[j]].n,1,3)),500)}else after(show,450)};
  const wrong=si=>{miss++;wrongAt[k]++;oops();help=true;say(`Úps! Þetta var ${STR[si].n}. Reyndu`,seq[k]);stage.innerHTML=neckSVG({lit:[seq[k]]});stage.classList.remove("shake");void stage.offsetWidth;stage.classList.add("shake")};
  stage.innerHTML=neckSVG();say(lv.say);prog(0,N);
  btn("Byrja",async()=>{const ok=await startMic();if(!alive)return;show();if(ok){btn("");un=hear(E.OPEN,si=>{if(si===seq[k])right();else wrong(si)})}else btn("Búið ✓",right)})}

 /* pluck on the beat */
 function beatGame(){const N=lv.beats,dt=60/lv.bpm,si=lv.si;let t0=0,hits=new Array(N).fill(false),offs=new Array(N).fill(null),started=false;
  const stones=()=>`<div class="stones">${hits.map((h,j)=>`<i data-b="${j}" class="${h?"hit":""}"></i>`).join("")}</div>`;
  stage.innerHTML=neckSVG({lit:[si]})+stones();say(lv.say);prog(0,N);
  const tap=t=>{if(!started)return;const j=Math.round((t-t0)/dt);if(j<0||j>=N||hits[j])return;if(Math.abs(t-(t0+j*dt))>Math.min(0.2,dt*0.34))return;hits[j]=true;offs[j]=t-(t0+j*dt);const el=stage.querySelector(`[data-b="${j}"]`);el&&el.classList.add("hit");wiggle(stage,si);prog(hits.filter(Boolean).length,N)};
  const beatReport=h=>{const o=offs.filter(x=>x!=null),m=median(o);
   return`<div class="rep"><h2>Svona gekk</h2><div class="stones">${hits.map(x=>`<i class="${x?"hit":""}"></i>`).join("")}</div><p class="big1">🟢 ${h} af ${N} í takt</p>
   ${h<N?`<p>⚪ ${N-h} ${N-h===1?"steinn":"steinar"} án plokks${mic?" (eða of langt frá taktinum)":""}.</p>`:""}${mic&&o.length>=4&&Math.abs(m)>0.08?`<p>Þú varst oftast aðeins ${m<0?"<b>á undan</b> taktinum. Bíddu eftir smellinum.":"<b>á eftir</b> taktinum. Hlustaðu á smellinn."}</p>`:""}
   <p class="rule">★★★ = 8 af hverjum 10 · ★★ = helmingur</p>${mic?PARENT:`<p class="rule">Enginn hljóðnemi: smellirnir á trommuna voru taldir.</p>`}</div>`};
  btn("Byrja",async()=>{const ok=await startMic();if(!alive)return;const c=E.ac();t0=c.currentTime+0.5+4*dt;for(let b=-4;b<N;b++)click(0.5+(b+4)*dt,b<0||b%4===0);started=true;
   if(ok){btn("");un=hear(E.OPEN,(i,r)=>tap(r.t0-(S.lat!=null?S.lat:0.03)))}else{say("Smelltu í takt!");btn("🥁",()=>{},"drum");go.onpointerdown=()=>tap(E.now()-0.02)}
   let last=-9;const loop=()=>{if(!alive)return;const j=Math.floor((E.now()-t0)/dt+0.5);if(j!==last){last=j;if(j<0)say(String(j+5));else if(j===0)say("Nú!");stage.querySelectorAll(".stones i").forEach((el,q)=>el.classList.toggle("now",q===j));const p=view.querySelector(".plokki");if(p&&j>=0&&j<N){p.classList.remove("hop");void p.getBoundingClientRect();p.classList.add("hop")}}
    if(E.now()>t0+N*dt+0.3){const h=hits.filter(Boolean).length;finish(h>=N*0.8?3:h>=N*0.5?2:1,`${h} af ${N} í takt`,beatReport(h));return}raf=requestAnimationFrame(loop)};loop()})}

 /* songs like in Yousician: the notes slide along their string to the line. "Bíður" (the default) stops at each note
    until it's played; "Í takt" keeps going with the click and counts what landed in time. */
 function laneGame(tune){
  /* 🦜 Hermikráka (listen, then copy): Plokki plays four notes, then the child plays the same four. 🧠 Eftir minni (from memory):
     once a song has ★★, the notes lose their numbers (step 1), then disappear (step 2); a step-2 win on a later day = learned by heart */
  S.kmem=S.kmem||{};const km=S.kmem[lv.id]||{lv:0},canMem=(S.stars[lv.id]||0)>=2,memM=canMem&&!!S.kMemOn,mlv=memM?Math.min(2,(km.lv||0)+1):0,copyM=!memM&&!!S.kCopy;
  const T0=tune;let AU=null;if(copyM){const t2=[],a2=[];for(let i=0;i<T0.length;i+=4){const ch=T0.slice(i,i+4);ch.forEach(x=>{t2.push(x);a2.push(true)});ch.forEach(x=>{t2.push(x);a2.push(false)})}tune=t2;AU=a2}
  const isA=j=>auto||!!(AU&&AU[j]);
  const N=tune.length,set=[...new Set(tune.map(x=>x[0]))],strs=[...new Set(tune.map(x=>NOTE[x[0]][0]))].sort((a,b)=>a-b);
  const at=[];let acc=0;tune.forEach((x,j)=>{at.push(acc);acc+=x[1];if(AU&&AU[j]&&!AU[j+1])acc+=1});const total=acc;const kidJ=tune.map((_,j)=>j).filter(j=>!(AU&&AU[j])),KN=kidJ.length;
  let wait=S.laneWait!==false,beat=-4,last=0,running=false,k=0,miss=0,combo=0,best=0,wrongAt=new Array(N).fill(0),hitAt=new Array(N).fill(null),lastClick=-99,auto=false,live=false;
  const bpm=()=>lv.bpm*(wait?0.85:1),PX=78,PH=56,H=strs.length*44+16;
  const lane=()=>`<div class="klane" style="height:${H}px"><div class="ktr" id="ktr">${strs.map((si,r)=>`<div class="kstr" style="top:${22+r*44}px;--c:${STR[si].col}"></div>`).join("")}${tune.map((x,j)=>{const [si,f]=NOTE[x[0]];return`<span class="kn ${AU&&AU[j]?"au":""} ${mlv>=2?"mh":""}" data-n="${j}" style="left:${at[j]*PX}px;top:${22+strs.indexOf(si)*44}px;--c:${STR[si].col};width:${Math.max(40,x[1]*PX-6)}px"><b>${AU&&AU[j]?"👂":mlv?"":f}</b></span>`}).join("")}</div><div class="kph"></div><div class="kcnt" id="kcnt"></div></div>`;
  const draw=()=>{const tr=$("#ktr");if(tr)tr.style.transform=`translateX(${PH-beat*PX}px)`};
  const nf=Math.max(...tune.map(x=>NOTE[x[0]][1])),showNeck=()=>{const j=Math.min(k,N-1),[s,f]=NOTE[tune[j][0]];stage.innerHTML=mlv>=2?neckSVG({nf}):mlv===1?neckSVG({lit:[s],nf}):neckSVG({lit:[s],dot:[s,f],nf})};
  const pill=()=>{$("#cnt").textContent=combo>=3?`🔥 ${combo}`:`${k}/${N}`};
  const markN=(j,cls)=>{const n=view.querySelector(`[data-n="${j}"]`);if(n){n.classList.remove("hit","late","so");n.classList.add(cls)}};
  function hit(j,cls){hitAt[j]=beat;markN(j,cls||"hit");wiggle(stage,NOTE[tune[j][0]][0]);if(!isA(j)){if(!wrongAt[j]){combo++;best=Math.max(best,combo)}else combo=0}k=j+1;prog(k,N);pill();
   const p=view.querySelector(".plokki");p&&(p.classList.remove("hop"),void p.getBoundingClientRect(),p.classList.add("hop"));if(combo&&combo%5===0)say(`${combo} í röð! 🔥`);if(k<N)showNeck()}
  function wrongNote(){miss++;if(k<N)wrongAt[k]++;combo=0;pill();stage.classList.remove("shake");void stage.offsetWidth;stage.classList.add("shake")}
  function loop(){if(!alive||!running)return;const now=E.now(),dt=Math.min(0.1,now-last);last=now;let nb=beat+dt*bpm()/60;
   if(wait&&k<N&&nb>=at[k]&&!isA(k)){nb=at[k];$("#kcnt").textContent=""}/* stop at the note until it's played */
   {/* timed: a note not played by half a beat after its time is missed; Plokki's own notes play themselves */while(k<N&&nb>at[k]+0.5&&(isA(k)||!wait)){if(isA(k)){pluckS(freqOf(tune[k][0]),0,tune[k][1]*60/bpm()*0.9);deaf(tune[k][1]*60/bpm());hit(k)}else{wrongAt[k]++;markN(k,"so");combo=0;k++;prog(k,N);pill();if(k<N)showNeck()}}}
   if(k<N&&isA(k)&&nb>=at[k]){if(AU&&!auto&&(k===0||!AU[k-1]))say("Hlustaðu 👂");if(AU&&!auto&&AU[k]&&!AU[k+1])after(()=>{if(running)say("Nú þú! 🎸")},Math.max(200,tune[k][1]*60/bpm()*900));pluckS(freqOf(tune[k][0]),0,tune[k][1]*60/bpm()*0.9);deaf(tune[k][1]*60/bpm()+0.1);hit(k)}
   const fb=Math.floor(nb);if(fb!==lastClick&&(nb>beat||beat<0)){lastClick=fb;if(!auto&&(fb<0||!wait||k>=N||nb<at[k])){click(0,((fb%4)+4)%4===0);deaf(0.06)}if(fb<0)$("#kcnt").textContent=String(fb+5);else if(fb===0)$("#kcnt").textContent=""}
   beat=nb;draw();
   if(k>=N&&beat>total+0.5){running=false;un&&un();un=null;if(auto){intro();return}end();return}
   raf=requestAnimationFrame(loop)}
  function end(){const first=kidJ.filter(j=>!wrongAt[j]).length;const stars=wait?starsFor(miss,2,6):first>=KN*0.9?3:first>=KN*0.7?2:1;
   let memNote="";if(memM&&live){const d=today();if(stars>=2){if(mlv===1){km.lv=1;memNote="🧠 Næst: nóturnar hverfa alveg!"}else if(!km.first){km.lv=2;km.first=d;memNote="🧠 Eftir minni! Prófaðu aftur á morgun 🌙"}else if(d>km.first&&!km.learned){km.learned=d;memNote="🧠 Þú kannt lagið utanað! 🏆"}else memNote=km.learned?"🧠 Enn í minninu! 🏆":"🧠 Eftir minni! Prófaðu aftur á morgun 🌙"}else memNote="🧠 Næstum! Reyndu aftur.";S.kmem[lv.id]=km;save()}
   const rp=live?`<div class="rep"><h2>Svona gekk</h2>${memNote?`<p class="big1">${memNote}</p>`:""}<div class="dots">${kidJ.map(j=>{const [s,f]=NOTE[tune[j][0]];return`<span class="${wrongAt[j]?"so":"ok"}" style="--c:${STR[s].col}">${f}</span>`}).join("")}</div>
    <p class="big1">✅ ${first} af ${KN} ${wait?"í fyrstu tilraun":"í takt"}</p>${best>=3?`<p>🔥 Lengst í röð: <b>${best}</b></p>`:""}${first<KN?`<p>🟡 ${wait?"Erfiðast":"Oftast misst"}: <b>${esc((()=>{const w=wrongAt.reduce((m,x,j)=>x>wrongAt[m]?j:m,0),[s,f]=NOTE[tune[w][0]];return f?`strengur ${STR[s].n}, band ${f}`:`opinn strengur ${STR[s].n}`})())}</b></p>`:""}
    <p class="rule">${wait?"★★★ = 2 villur eða færri · ★★ = 6 eða færri":"★★★ = 9 af 10 í takt · ★★ = 7 af 10"}</p></div>`:`<div class="rep"><p>Enginn hljóðnemi, svo ekkert var mælt.</p></div>`;
   finish(stars,wait?"":"Í takt! 🐇",rp)}
  async function begin(){live=await startMic();if(!alive)return;auto=false;reset();running=true;last=E.now();altBtn("");modeBtn(false);extraBtns(false);
   if(live){btn("");un&&un();un=hear(set.map(freqOf),(j,r)=>{if(!running||k>=N||isA(k))return;const note=set[j];
     if(wait){if(beat<at[k]-2)return;if(note===tune[k][0])hit(k);else wrongNote();return}
     /* timed: the nearest note still to play, within a generous window for small hands */
     const b=beat-(E.now()-r.t0+(S.lat!=null?S.lat:0))*bpm()/60;let best=-1,bd=9;for(let q=k;q<Math.min(N,k+3);q++){const d=Math.abs(b-at[q]);if(d<bd){bd=d;best=q}}
     if(best>=0&&bd<=0.45&&tune[best][0]===note){for(let q=k;q<best;q++){wrongAt[q]++;markN(q,"so")}hit(best,bd<=0.25?"hit":"late")}else if(bd<=0.45)wrongNote()})}
   else btn("✓ Spilaði",()=>{if(k<N){if(wait||beat>=at[k]-1)hit(k)}});
   raf=requestAnimationFrame(loop)}
  function reset(){beat=-4;k=0;miss=0;combo=0;best=0;lastClick=-99;wrongAt.fill(0);hitAt.fill(null);stage.innerHTML="";$("#ribbon").innerHTML=lane();showNeck();draw();prog(0,N);pill()}
  const modeBtn=on=>{let m=$("#kmode");if(!on){m&&m.remove();return}if(!m){m=document.createElement("button");m.id="kmode";m.className="ghost";alt.after(m)}m.textContent=wait?"🐢 Bíður eftir þér (ýttu: Í takt)":"🐇 Í takt (ýttu: Bíður)";m.onclick=()=>{wait=!wait;S.laneWait=wait;save();modeBtn(true)}};
  const demo=()=>{E.ac();auto=true;reset();running=true;last=E.now();say("Hlustaðu 👂");btn("");altBtn("");modeBtn(false);extraBtns(false);raf=requestAnimationFrame(loop)};
  const extraBtns=on=>{let m=$("#kx");if(!on){m&&m.remove();return}if(!m){m=document.createElement("div");m.id="kx";m.className="row2";($("#kmode")||alt).after(m)}
   m.innerHTML=`<button class="ghost ${copyM?"on":""}" data-cp>🦜 Hermikráka</button>${canMem?`<button class="ghost ${memM?"on":""}" data-mm>🧠 Eftir minni</button>`:""}`;
   m.querySelector("[data-cp]").onclick=()=>{S.kCopy=!copyM;if(S.kCopy)S.kMemOn=false;save();play(i)};const mm=m.querySelector("[data-mm]");if(mm)mm.onclick=()=>{S.kMemOn=!memM;if(S.kMemOn)S.kCopy=false;save();play(i)}};
  function intro(){running=false;auto=false;reset();say(km.learned?`${lv.t} · 🧠 kann utanað`:memM?(mlv>=2?"Eftir minni: engar nótur! 🧠":"Eftir minni: nóturnar án talna 🧠"):copyM?"Plokki spilar fyrst, svo þú 🦜":lv.t);btn("Byrja",begin);altBtn("👂 Hlusta fyrst",demo);modeBtn(true);extraBtns(true)}
  const prevStop=stopLevel;stopLevel=()=>{running=false;const m=$("#kmode");m&&m.remove();const x=$("#kx");x&&x.remove();prevStop&&prevStop()};
  intro()}

 /* 🎉 Frjálst spil: a little band loops C–Am–F–G and every note the child knows fits over it. No stars, nothing counted against them. */
 function jamGame(){const CH=[["C",[261.63,329.63,392]],["Am",[220,261.63,329.63]],["F",[174.61,220,261.63]],["G",[196,246.94,293.66]]],known=Object.keys(NOTE);
  let tempo=S.kJamBpm||90,on=false,iv=0,nextT=0,bt=0,n=0,unH=null;const c=()=>E.ac();
  stage.innerHTML=neckSVG({lit:[0,1,2,3,4,5],dots:known.map(k=>NOTE[k])});$("#ribbon").innerHTML=`<div class="jbar">${CH.map((x,j)=>`<span data-jb="${j}">${x[0]}</span>`).join("")}</div>`;
  say("Spilaðu hvaða nótur sem er! 🎉");$("#cnt").textContent="🎵 0";$("#pg").style.width="0%";
  function sched(){const ctx=c();while(nextT<ctx.currentTime+0.15){const t=nextT-ctx.currentTime,b=Math.floor(bt/4)%CH.length,beatIn=bt%4,ch=CH[b];
    beep(beatIn%2?150:55,t,0.12,beatIn%2?0.12:0.45,"sine");beep(7000,t+30/tempo,0.02,0.03,"square");
    if(beatIn===0){beep(ch[1][0]/2,t,4*60/tempo*0.9,0.2,"triangle");ch[1].forEach(f=>beep(f,t,4*60/tempo*0.95,0.035,"sine"));const k=b;after(()=>{view.querySelectorAll("[data-jb]").forEach(x=>x.classList.toggle("on",+x.dataset.jb===k))},Math.max(0,t*1000))}
    else if(beatIn===2)beep(ch[1][0]/2,t,2*60/tempo*0.9,0.15,"triangle");
    nextT+=60/tempo;bt++}}
  async function start(){const live=await startMic();if(!alive)return;on=true;nextT=c().currentTime+0.1;bt=0;iv=setInterval(sched,40);sched();btn("■ Stopp",stop);
   if(live){unH&&unH();unH=hear(known.map(freqOf),(j)=>{if(!on)return;n++;wiggle(stage,NOTE[known[j]][0]);$("#cnt").textContent="🎵 "+n;const p=view.querySelector(".plokki");p&&(p.classList.remove("hop"),void p.getBoundingClientRect(),p.classList.add("hop"));
    if(n%25===0){say(`${n} nótur! 🎉`);confetti()}})}else say("Spilaðu með! (enginn hljóðnemi, svo ég tel ekki nóturnar)")}
  function stop(){on=false;clearInterval(iv);unH&&unH();unH=null;btn("▶ Spila aftur",start);say(n?`Þú spilaðir ${n} nótur! 🎉`:"Spilaðu hvaða nótur sem er! 🎉")}
  const tbtn=()=>altBtn(tempo<80?"🐢 Hægt (ýttu: hraðar)":tempo>100?"🐇 Hratt (ýttu: hægar)":"🚶 Miðlungs (ýttu: hraðar)",()=>{tempo=tempo<80?90:tempo<100?112:70;S.kJamBpm=tempo;save();tbtn()});
  btn("▶ Byrja",start);tbtn();
  const prevStop=stopLevel;stopLevel=()=>{on=false;clearInterval(iv);unH&&unH();unH=null;prevStop&&prevStop()}}

 /* notes one at a time: the game waits for the right note */
 function noteGame(tune,isSong){const N=tune.length,set=[...new Set(tune.map(x=>x[0]))];let k=0,miss=0,listening=false,wrongAt=new Array(N).fill(0);
  const ribbon=()=>{$("#ribbon").innerHTML=`<div class="rib">${tune.slice(k,k+7).map((x,j)=>{const [s,f]=NOTE[x[0]];return `<span class="nb ${j===0?"cur":""}" style="--c:${STR[s].col}">${f}<small>${IS[x[0]]}</small></span>`}).join("")}</div>`};
  const show=()=>{const [s,f]=NOTE[tune[k][0]];prog(k,N);stage.innerHTML=neckSVG({lit:[s],dot:[s,f]});ribbon();say(f===0?`Opinn strengur ${STR[s].n}`:`Fingur ${f} · band ${f} · strengur ${STR[s].n}`)};
  const right=()=>{wiggle(stage,NOTE[tune[k][0]][0]);if(isSong){pluckSilent()}else good();k++;if(k>=N){prog(N,N);$("#ribbon").innerHTML="";after(()=>finish(starsFor(miss,2,6),"",report(tune.map(x=>{const [s,f]=NOTE[x[0]];return{c:STR[s].col,t:String(f)}}),wrongAt,j=>{const [s,f]=NOTE[tune[j][0]];return f?`strengur ${STR[s].n}, band ${f}`:`opinn strengur ${STR[s].n}`},2,6)),500)}else show()};
  const pluckSilent=()=>{const p=view.querySelector(".plokki");p&&(p.classList.remove("hop"),void p.getBoundingClientRect(),p.classList.add("hop"))};
  const wrong=()=>{miss++;wrongAt[k]++;stage.classList.remove("shake");void stage.offsetWidth;stage.classList.add("shake")};
  const begin=async()=>{const ok=await startMic();if(!alive)return;listening=true;k=0;miss=0;wrongAt.fill(0);altBtn("");show();if(ok){btn("");un&&un();un=hear(set.map(freqOf),j=>{if(!listening)return;if(set[j]===tune[k][0])right();else wrong()})}else btn("Búið ✓",right)};
  const demo=()=>{E.ac();const bt=60/(lv.bpm||90);let t=0.15;listening=false;tune.forEach(x=>{pluckS(freqOf(x[0]),t,x[1]*bt*0.95);t+=x[1]*bt});deaf(t+0.3);say("Hlustaðu 👂");btn("");altBtn("");let q=0,acc=0.15;tune.forEach((x,j)=>{after(()=>{const [s,f]=NOTE[x[0]];stage.innerHTML=neckSVG({lit:[s],dot:[s,f]});$("#ribbon").innerHTML=`<div class="rib">${tune.slice(j,j+7).map((y,m)=>{const [s2,f2]=NOTE[y[0]];return `<span class="nb ${m===0?"cur":""}" style="--c:${STR[s2].col}">${f2}<small>${IS[y[0]]}</small></span>`}).join("")}</div>`},acc*1000);acc+=x[1]*bt});after(intro,(t+0.2)*1000)};
  const intro=()=>{k=0;stage.innerHTML=neckSVG();$("#ribbon").innerHTML="";ribbon();say(isSong?lv.t:lv.say);prog(0,N);btn("Byrja",begin);altBtn(isSong?"👂 Hlusta fyrst":"",isSong?demo:null)};
  intro()}

 const P={stage,say,btn,altBtn,prog,good,after,finish,alive:()=>alive,setUn:f=>{un&&un();un=f||null}};
 if(lv.kind==="lesson")LRN.lesson(lv,P);else if(lv.kind==="tuner")LRN.tuner(P);else if(lv.kind==="any")anyGame();else if(lv.kind==="strings")stringGame();else if(lv.kind==="beat")beatGame();else if(lv.kind==="notes")noteGame(T(lv.seq),false);else if(lv.kind==="jam")jamGame();else if(TUNES[lv.tune])laneGame(TUNES[lv.tune]);else{say("Þetta borð vantar. Farðu á kortið og reyndu aftur.");btn("Kort",()=>{location.hash=""})}}

/* ---------- tuner (for the parent) ---------- */
function tunerWidget(el,o){o=o||{};const NAMES=["E","A","D","G","H","E"],NUM=[6,5,4,3,2,1],FULL=["djúpa E","A","D","G","H","háa E"],OPEN=E.OPEN;
 el.innerHTML=`<div class="tuner"><div class="tstr">${NAMES.map((n,i)=>`<button data-s="${i}" aria-label="Strengur ${NUM[i]}"><b>${n}</b><small>${NUM[i]}</small></button>`).join("")}</div>
 <div class="tface"><div class="tnote" data-n>&nbsp;</div><div class="tcents"><b data-c>&nbsp;</b><small data-cu></small></div></div>
 <div class="gauge" aria-hidden="true"><div class="gz"></div>${[-40,-30,-20,-10,10,20,30,40].map(c=>`<i style="left:${50+c}%"></i>`).join("")}<b class="gc"></b><div class="needle" data-nd></div></div>
 <div class="row small mute" style="justify-content:space-between"><span>♭ of lágt</span><span data-hz></span><span>of hátt ♯</span></div>
 <div class="tmsg" data-m>Ýttu á byrja og plokkaðu einn streng</div><div class="small mute" data-sub style="text-align:center;min-height:1.4em">&nbsp;</div>
 <div class="row" style="margin-top:10px;${o.embed?"display:none":""}"><button class="pri" data-go style="min-height:52px;flex:1">🎙 Byrja</button></div>
 <p class="small mute" data-mode style="margin:8px 0 0;text-align:center">Tækið finnur strenginn sjálft. Ýttu á bókstaf til að halda einum streng.</p></div>`;
 const q=s=>el.querySelector(s),root=q(".tuner"),btns=[...el.querySelectorAll("[data-s]")],nd=q("[data-nd]");
 let un=[],lock=null,cur=-1,sm=0,h3=[],cand=-1,candN=0,lastGood=0,lastT=0,okT=0,isOk=false,tuned=new Set(),rmsH=[],pluckT=-9,pos=0,raf=0,on=false,shown=false;
 const mark=()=>btns.forEach((b,j)=>{b.classList.toggle("cur",j===cur);b.classList.toggle("done",tuned.has(j));b.classList.toggle("lock",j===lock)});
 const idleMsg=()=>!on?"Ýttu á byrja og plokkaðu einn streng":lock===null?"Plokkaðu streng":`Plokkaðu ${FULL[lock]} strenginn`;
 function idle(){cur=-1;h3=[];cand=-1;candN=0;okT=0;isOk=false;shown=false;root.classList.remove("tin","live");q("[data-n]").textContent=lock!==null?NAMES[lock]:"\u00a0";q("[data-c]").innerHTML="&nbsp;";q("[data-cu]").textContent="";q("[data-m]").textContent=idleMsg();q("[data-hz]").textContent="";mark()}
 btns.forEach((b,i)=>b.onclick=()=>{lock=lock===i?null:i;q("[data-mode]").textContent=lock===null?"Tækið finnur strenginn sjálft. Ýttu á bókstaf til að halda einum streng.":`Fastur á streng ${NUM[lock]}. Ýttu aftur til að losa.`;idle()});
 const cents=(f,i)=>1200*Math.log2(f/OPEN[i]);
 function place(f){if(lock!==null){let c=cents(f,lock);while(c>600)c-=1200;while(c<-600)c+=1200;return[lock,c]}
  let bi=0,bc=1e9;OPEN.forEach((_,i)=>{const c=cents(f,i);if(Math.abs(c)<Math.abs(bc)){bc=c;bi=i}});
  /* a ringing string can read as its own octave or twelfth once the fundamental fades: keep it on the string we were following */
  if(cur>=0&&bi!==cur&&E.now()-pluckT>0.35){for(const m of [2,3]){const c=1200*Math.log2(f/(OPEN[cur]*m));if(Math.abs(c-sm)<45)return[cur,c]}}
  if(Math.abs(bc)>120){for(let i=0;i<6;i++){const c=1200*Math.log2(f/(OPEN[i]*2));if(Math.abs(c)<45)return[i,c]}}
  return[bi,bc]}
 function onPitch(p){const now=E.now(),dt=Math.min(0.1,lastT?now-lastT:0.03);lastT=now;
  if(p){rmsH.push(p.rms);if(rmsH.length>12)rmsH.shift();if(rmsH.length>4&&p.rms>rmsH[rmsH.length-4]*1.6)pluckT=now}
  if(!p||p.conf<0.93){if(cur>=0&&now-lastGood>0.45)root.classList.remove("live");if(cur>=0&&now-lastGood>3){idle()}return}
  const [s,c]=place(p.f);
  if(s!==cur){if(s===cand&&Math.abs(c-h3[h3.length-1])<25)candN++;else{cand=s;candN=1}h3=[c];if(candN<2)return;cur=s;sm=c;h3=[c];okT=0;isOk=false;cand=-1;candN=0;mark()}
  else{cand=-1;candN=0;h3.push(c);if(h3.length>3)h3.shift();const m=median(h3),d=m-sm;sm+=(Math.abs(d)>12?0.6:0.3)*d}
  lastGood=now;shown=true;root.classList.add("live");
  isOk=Math.abs(sm)<=(isOk?6:4);okT=isOk?okT+dt:Math.max(0,okT-dt*2);
  if(okT>=0.4&&!tuned.has(cur)){tuned.add(cur);mark();try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}if(tuned.size===6&&o.onAll)o.onAll()}
  const r=Math.round(sm),nxt=[0,1,2,3,4,5].find(i=>!tuned.has(i));root.classList.toggle("tin",isOk);q("[data-n]").textContent=NAMES[cur];q("[data-c]").textContent=(r>0?"+":r<0?"−":"")+Math.abs(r);q("[data-cu]").textContent="sent";
  q("[data-m]").textContent=isOk?"Rétt stillt ✓":sm<0?(sm<-60?"Allt of lágt: herða meira":"Of lágt: herða"):(sm>60?"Allt of hátt: slaka meira":"Of hátt: slaka");
  q("[data-sub]").textContent=isOk&&tuned.has(cur)?(nxt===undefined?"Allir sex strengir eru rétt stilltir":`Næst: strengur ${NUM[nxt]}`):Math.abs(sm)>110&&lock===null?"Rangur strengur? Ýttu á bókstafinn hans.":"\u00a0";
  q("[data-hz]").textContent=`${p.f.toFixed(1)} Hz · á að vera ${OPEN[cur].toFixed(1)}`}
 const paint=()=>{if(!on)return;const tgt=shown&&cur>=0?Math.max(-50,Math.min(50,sm)):0;pos+=(tgt-pos)*0.3;nd.style.left=(50+pos)+"%";raf=requestAnimationFrame(paint)};
 const stop=()=>{if(!on)return;on=false;un.forEach(f=>f());un=[];cancelAnimationFrame(raf);q("[data-go]").textContent="🎙 Byrja";idle()};
 const begin=()=>{on=true;q("[data-go]").textContent="Stoppa";idle();un.push(L.on_("pitch",onPitch));paint()};
 q("[data-go]").onclick=async()=>{if(on){stop();return}if(!(await micReady()))return;begin()};
 if(L&&L.on){begin();if(L.health!=="ok")L.ensure().catch(()=>{})}
 return stop}


/* ---------- parents ---------- */
function parents(){stopLevel&&stopLevel();document.body.className="map";view.innerHTML=`<header class="top"><button class="pill btn" id="bk">← Kort</button></header><h1 class="ttl">Fyrir foreldra</h1>
 <div class="card"><h2>Stilla gítarinn</h2><p>Leikirnir hlusta á tóninn, svo gítarinn þarf að vera rétt stilltur. Stilltu hann áður en barnið byrjar.</p><div id="tw"></div></div>
 <div class="card"><h2>Markmið dagsins</h2><p>Mínútur sem barnið spilar á dag. Þegar markmiðinu er náð fær það dagsmiða. Eldurinn 🔥 telur vikur þar sem spilað var 3 daga eða fleiri, svo einn frídagur slekkur ekki á honum.</p><div class="row3">${[5,10,15].map(m=>`<button class="ghost ${goalMin()===m?"on":""}" data-g="${m}">${m} mín</button>`).join("")}</div></div>
 <div class="card"><h2>Tímastilling</h2><p>Síminn hljómar og heyrir aðeins seint. Þetta mælir seinkunina svo taktleikirnir dæmi rétt. Plokkaðu streng 1 á hverju klikki: 4 klikk til að telja inn, svo 8 til að spila með.</p><p class="small" id="lt">${S.lat!=null?`Mælt: ${Math.round(S.lat*1000)} ms`:"Ekki mælt enn (notar 30 ms)."}</p><button class="ghost" id="cal">Mæla seinkun</button></div>
 <div class="card"><h2>Svona lærir sex ára barn</h2><ul><li><b>Þumallinn, ekki nögl.</b> Börn á þessum aldri plokka með þumlinum; fingurnir hvíla fyrir neðan streng 1. Gítarnögl kemur seinna.</li><li><b>Sittu hjá barninu</b> fyrstu vikurnar og lestu fyrirmælin upphátt. Það skiptir mestu.</li><li><b>10 til 15 mínútur flesta daga</b> er betra en ein löng æfing.</li><li><b>Gítarinn:</b> 1/4 stærð með nælonstrengjum hentar flestum sex ára börnum.</li><li><b>Límmiðar hjálpa:</b> litlir límmiðar á hlið hálsins við bönd 1, 2 og 3 hjálpa barninu að finna staðinn.</li><li>Barnið getur stillt gítarinn sjálft með Plokka („Stilla gítarinn“ efst á kortinu). Hjálpaðu því að snúa skrúfunum fyrstu skiptin: lítið í einu.</li></ul></div>
 <div class="card"><h2>Góð ráð</h2><ul><li>Fimm mínútur á dag er nóg. Appið stingur upp á hléi eftir þrjú borð.</li><li>Sittu hjá barninu fyrstu skiptin og lestu fyrirmælin upphátt.</li><li>Síminn á að liggja nálægt gítarnum, um hálfan metra frá.</li><li>Tölurnar á myndinni: strengur 6 er þykkastur, strengur 1 þynnstur. Talan í punktinum er bæði band og fingur.</li><li>Ef hljóðneminn virkar ekki birtist hnappurinn „Búið“ og barnið ýtir sjálft þegar það hefur spilað.</li></ul></div>
 <div class="card"><h2>Byrja upp á nýtt</h2><p>Eyðir stjörnum og límmiðum á þessu tæki.</p><button class="ghost" id="rs">Eyða öllu</button></div>`;
 $("#bk").onclick=()=>{location.hash=""};const st=tunerWidget($("#tw"));stopLevel=st;
 view.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{S.goal=+b.dataset.g;save();parents()});
 $("#cal").onclick=async()=>{const lt=$("#lt"),cb=$("#cal");if(!(await startMic())){lt.textContent="Hljóðneminn er ekki í boði hér.";return}cb.disabled=true;
  const c=E.ac(),dt=0.75,t0=c.currentTime+1,got=[];for(let b=0;b<12;b++)click(t0-c.currentTime+b*dt,b<4);
  const off=hear(E.OPEN,(i,r)=>got.push(r.t0));const tk=setInterval(()=>{const b=Math.floor((E.now()-t0)/dt);lt.textContent=b<0?"Tilbúin…":b<4?`Telja inn: ${b+1}`:b<12?`Plokka! ${b-3} af 8`:"Reikna…"},80);
  await new Promise(r=>setTimeout(r,(t0-c.currentTime+12*dt+1)*1000));clearInterval(tk);off();cb.disabled=false;
  const offs=[];for(let b=4;b<12;b++){const ct=t0+b*dt;let bd=null;got.forEach(t=>{const d=t-ct;if(d>-0.25&&d<0.5&&(bd==null||Math.abs(d)<Math.abs(bd)))bd=d});if(bd!=null)offs.push(bd)}
  const so=offs.sort((a,b)=>a-b),n=so.length,m=so[n>>1],iqr=n?so[Math.floor(n*0.75)]-so[Math.floor(n*0.25)]:9;
  if(n>=5&&iqr<=0.08&&m>-0.05&&m<0.4){S.lat=Math.max(0,m);save();lt.textContent=`Mælt: ${Math.round(S.lat*1000)} ms ✓ Taktleikirnir nota þetta núna.`}
  else lt.textContent=n<5?`Heyrði bara ${n} af 8. Færðu símann nær og reyndu aftur.`:"Plokkin dreifðust of mikið til að mæla. Reyndu aftur, rólega á hverju klikki."};
 $("#rs").onclick=()=>{const b=$("#rs");if(b.dataset.sure){S={v:1,stars:{},stickers:[],days:{},mins:{},dstk:{},fits:[]};save();location.hash=""}else{b.dataset.sure=1;b.textContent="Ertu viss? Ýttu aftur"}}}

function route(){const h=decodeURIComponent(location.hash.slice(1));scrollTo(0,0);if(h.startsWith("bord-"))play(LEVELS.findIndex(l=>l.id===h.slice(5)));else if(h==="limmidar")stickers();else if(h==="foreldrar")parents();else if(h==="kort"){stopLevel&&stopLevel();document.body.className="map";stopLevel=LRN.mapPage(view,()=>{location.hash=""})}else home()}
addEventListener("hashchange",route);route();
window.GKT={get S(){return S},L,E,hear};
})();
