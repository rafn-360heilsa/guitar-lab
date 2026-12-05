{
const {CH,TIP,PAT,RUNGS,SONGS,LEVELS}=window.GL;const E=window.GLE;
const $=s=>document.querySelector(s),view=$("#view"),ctaBox=$("#cta"),ctaIn=$("#cta .in");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const r5=v=>Math.round(v/5)*5;
const GOAL=30,KEY="guitarlab5";

/* ---------- state + sync ---------- */
const fresh=()=>({v:5,ts:0,placed:false,rung:{},lv:{},chords:{},logs:[],days:{},sess:null,quiet:false,speak:true,guide:false});
let S=fresh();
function carry(o){if(!o||typeof o!=="object")return;["lat","strumLev"].forEach(k=>{if(typeof o[k]==="number")S[k]=o[k]});if(Array.isArray(o.logs))S.logs=o.logs.filter(l=>l&&typeof l.p==="string").slice(-500);if(o.speak===false)S.speak=false}
function adopt(o){if(o&&o.v===5){if((o.ts||0)>=(S.ts||0))S=Object.assign(fresh(),o);return true}carry(o);return false}
try{const l=JSON.parse(localStorage.getItem(KEY)||"null");if(l&&l.v===5)S=Object.assign(fresh(),l);else carry(JSON.parse(localStorage.getItem("guitarlab2")||"null"))}catch(e){}
let ref=null,tmr=null,busy=false,again=false;
function save(){S.ts=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}clearTimeout(tmr);tmr=setTimeout(push,900)}
async function push(){if(!ref){return hostedPush()}if(busy){again=true;return}busy=true;try{await ref.set({s:JSON.parse(JSON.stringify(S))})}catch(e){}busy=false;if(again){again=false;push()}}

/* ---------- progress model ---------- */
const best=p=>S.logs.filter(l=>l.p===p[0]+"|"+p[1]||l.p===p[1]+"|"+p[0]).reduce((m,l)=>Math.max(m,+l.n||0),0);
const song=id=>SONGS.find(s=>s.id===id);
const rung=id=>RUNGS.find(r=>r.id===id);
const nextRung=()=>RUNGS.find(r=>!S.rung[r.id]);
const lastRung=()=>{let l=null;for(const r of RUNGS){if(S.rung[r.id])l=r;else break}return l||RUNGS[0]};
const lvKey=(id,lvl)=>"song:"+id+":"+lvl;
const startBpm=(s,lvl)=>Math.max(40,r5(s.bpm*(lvl===1?0.75:lvl===2?0.65:0.6)));
const lvS=(key,def)=>S.lv[key]||(S.lv[key]={bpm:def,streak:0,fails:0,pass:false});
const lvPass=(id,lvl)=>!!(S.lv[lvKey(id,lvl)]&&S.lv[lvKey(id,lvl)].pass);
const songOpen=i=>i===0||lvPass(SONGS[i-1].id,2)||lvPass(SONGS[i-1].id,3);
const levelOpen=(s,lvl)=>lvl===1||(lvl===2?!!S.rung.r1:!!S.rung[s.need]);
const focusSong=()=>{let f=SONGS[0];SONGS.forEach((s,i)=>{if(songOpen(i))f=s});return f};
const songGoal=s=>{for(const l of [1,2,3])if(levelOpen(s,l)&&!lvPass(s.id,l))return l;return levelOpen(s,3)?3:levelOpen(s,2)?2:1};
const levelPats=(s,lvl,bars)=>{const one=b=>s.six?(b.length>1?"sixTwo":"sixWhole"):(b.length>1?"two":"whole");return bars.map(b=>PAT[lvl===1?one(b):lvl===2?(s.six?"sixTwo":"downs"):s.pat].c)};
const levelName=(s,lvl)=>lvl===3?PAT[s.pat].n:LEVELS[lvl].d;
function streak(){const d=S.days||{};let n=0;const t=new Date();for(;;){const k=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");if(d[k]){n++;t.setDate(t.getDate()-1)}else if(n===0&&k===today()){t.setDate(t.getDate()-1)}else break}return n}

/* ---------- pinned button ---------- */
function setCTA(label,fn,o){o=o||{};if(!label){ctaBox.classList.remove("show");ctaIn.innerHTML="";return}
 ctaIn.innerHTML=`<button class="pri ${o.cls||""}" data-main>${esc(label)}</button>${o.sec?`<div class="sec"><button class="link" data-sec>${esc(o.sec)}</button></div>`:""}${o.alt&&o.alt.length?`<div class="alt">${o.alt.map((a,i)=>`<button data-alt="${i}">${esc(a[0])}</button>`).join("")}</div>`:""}`;ctaBox.classList.add("show");
 ctaIn.querySelector("[data-main]").onclick=fn;if(o.sec)ctaIn.querySelector("[data-sec]").onclick=o.secFn;if(o.alt)ctaIn.querySelectorAll("[data-alt]").forEach(b=>b.onclick=o.alt[+b.dataset.alt][1])}
/* Result screens: he always chooses. Passed: Next is the big button, Again and Back sit under it.
   Not passed: Try again is the big button, Next and Back sit under it. Nothing moves on by itself. */
function resultCTA(pass,again,next,o){o=o||{};const bk=backFn(),alt=[];
 if(pass){alt.push([o.againLabel||"↻ Again",again]);if(bk)alt.push(["‹ Back",bk]);setCTA(o.nextLabel||"Next →",next,{cls:"go",alt})}
 else{alt.push([o.nextLabel||"Next →",next]);if(bk)alt.push(["‹ Back",bk]);setCTA(o.againLabel||"Try again",again,{alt})}}

/* ---------- visuals ---------- */
const STR=["E","A","D","G","B","E"],STRN=["6th (thickest)","5th","4th","3rd","2nd","1st (thinnest)"];
const FX=i=>16+i*14,FY=r=>30+r*21;
function chordSVG(name,w,st){const f=CH[name];if(!f)return"";w=w||90;let g="";
 for(let r=0;r<=4;r++)g+=`<line x1="16" x2="86" y1="${FY(r)}" y2="${FY(r)}" stroke="currentColor" stroke-width="${r?1:4}" opacity="${r?.4:1}"/>`;
 for(let i=0;i<6;i++){const s=st&&st[i];g+=`<line x1="${FX(i)}" x2="${FX(i)}" y1="30" y2="114" stroke="${s==="ok"?"var(--ok)":s==="bad"?"var(--bad)":s==="cur"?"var(--hot)":"currentColor"}" stroke-width="${(s?2.2:1)+(5-i)*0.3}" opacity="${s?1:.55}"/>`}
 if(name==="F (mini)")g+=`<rect x="${FX(4)-7}" y="${FY(.5)-7}" width="28" height="14" rx="7" fill="var(--wood)"/><text x="${FX(4.5)}" y="${FY(.5)+4.5}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--panel)">1</text>`;
 f.forEach(([fr,fi],i)=>{const s=st&&st[i],col=s==="ok"?"var(--ok)":s==="bad"?"var(--bad)":s==="cur"?"var(--hot)":"currentColor";
  if(fr===-1)g+=`<text x="${FX(i)}" y="21" text-anchor="middle" font-size="13" fill="currentColor" opacity=".7">×</text>`;else if(fr===0)g+=`<circle cx="${FX(i)}" cy="16" r="4.5" fill="none" stroke="${col}" stroke-width="${s?2.4:1.5}"/>`;
  else if(!(name==="F (mini)"&&i>=4))g+=`<circle cx="${FX(i)}" cy="${FY(fr-.5)}" r="8" fill="${s==="ok"?"var(--ok)":s==="bad"?"var(--bad)":"var(--wood)"}"/><text x="${FX(i)}" y="${FY(fr-.5)+4.5}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--panel)">${fi}</text>`});
 STR.forEach((s,i)=>g+=`<text x="${FX(i)}" y="128" text-anchor="middle" font-size="9" fill="currentColor" opacity=".55">${s}</text>`);
 return `<svg viewBox="0 0 102 132" width="${w}" height="${Math.round(w*132/102)}" role="img" aria-label="${esc(name)} chord diagram">${g}</svg>`}
/* Animated change between two chords: the same four fingers slide from one shape to the other. */
function moveSVG(a,b,w){const A=CH[a],B=CH[b];w=w||200;const pos=F=>{const m={};F.forEach(([fr,fi],i)=>{if(fr>0&&fi&&!m[fi])m[fi]=`${FX(i)}px,${FY(fr-.5)}px`});return m},pa=pos(A),pb=pos(B);let g="";
 for(let r=0;r<=4;r++)g+=`<line x1="16" x2="86" y1="${FY(r)}" y2="${FY(r)}" stroke="currentColor" stroke-width="${r?1:4}" opacity="${r?.4:1}"/>`;
 for(let i=0;i<6;i++)g+=`<line x1="${FX(i)}" x2="${FX(i)}" y1="30" y2="114" stroke="currentColor" stroke-width="${1+(5-i)*0.3}" opacity=".55"/>`;
 const marks=F=>F.map(([fr],i)=>fr===-1?`<text x="${FX(i)}" y="21" text-anchor="middle" font-size="13" fill="currentColor" opacity=".7">×</text>`:fr===0?`<circle cx="${FX(i)}" cy="16" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/>`:"").join("");
 g+=`<g class="fd" data-mk="a">${marks(A)}</g><g class="fd" data-mk="b" style="opacity:0">${marks(B)}</g>`;
 [1,2,3,4].forEach(fi=>{if(!pa[fi]&&!pb[fi])return;g+=`<g class="fd" data-a="${pa[fi]||""}" data-b="${pb[fi]||""}" style="transform:translate(${pa[fi]||pb[fi]});opacity:${pa[fi]?1:0}"><circle r="8" fill="var(--wood)"/><text y="4.5" text-anchor="middle" font-size="12" font-weight="700" fill="var(--panel)">${fi}</text></g>`});
 return `<div class="cd mv" data-a="${esc(a)}" data-b="${esc(b)}"><svg viewBox="0 0 102 120" width="${w}" height="${Math.round(w*120/102)}" role="img" aria-label="Fingers moving from ${esc(a)} to ${esc(b)}">${g}</svg><div style="text-align:center;font:700 26px var(--hd)" data-nm>${esc(a)}</div></div>`}
setInterval(()=>{document.querySelectorAll(".mv").forEach(m=>{const b=m.dataset.s!=="b";m.dataset.s=b?"b":"a";m.querySelectorAll("g.fd").forEach(g=>{if(g.dataset.mk){g.style.opacity=(g.dataset.mk==="b")===b?1:0;return}const p=g.dataset[b?"b":"a"];if(p){g.style.transform=`translate(${p})`;g.style.opacity=1}else g.style.opacity=0});const nm=m.querySelector("[data-nm]");if(nm)nm.textContent=m.dataset[b?"b":"a"]})},1400);

/* The strumming hand: a pick that swings down and up across six strings in time with the player.
   On air swings it moves beside the strings, so you see that the hand never stops. */
function strumView(el,pat0){let pat="";
 el.innerHTML=`<div class="hand" aria-hidden="true">${[0,1,2,3,4,5].map(i=>`<div class="str" style="top:${24+i*21}px;height:${5-i*0.7}px"></div>`).join("")}<div class="pick" data-pk></div><div class="lab" data-lb></div></div><div class="cells" data-cells></div>`;
 const pk=el.querySelector("[data-pk]"),lb=el.querySelector("[data-lb]"),cw=el.querySelector("[data-cells]");let cells=[],lit=null;
 const setPat=p=>{if(p===pat)return;pat=p;const six=p.length===6,lab=six?["1","2","3","4","5","6"]:["1","&","2","&","3","&","4","&"];cw.style.gridTemplateColumns=`repeat(${p.length},minmax(0,1fr))`;
  cw.innerHTML=[...p].map((c,i)=>`<div class="cell ${c==="-"?"gh":""}">${c==="D"?"↓":c==="U"?"↑":six?"·":i%2?"↑":"↓"}<small>${lab[i]}</small></div>`).join("");cells=[...cw.children];lit=null};
 setPat(pat0);
 return{setPat,cells:()=>cells,
  onCell(e,p){if(p)setPat(p);if(lit)lit.classList.remove("lit");lit=cells[e.cell];lit&&lit.classList.add("lit");const air=e.sym==="-",dur=(e.dt||0.3),ring=(pat.match(/[DU]/g)||[]).length<=2;
   if(ring){if(!air){pk.style.transition="none";pk.style.transform="translateY(4px)";void pk.offsetWidth;pk.style.transition=`transform ${Math.min(0.25,dur*0.6)}s linear`;pk.style.transform="translateY(106px)"}pk.classList.remove("air");lb.textContent=air?"let it ring":"";return}
   if(pat.length===6){pk.style.transition="none";pk.style.transform="translateY(4px)";void pk.offsetWidth;pk.style.transition=`transform ${dur*0.6}s linear,opacity .1s,left .1s`;pk.style.transform="translateY(106px)"}
   else{pk.style.transition=`transform ${dur*0.9}s linear,opacity .1s,left .1s`;pk.style.transform=e.cell%2?"translateY(4px)":"translateY(106px)"}
   pk.classList.toggle("air",air);lb.textContent=air?"air swing":""},
  flash(c,cls,ms){const x=cells[c];if(!x)return;x.classList.add(cls);setTimeout(()=>x.classList.remove(cls),ms||260)},
  paint(arr){cells.forEach((x,i)=>{x.classList.remove("good","meh","miss");if(arr&&arr[i])x.classList.add(arr[i])})},
  reset(){if(lit)lit.classList.remove("lit");lit=null;pk.style.transition="none";pk.style.transform="translateY(4px)";pk.classList.remove("air");lb.textContent="";cells.forEach(x=>x.classList.remove("good","meh","miss"))}}}
const cellLab=(pat,c)=>pat.length===6?String(c+1):["1","the “&” after 1","2","the “&” after 2","3","the “&” after 3","4","the “&” after 4"][c];

/* ---------- hosted sync ---------- */
let sb=null,sbUser=null;
async function jwt(){if(!sb)return null;const {data}=await sb.auth.getSession();return data&&data.session?data.session.access_token:null}
async function hostedCall(body,retry){const C=window.GLCONFIG||{};const t=await jwt();if(!C.tutorUrl||!t)return null;
 const r=await fetch(C.tutorUrl,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+t},body:JSON.stringify(body)});const j=await r.json().catch(()=>({error:"Bad response"}));
 if(!r.ok&&j.code==="jti_reused"&&!retry){await sb.auth.refreshSession();return hostedCall(body,true)}return Object.assign(j,{_ok:r.ok})}
async function hostedPush(){try{await hostedCall({action:"set",s:JSON.parse(JSON.stringify(S))})}catch(e){}}

/* ---------- mic + voice ---------- */
const L=window.GLL,CFG=window.GLCONFIG||{};let noMic=false;
function toast(html){let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";t.className="card";t.style.cssText="margin:0 0 14px;border-color:var(--hot)";view.before(t)}t.innerHTML=html+` <button class="small" style="min-height:36px;margin-left:6px" onclick="this.parentNode.remove()">OK</button>`}
const micCapable=()=>!!(L&&L.supported())&&!noMic;
async function micReady(opt){opt=opt||{};if(!micCapable())return false;try{await L.ensure()}catch(e){noMic=true;toast(`I can't use the microphone here, so attempts will ask you to rate yourself.${CFG.site&&!location.href.startsWith(CFG.site)?` For live listening open <a href="${CFG.site}" target="_blank" rel="noopener">the live site</a>.`:" Allow microphone access for this site in your browser settings, then reload."}`);micBtn();return false}
 if(!opt.noSetup&&(S.lat==null||!S.strumLev||!S.calib||S.calib.v!==CALV)){const ok=await micSetup();if(!ok){micBtn();return false}}
 L.lat=S.lat==null?0.03:S.lat;L.strum=S.strumLev||0;micBtn();return true}
/* Calibration: tunes listening to this guitar, this phone and this room. Three steps, about 40 seconds, redo any time in More.
   1 the room: stay quiet while the speaker-to-mic delay is timed and the room's noise floor is read.
   2 the guitar: 4 normal strums set the strum level, then 4 soft up-strums make sure soft strums still count as strums.
   3 timing: strum along to 8 clicks. Where his strums land is the delay we take off, so "on time" means on time with what he hears.
   The delay keeps fine-tuning itself from his playing afterwards (tuneLat). */
const CALV=2;
function micSetup(){return new Promise(res=>{stopAll();const o=document.createElement("div");o.className="overlay";o.innerHTML=`<div class="card ov"><span class="mute small">Calibration · about 40 seconds</span><h2 data-t>Step 1 of 3: the room</h2><p data-p style="margin:8px 0 12px">Stay quiet for a few seconds. I'm listening to the room and timing the delay between your phone's speaker and its mic. You'll hear a few ticks.</p>
 <div class="lvl"><i data-ml></i><em data-gm></em></div><div class="dots4" data-d style="margin:16px 0"></div><div class="small" data-m></div><div class="row" style="justify-content:space-between;margin-top:8px"><button data-x>Cancel</button><button class="pri" data-r style="display:none">Try again</button></div></div>`;document.body.appendChild(o);
 const q=k=>o.querySelector(k);let lv=0,gate=0,raf=0,alive=true,un=[];const paint=()=>{if(!alive)return;q("[data-ml]").style.width=Math.min(100,Math.sqrt(lv)*140)+"%";q("[data-gm]").style.left=Math.min(100,Math.sqrt(gate)*140)+"%";lv*=0.92;raf=requestAnimationFrame(paint)};
 un.push(L.on_("level",v=>{lv=Math.max(lv,v.lev);gate=v.gate}));paint();
 const close=ok=>{alive=false;cancelAnimationFrame(raf);un.forEach(f=>f());L.cal=false;o.remove();res(ok)};q("[data-x]").onclick=()=>close(false);
 const R={};
 const head=(t,p)=>{q("[data-t]").textContent=t;q("[data-p]").textContent=p;q("[data-m]").innerHTML="";q("[data-r]").style.display="none";q("[data-d]").innerHTML=""};
 const dots=(n,of)=>{q("[data-d]").innerHTML=[...Array(of)].map((_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")};
 const retry=(msg,fn)=>{q("[data-m]").innerHTML=msg;const r=q("[data-r]");r.style.display="";r.textContent="Try again";r.onclick=fn};
 /* wait for n strums (sensitive gate), or give up after secs */
 const collect=(n,secs)=>new Promise(ok=>{const got=[];let f=false;L.cal=true;dots(0,n);
  const fin=()=>{if(f)return;f=true;clearTimeout(to);u();L.cal=false;setTimeout(()=>ok(got),300)};
  const u=L.on_("onset",e=>{if(got.length>=n)return;got.push(e);dots(got.length,n);if(got.length===n)fin()});const to=setTimeout(fin,secs*1000);un.push(()=>{if(!f){f=true;clearTimeout(to);u()}})});
 async function guitar(){if(!alive)return;head("Step 2 of 3: your guitar","Play any chord 4 times at your normal volume, with the phone where you'll keep it while practising. Leave a second between strums.");
  const a=await collect(4,20);if(!alive)return;
  if(a.length<4){retry(`<span class="bad">I only heard ${a.length} of 4 strums.</span> Move the phone closer (about 50 cm from the sound hole) and try again.`,guitar);return}
  R.strum=median(a.map(g=>g.lev));R.hf=median(a.map(g=>g.hf||0));soft()}
 async function soft(){if(!alive)return;head("Step 2 of 3: soft strums","Now 4 soft up-strums: brush just the thin strings, quietly, the way an up-strum sounds inside a pattern.");
  const a=await collect(4,20);if(!alive)return;R.soft=a.length>=3?median(a.map(g=>g.lev)):null;R.softN=a.length;timing()}
 async function timing(){if(!alive)return;head("Step 3 of 3: timing","Mute the strings with your fretting hand. After 4 count-in clicks, strum once on each of the next 8 clicks.");
  const c=E.ac(),dt=0.75,t0=c.currentTime+1.2,got=[];
  for(let b=0;b<12;b++){const t=t0+b*dt,os=c.createOscillator(),g=c.createGain();os.frequency.value=1900;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(b<4||b%4===0?0.4:0.28,t+0.004);g.gain.exponentialRampToValueAtTime(0.0008,t+0.05);os.connect(g).connect(c.destination);os.start(t);os.stop(t+0.07)}
  const u=L.on_("onset",e=>got.push(e.t)),u2=L.on_("weak",e=>got.push(e.t));un.push(u,u2);
  const tk=setInterval(()=>{if(!alive)return clearInterval(tk);const b=Math.floor((E.now()-t0)/dt);if(b>=0&&b<12)dots(Math.max(0,b-3),8);if(b<4&&b>=0)q("[data-m]").innerHTML=`<b style="font-size:28px">${b+1}</b>`;else if(b>=4)q("[data-m]").innerHTML=""},60);
  await new Promise(r=>setTimeout(r,(t0-c.currentTime+12*dt+0.6)*1000));clearInterval(tk);u();u2();if(!alive)return;
  const offs=[];for(let b=4;b<12;b++){const ct=t0+b*dt;let bd=null;got.forEach(t=>{const d=t-ct;if(d>-0.25&&d<0.45&&(bd==null||Math.abs(d)<Math.abs(bd)))bd=d});if(bd!=null)offs.push(bd)}
  const so=offs.slice().sort((a,b)=>a-b),n=so.length,m=median(so),iqr=n?so[Math.floor(n*0.75)]-so[Math.floor(n*0.25)]:9;
  if(n>=6&&iqr<=0.06&&m>-0.05&&m<0.4){R.latTap=Math.max(0,m);R.how="tap"}else{R.latTap=null;R.how="speaker";R.tapN=n;R.tapSpread=Math.round(iqr*1000)}
  summary()}
 function summary(){const amb=L.ambient?L.ambient():0,lat=R.how==="tap"?R.latTap:R.latLoop;S.lat=lat;L.lat=lat;
  /* soft strums must clear the strum gate (30% of the strum level), so the level the gate uses never sits so high that they fall under it */
  const eff=R.soft?Math.min(R.strum,R.soft*2.4):R.strum;S.strumLev=eff;L.strum=eff;
  S.calib={v:CALV,d:today(),amb,strum:R.strum,soft:R.soft,lat,latLoop:R.latLoop,latTap:R.latTap,how:R.how,loopOk:R.loopOk,auto:0};save();
  const room=amb<0.005?["Quiet ✓","good for hearing soft strums"]:amb<0.0125?["Some background noise","soft strums may be missed; a quieter spot helps"]:["Noisy","only clear strums will count here; find a quieter spot if you can"];
  const ratio=R.soft&&amb?R.soft/amb:null,gtr=R.hf<10?["Faint","move the phone closer to the sound hole"]:ratio!=null&&ratio<4?["Loud strums clear, soft ones close to the room noise","soft up-strums may be missed"]:["Clear ✓",R.soft?"normal and soft strums both stand out from the room":"normal strums stand out; soft ones were too quiet to measure"];
  head("Calibrated ✓","Here is what I measured. Listening now uses these numbers.");
  q("[data-m]").innerHTML=`<div class="smap"><div class="pr2" style="grid-template-columns:minmax(0,1fr) auto"><span><b>Room</b><br><span class="small mute">${esc(room[1])}</span></span><span>${esc(room[0])}</span></div>
   <div class="pr2" style="grid-template-columns:minmax(0,1fr) auto"><span><b>Your guitar</b><br><span class="small mute">${esc(gtr[1])}</span></span><span>${esc(gtr[0])}</span></div>
   <div class="pr2" style="grid-template-columns:minmax(0,1fr) auto"><span><b>Delay</b><br><span class="small mute">${R.how==="tap"?"from where your strums landed on the clicks":`from the speaker test${R.tapN!=null?` (your strums were ${R.tapN<6?`heard ${R.tapN} of 8 times`:`spread over ${R.tapSpread} ms`}, so I didn't use them)`:""}`}</span></span><span><b>${Math.round(lat*1000)} ms</b></span></div></div>
   <p class="small mute">I keep fine-tuning the delay from your playing. Calibrate again in More if you change room, move the phone or put headphones on.</p>`;
  const r=q("[data-r]");r.style.display="";r.textContent="Done";r.onclick=()=>close(true);q("[data-x]").style.display="none"}
 (async()=>{const r=await L.calibrate();if(!alive)return;R.latLoop=r.lat;R.loopOk=r.ok;guitar()})()})}
/* After a scored run: if his strums sit consistently early or late against the beat, move the delay halfway toward them.
   Grades use his own pulse, so this only sharpens which strum belongs to which beat and the live colours. */
/* if the room is clearly louder than when he calibrated, say so once a session */
let roomWarned=false;
function roomCheck(alive){setTimeout(()=>{const a=L.ambient?L.ambient():0,c=S.calib;if(!roomWarned&&alive()&&c&&c.amb&&a>Math.max(0.006,c.amb*2.5)){roomWarned=true;toast("This room is louder than when you calibrated. If strums get missed, calibrate again under More › Microphone.")}},2500)}
function tuneLat(r){if(!r||!r.heard||!r.hits||r.hits.size<12||r.cons<60)return;const m=r.med;if(Math.abs(m)<0.025)return;
 S.lat=Math.max(0,Math.min(0.4,(S.lat==null?0.03:S.lat)+m*0.5));L.lat=S.lat;if(S.calib)S.calib.auto=(S.calib.auto||0)+1;save()}
function speak(t){if(S.speak===false||!("speechSynthesis" in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}

/* ---------- player ---------- */
const player=new E.Player(CH);let activeStop=null;const micBtn=()=>{};
/* When the phone sleeps or the app is switched away, the mic dies quietly. Say so plainly, and let one tap bring it back. */
function micWarn(h){let b=$("#micwarn");const bad=L&&L.wanted&&(h==="needtap"||h==="stalled"||h==="silent");
 if(!bad){if(b)b.remove();return}
 if(!b){b=document.createElement("button");b.id="micwarn";b.type="button";b.style.cssText="position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:60;min-height:52px;background:var(--hot);color:#fff;border:0;border-radius:14px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.35)";
  b.onclick=async()=>{b.textContent="Turning the mic back on…";try{await L.restart();micWarn(L.health)}catch(e){b.textContent="Couldn't open the mic. Check Settings › Safari › Microphone, then tap again."}};document.body.appendChild(b)}
 b.textContent=h==="silent"?"🎙 Your phone is giving the app pure silence, not the mic. Tap here to reconnect. If it keeps happening, close the app and open it again.":h==="needtap"?"🎙 The mic stopped listening. Tap here to turn it back on.":"🎙 Reconnecting the mic… (tap to help)"}
if(L&&L.on_)L.on_("health",micWarn);
function stopAll(){player.stop();if(activeStop){const f=activeStop;activeStop=null;f()}if(L)L.soft=false}

/* ---------- grading ---------- */
function grade(slots,hits,extras,dt,consMin,pats){const exp=slots.filter(s=>s.sym!=="-"),air=slots.filter(s=>s.sym==="-");const got=exp.filter(s=>hits.has(s.t)),devs=got.map(s=>hits.get(s.t));
 const med=median(devs),tol=Math.min(0.05,dt*0.33),ex=new Set(extras);const hit=exp.length?Math.round(100*devs.length/exp.length):0,cons=devs.length?Math.round(100*devs.filter(d=>Math.abs(d-med)<=tol).length/devs.length):0;
 const extraRate=air.length?ex.size/air.length:0,heard=devs.length+ex.size>=Math.max(3,exp.length*0.3);const pass=heard&&hit>=80&&cons>=consMin&&extraRate<=0.25;
 const perBar=exp.length/Math.max(1,new Set(slots.map(s=>s.bar)).size);
 const strip=slots.filter(s=>s.sym!=="-"||ex.has(s.t)).map(s=>(perBar>=3&&s.cell===0&&s.bar>0?"<b></b>":"")+`<i class="${s.sym==="-"?"x":hits.has(s.t)?(Math.abs(hits.get(s.t)-med)<=tol?"g":"a"):"r"}"></i>`).join("");
 const C=slots.reduce((m,s)=>Math.max(m,s.cell+1),0),miss=new Array(C).fill(0),xtra=new Array(C).fill(0),tot=new Array(C).fill(0);
 slots.forEach(s=>{tot[s.cell]++;if(s.sym==="-"){if(ex.has(s.t))xtra[s.cell]++}else if(!hits.has(s.t))miss[s.cell]++});
 const pat=pats[0],wx=xtra.map((n,c)=>[n/(tot[c]||1),c]).filter(a=>a[0]>0.3).sort((a,b)=>b[0]-a[0]),wm=miss.map((n,c)=>[n/(tot[c]||1),c]).filter(a=>a[0]>0.35).sort((a,b)=>b[0]-a[0]);
 const half=Math.floor(got.length/2),m1=median(devs.slice(0,half)),m2=median(devs.slice(half)),drift=half>=3?m2-m1:0;
 let cue,say;
 if(!heard){cue="I couldn't hear enough strums to judge that one. Move the phone closer to the guitar and go again.";say="I couldn't hear you well. Move the phone closer."}
 else if(pass){cue=cons>=90?"Rock steady. That's exactly the feel.":"Steady and clean. Good work.";say="Passed. "+cons+" percent steady."}
 else if(extraRate>0.25&&wx.length){cue=`You're hitting the strings on ${cellLab(pat,wx[0][1])}. The hand still swings there, but it passes beside the strings.`;say="You're hitting the gap. Swing past the strings there."}
 else if(hit<80&&wm.length&&wm[0][1]===0&&wm[0][0]>0.4){cue="You're dropping the strum on beat 1, right after the chord change. Strum anyway, even if the chord isn't ready yet.";say="You're dropping beat one after the change. Strum anyway."}
 else if(hit<80&&wm.length&&wm[0][1]%2===1&&pat.length===8){cue=`Your up-strum on ${cellLab(pat,wm[0][1])} isn't landing. On the way up, brush just the three thin strings.`;say="Your up strums are missing. Brush the thin strings on the way up."}
 else if(hit<80){cue="You're dropping strums. Keep the hand swinging the whole time, like a pendulum.";say="You're dropping strums. Keep the hand moving."}
 else if(drift<-0.03){cue="You're speeding up. Breathe out, loosen the wrist, and sit back on the click.";say="You're rushing. Sit back on the click."}
 else if(drift>0.03){cue="You're falling behind the click. Count out loud and keep the hand moving.";say="You're falling behind. Count out loud."}
 else{cue="Your timing wobbles a little. Count out loud with the click: 1 and 2 and 3 and 4 and.";say="Timing is a bit uneven. Count out loud."}
 return{heard,pass,hit,cons,extraRate,extras:ex.size,med,strip,cue,say,wx:wx.map(a=>a[1]),wm:wm.map(a=>a[1]),slots,hits,xs:[...ex],dt,tol}}
/* Maps what the mic hears onto the nearest expected slot. Quiet attacks (below the strum gate) only count
   when they land on an expected strum in time with the strums already heard, so soft up-strums aren't lost. */
function listen(slotOk,onHit,onExtra){const hits=new Map(),extras=[];
 const near=o=>{const t=o.t-L.lat;let b=null,bd=9;for(const s of player.slots){if(!slotOk(s))continue;const d=t-s.t;if(Math.abs(d)<Math.abs(bd)){bd=d;b=s}}return!b||Math.abs(bd)>b.dt*0.5?null:[b,bd]};
 const un=L.on_("onset",o=>{const m=near(o);if(!m)return;const [b,bd]=m;if(b.sym==="-"){if(!extras.includes(b.t)){extras.push(b.t);onExtra&&onExtra(b)}}else if(!hits.has(b.t)){hits.set(b.t,bd);onHit&&onHit(b,bd)}});
 let pend=[];const take=(b,bd)=>{if(!hits.has(b.t)){hits.set(b.t,bd);onHit&&onHit(b,bd)}};
 const un2=L.on_("weak",o=>{const m=near(o);if(!m)return;const [b,bd]=m;if(b.sym==="-"||hits.has(b.t))return;
  if(hits.size>=3){if(Math.abs(bd-median([...hits.values()]))<=0.06)take(b,bd);return}
  pend.push([b,bd]);if(pend.length>8)pend.shift();const md=median(pend.map(x=>x[1])),okp=pend.filter(x=>Math.abs(x[1]-md)<=0.04);if(okp.length>=5){okp.forEach(x=>take(x[0],x[1]));pend=[]}});
 return{hits,extras,stop:()=>{un();un2()}}}
function meter(el){let lv=0,gate=0,raf=0,on=true;el.innerHTML=`<div class="lvl"><i></i><em></em></div>`;const bar=el.querySelector("i"),gm=el.querySelector("em");
 const un=L.on_("level",v=>{lv=Math.max(lv,v.lev);gate=v.gate});const paint=()=>{if(!on)return;bar.style.width=Math.min(100,Math.sqrt(lv)*140)+"%";gm.style.left=Math.min(100,Math.sqrt(gate)*140)+"%";lv*=0.9;raf=requestAnimationFrame(paint)};paint();
 return()=>{on=false;un();cancelAnimationFrame(raf);el.innerHTML=""}}
function selfRate(el,q,done){el.innerHTML=`<div class="verdict"><div class="big">How did that go?</div></div><p class="line" style="text-align:center">${esc(q)}</p><div style="display:grid;gap:8px"><button data-s="2">Clean, no stops</button><button data-s="1">A few slips</button><button data-s="0">Messy</button></div>`;setCTA(null);
 el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>done(+b.dataset.s))}

/* ---------- block: play a loop (warm-ups, songs, placement) ---------- */
function loopBlock(el,cfg,done){const st=lvS(cfg.key,cfg.bpm);let bpm=cfg.fixed?cfg.bpm:st.bpm,tries=0,running=false,stopMeter=null,lis=null;
 const bars=cfg.bars||null,pats=cfg.pats||[PAT[cfg.pat].c],C=pats[0].length,per=C===6?3:2,unit=bars?bars.length:1,cap=cfg.cap||140;
 const NB=()=>{if(cfg.nb)return cfg.nb;const bd=60/bpm*(C===6?2:4);let n=Math.round((cfg.secs||60)/bd/unit)*unit;n=Math.max(n,Math.ceil(8/unit)*unit);while(n>40&&n-unit>=8)n-=unit;return n};
 const uniq=bars?[...new Set(bars.flat())]:[];
 function ready(){running=false;el.innerHTML=`<p class="kick" data-kick>${esc(cfg.kick||"")}</p><h1>${esc(cfg.title)}</h1><p class="line">${cfg.capo?`<span class="chip">Capo ${cfg.capo}</span> `:""}${esc(cfg.line||"")}</p>
  ${bars?`<div class="nown"><div style="text-align:center"><div class="cname" data-now>${esc(bars[0][0])}</div><div data-nd>${chordSVG(bars[0][0],96)}</div></div><div class="nx"><div class="small mute">Next</div><div data-xd>${chordSVG((bars[1%bars.length]||bars[0])[0],60)}</div></div></div><div class="chart">${bars.map((b,i)=>`<div class="bar" data-b="${i}">${b.map(esc).join("<span class='mute'>/</span>")}</div>`).join("")}</div>`:""}
  <div data-sv></div><div class="cue" data-cue></div><div data-mt></div>
  <div class="row sp small mute" style="margin-top:8px"><button class="link" data-demo>▶ Hear it first</button><span><button class="link" data-dn aria-label="Slower">−</button><b data-bpm style="color:var(--ink)">${bpm}</b> BPM<button class="link" data-up aria-label="Faster">+</button></span></div>`;
  sv=strumView(el.querySelector("[data-sv]"),pats[0]);const q=s=>el.querySelector(s);
  const setB=v=>{bpm=Math.max(40,Math.min(cap+20,v));q("[data-bpm]").textContent=bpm;if(!cfg.fixed){st.bpm=bpm;st.streak=0;st.fails=0;save()}};q("[data-dn]").onclick=()=>setB(bpm-5);q("[data-up]").onclick=()=>setB(bpm+5);
  q("[data-demo]").onclick=()=>{if(running)return;if(player.on){stopAll();return}stopAll();q("[data-demo]").textContent="■ Stop";activeStop=()=>{sv.reset();const d=el.querySelector("[data-demo]");d&&(d.textContent="▶ Hear it first")};
   player.start({pattern:pats[0],barPat:b=>pats[b%pats.length],bpm,bars,chord:cfg.chord,capo:cfg.capo,muted:cfg.muted,guitar:true,click:true,countIn:true,onCell:e=>{paint(e);if(e.bar>=Math.max(2,Math.min(unit,4)))stopAll()}})};
  setCTA("Start",start,cfg.skippable?{sec:"Skip for today",secFn:()=>{stopAll();done({skip:true})}}:null)}
 let sv=null,lastBar=-2;
 function paint(e){sv.onCell(e,e.bar>=0?pats[e.bar%pats.length]:pats[0]);if(bars&&e.bar>=0&&e.bar!==lastBar){lastBar=e.bar;const bi=e.bar%bars.length;el.querySelectorAll(".bar").forEach(b=>b.classList.toggle("now",+b.dataset.b===bi));const xd=el.querySelector("[data-xd]");xd&&(xd.innerHTML=chordSVG(bars[(bi+1)%bars.length][0],60))}
  if(bars&&e.chord){const n=el.querySelector("[data-now]");if(n&&n.textContent!==e.chord){n.textContent=e.chord;el.querySelector("[data-nd]").innerHTML=chordSVG(e.chord,96)}}}
 async function start(){stopAll();const live=await micReady();if(live){L.soft=!!S.quiet||!!cfg.muted;stopMeter=meter(el.querySelector("[data-mt]"))}
  const N=NB(),cue=el.querySelector("[data-cue]"),kick=el.querySelector("[data-kick]");running=true;lastBar=-2;let ended=false;sv.reset();
  if(live)lis=listen(s=>s.bar>=0&&s.bar<N,(s,d)=>{const tol=Math.min(0.05,s.dt*0.33),m=median([...lis.hits.values()]);sv.flash(s.cell,Math.abs(d-m)<=tol?"good":"meh")},s=>sv.flash(s.cell,"miss"));
  const clean=()=>{running=false;lis&&lis.stop();stopMeter&&stopMeter();stopMeter=null};
  activeStop=()=>{if(!ended){clean();ready()}};setCTA("Stop",()=>stopAll(),{cls:"stop"});
  player.start({pattern:pats[0],barPat:b=>pats[b%pats.length],bpm,bars,chord:cfg.chord,capo:cfg.capo,muted:cfg.muted,guitar:live?!!S.guide:true,click:true,countIn:true,liveClick:live,onCell:e=>{paint(e);
   if(e.bar<0){if(e.cell%per===0)cue.innerHTML=`<span style="font-size:44px;color:var(--hot)">${e.cell/per+1}</span>`;return}
   if(e.cell===0){kick.textContent=`Bar ${Math.min(e.bar+1,N)} of ${N}`;if(e.bar===0)cue.textContent="";
    if(live&&e.bar>=2&&e.bar%2===0&&e.bar<N){const sl=player.slots.filter(s=>s.bar>=e.bar-2&&s.bar<e.bar),ex=sl.filter(s=>s.sym!=="-"),hit=ex.filter(s=>lis.hits.has(s.t)).length,xt=sl.filter(s=>s.sym==="-"&&lis.extras.includes(s.t)).length;
     cue.textContent=!ex.length?"":hit===0&&lis.hits.size===0?"":xt>=2?(ex.length<=4?"One strum, then let it ring":"Miss the strings on the gaps"):hit<ex.length*0.7?(ex.length<=4?"Strum on beat 1, ready or not":"Keep the hand moving"):"Steady ✓"}
    if(live&&e.bar===3&&lis.hits.size+lis.extras.length===0){ended=true;player.stop();activeStop=null;clean();cantHear();return}}
   if(e.bar>=N&&!ended){ended=true;const slots=player.slots.filter(s=>s.bar>=0&&s.bar<N);setTimeout(()=>{player.stop();activeStop=null;clean();if(live)verdict(grade(slots,lis.hits,lis.extras,60/bpm/per,cfg.cons||75,pats));else selfRate(el,"The mic isn't available here, so rate it yourself.",v=>verdict({heard:true,pass:v===2,self:true,cue:v===2?"Good. On we go.":v===1?"Close. Two clean runs in a row is the standard.":"Slow it down and go again. Slow and clean builds the skill fastest.",say:"",strip:""}))},420)}}})}
 function cantHear(){el.innerHTML=`<div class="verdict fail"><div class="big">I can't hear you</div></div><p class="line" style="text-align:center">I stopped after two bars because no strums came through. Move the phone closer, about half a metre from the sound hole, and check the mic under More.</p>`;resultCTA(false,ready,()=>done({pass:false}),{nextLabel:"Move on →"})}
 function verdict(r){tries++;let note="";const one=cfg.oneTry;
  if(r.heard&&!cfg.fixed){if(r.pass){st.pass=true;st.streak=(st.streak||0)+1;st.fails=0;if(st.streak>=2&&bpm<cap){st.bpm=Math.min(cap,bpm+5);st.streak=0;note=`Two clean runs in a row. Next time: ${st.bpm} BPM.`}}
   else{st.streak=0;st.fails=(st.fails||0)+1;if(st.fails>=2&&bpm>45){bpm-=5;st.bpm=bpm;st.fails=0;note=`I've slowed it to ${bpm} BPM. Slow and clean wins.`}}}
  const prev=r.heard&&!r.self?(st.h||[]).slice(-1)[0]:null;
  if(r.heard&&!r.self){(st.h=st.h||[]).push({d:today(),bpm,pass:r.pass,cons:r.cons,hit:r.hit});if(st.h.length>20)st.h=st.h.slice(-20)}save();if(r.say)speak(r.say);if(r.pass&&cfg.onPass)note=(cfg.onPass()||"")+(note?" "+note:"");
  el.innerHTML=`<div class="verdict ${r.pass?"pass":"fail"}"><div class="big">${one?"Got it":r.pass?"✓ Passed":r.heard?"Not yet":"Didn't hear you"}</div>${r.heard&&!r.self?`<div class="num">${r.cons}<small>% steady</small></div><div class="small mute">${r.hit}% of strums heard${r.extras?` · ${r.extras} on the air swings`:""} · ${bpm} BPM</div>`:""}</div>
  <div class="tip"><b>${r.pass?"Keep doing this":"Fix this first"}</b><p>${esc(r.cue)}</p></div>
  ${note?`<p style="text-align:center;font-weight:600;margin-top:10px">${esc(note)}</p>`:""}${window.GLF?GLF.report(r,{bpm,prev,consMin:cfg.cons||75}):""}${r.heard&&!r.self?`<p style="text-align:center"><button class="link" data-cn>Coach's notes</button></p><div class="out" data-co></div>`:""}`;
  const cn=el.querySelector("[data-cn]");if(cn)cn.onclick=()=>{cn.disabled=true;tutorAsk(`You are Rafn's guitar teacher, reviewing one practice take the app just measured.\n${PROFILE}\nExercise: ${cfg.kick||""} — ${cfg.title}. Pattern(s) per bar: ${[...new Set(pats)].join(" , ")} (D down, U up, - air swing; 8 cells = 1 & 2 & 3 & 4 &). ${bars?"Chart: "+bars.map(b=>b.join("/")).join(" | ")+".":""} Tempo ${bpm} BPM.\nMeasured: ${r.pass?"PASSED":"not passed"}; steadiness ${r.cons}% (share of strums within about 45 ms of his own average timing, so device delay doesn't matter); ${r.hit}% of expected strums landed; ${r.extras} hits on air-swing slots (worst cells ${JSON.stringify(r.wx)}); weakest expected cells ${JSON.stringify(r.wm)}.\nEarlier takes of this exercise: ${JSON.stringify((st.h||[]).slice(-8))}\nThe mic cannot tell down-strums from up-strums or see his hands, so don't claim to.\nReply in under 110 words, plain text with **bold** labels: **What I heard**, **Fix this first** (one physical cue), **Do next**.`,null,el.querySelector("[data-co]"))};
  resultCTA(one||r.pass,()=>{stopAll();ready()},()=>done({pass:!!r.pass,r}),{nextLabel:!r.pass&&!one&&tries>=3?"Move on →":"Next →"})}
 ready()}

/* ---------- block: copy me (the strumming ladder) ---------- */
function rungBlock(el,cfg,done){const R=rung(cfg.rung),pat=PAT[R.pat].c,per=2;let bpm=R.bpm,tries=0,sv=null,running=false,log=[];
 function ready(){el.innerHTML=`<p class="kick">New skill · step ${RUNGS.indexOf(R)+1} of ${RUNGS.length} on the strumming ladder</p><h1>${esc(R.t)}</h1><p class="line">${esc(R.line)} Mute the strings with your fretting hand.</p>
  <div data-sv></div><div class="who"><span data-w="c">Coach plays</span><span data-w="y">You copy</span></div><div class="dots3" data-d>${[0,1,2].map(()=>"<i></i>").join("")}</div><div class="cue" data-cue>Three clean copies in a row locks it in</div><div data-mt></div>
  <div class="row sp small mute"><button class="link" data-demo>▶ Watch it first</button><span><b data-bpm style="color:var(--ink)">${bpm}</b> BPM</span></div>`;sv=strumView(el.querySelector("[data-sv]"),pat);
  el.querySelector("[data-demo]").onclick=()=>{if(running)return;if(player.on){stopAll();return}stopAll();activeStop=()=>sv.reset();player.start({pattern:pat,bpm,muted:true,guitar:true,click:true,countIn:true,onCell:e=>{sv.onCell(e);if(e.bar>=2)stopAll()}})};
  setCTA("Start",()=>go(0,0),{sec:"Skip for today",secFn:()=>{stopAll();done({skip:true})}})}
 async function go(round0,row0){stopAll();if(!round0)log=[];const live=await micReady();let stopMeter=null,lis=null,round=round0,row=row0,bad=0,ended=false,faults={x:0,m:0,t:0,cell:-1};running=true;const q=s=>el.querySelector(s);
  if(live){L.soft=true;stopMeter=meter(q("[data-mt]"));lis=listen(s=>s.bar>=0&&s.bar%2===1,s=>sv.flash(s.cell,"good"),s=>sv.flash(s.cell,"miss"))}
  const clean=()=>{running=false;lis&&lis.stop();stopMeter&&stopMeter()};activeStop=()=>{if(!ended){clean();ready()}};setCTA("Stop",()=>stopAll(),{cls:"stop"});
  const dots=()=>{q("[data-d]").innerHTML=[0,1,2].map(i=>`<i class="${i<row?"on":""}">${i<row?"✓":""}</i>`).join("")};dots();q("[data-bpm]").textContent=bpm;
  const judge=b=>{const sl=player.slots.filter(s=>s.bar===b),ex=sl.filter(s=>s.sym!=="-"),miss=ex.filter(s=>!lis.hits.has(s.t)),xt=sl.filter(s=>s.sym==="-"&&lis.extras.includes(s.t)),all=[...lis.hits.values()],m=median(all),tol=Math.min(0.07,sl[0].dt*0.35);
   const off=ex.filter(s=>lis.hits.has(s.t)&&Math.abs(lis.hits.get(s.t)-m)>tol);const ok=miss.length===0&&xt.length===0&&off.length<=(ex.length>=6?1:0);
   sv.paint(sl.map(s=>s.sym==="-"?(xt.includes(s)?"miss":null):!lis.hits.has(s.t)?"miss":off.includes(s)?"meh":"good"));
   if(!ok){if(xt.length){faults.x++;faults.cell=xt[0].cell}else if(miss.length){faults.m++;faults.cell=miss[0].cell}else faults.t++}
   return{ok,msg:ok?"Yes! That's it":xt.length?`You hit the strings on ${cellLab(pat,xt[0].cell)}`:miss.length?(miss.length===ex.length?"I didn't hear you: strum a little firmer":`Missed ${cellLab(pat,miss[0].cell)}`):"Right strums, uneven timing"}};
  player.start({pattern:pat,bpm,muted:true,guitar:true,guitarBar:b=>b%2===0,click:true,countIn:true,liveClick:live,onCell:e=>{sv.onCell(e);const cue=q("[data-cue]");
   if(e.bar<0){if(e.cell%per===0)cue.innerHTML=`<span style="font-size:44px;color:var(--hot)">${e.cell/per+1}</span>`;return}
   if(e.cell===0){const you=e.bar%2===1;q('[data-w="c"]').classList.toggle("on",!you);q('[data-w="y"]').classList.toggle("on",you);if(you)sv.paint(null);if(e.bar===0)cue.textContent="Listen…";else if(you&&!live)cue.textContent="Your turn";
    if(!you&&e.bar>=2&&!ended){round++;if(live){const b=e.bar-1;setTimeout(()=>{if(ended||!running)return;const j=judge(b);log.push({ok:j.ok,msg:j.msg,bpm});cue.textContent=j.msg;if(j.ok){row++;bad=0}else{row=0;bad++}dots();
       if(row>=3){ended=true;player.stop();activeStop=null;clean();finish(true)}else if(round>=12){ended=true;player.stop();activeStop=null;clean();finish(false,faults)}
       else if(bad>=2&&bpm>45){ended=true;player.stop();activeStop=null;clean();bpm=Math.max(45,bpm-10);cue.textContent=`Let's slow it down: ${bpm} BPM`;speak("Let's slow it down.");setTimeout(()=>go(round,0),1500)}},200)}
     else if(round>=4){ended=true;player.stop();activeStop=null;clean();selfRate(el,"Could you copy it cleanly three times in a row?",v=>finish(v===2,{self:true}))}}}}})}
 function finish(pass,f){tries++;if(pass){S.rung[R.id]={d:today(),bpm};lvS("rung:"+R.id,R.bpm);save();speak("Locked in.")}
  const why=!pass&&f&&!f.self?(f.x>=f.m&&f.x>=f.t&&f.x?`The sticking point: you touch the strings on ${cellLab(pat,f.cell)}, which should be an air swing. Watch the pick: on that beat it moves beside the strings.`:f.m>=f.t&&f.m?`The sticking point: the strum on ${cellLab(pat,f.cell)} keeps going missing. Say the pattern out loud while you play: “${PAT[R.pat].say}”.`:"You have the right strums, but the spacing is uneven. Say the pattern out loud and let the click lead."):"";
  el.innerHTML=`<div class="verdict ${pass?"pass":"fail"}"><div class="big">${pass?"✓ Locked in":"Not yet"}</div></div><p class="line" style="text-align:center">${pass?esc(R.why)+" From tomorrow this is your warm-up.":esc(why||"No problem. This one takes a few days.")}</p>${pass?"":`<p class="small mute" style="text-align:center">If you move on, it comes back tomorrow. Sleep is when this kind of skill sets.</p>`}${roundsHTML(log,f&&f.self)}`;
  resultCTA(pass,()=>{stopAll();ready()},()=>done({pass}),{againLabel:pass?"↻ Practise again":"Try again"})}
 ready()}

/* every copy round he played, with what the mic heard in it */
function roundsHTML(log,self){if(self)return`<p class="small mute" style="text-align:center">No mic here, so this is your own rating. Nothing was measured.</p>`;if(!log||!log.length)return window.GLF?GLF.LIMITS:"";
 const ok=log.filter(x=>x.ok).length,cnt={};log.filter(x=>!x.ok).forEach(x=>cnt[x.msg]=(cnt[x.msg]||0)+1);const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);
 return`<div class="rep"><h3 style="margin-top:12px">What I measured</h3><ul class="said"><li>You played ${log.length} copy round${log.length>1?"s":""}: ${ok} clean, ${log.length-ok} not.${log[0].bpm!==log[log.length-1].bpm?` I slowed the tempo from ${log[0].bpm} to ${log[log.length-1].bpm} BPM along the way.`:""}</li>${top.slice(0,3).map(([m,n])=>`<li>${esc(m)}: ${n} time${n>1?"s":""}.</li>`).join("")}</ul>
 <div class="rounds">${log.map((x,i)=>`<span class="${x.ok?"ok":"bad"}" title="${esc(x.msg)}">${i+1}<b>${x.ok?"✓":"✗"}</b></span>`).join("")}</div>
 <p class="small mute legend">A clean round: every strum heard, no air swing touched, timing even. Three clean in a row locks the step.</p>${window.GLF?GLF.LIMITS:""}</div>`}

/* ---------- block: chord doctor ---------- */
function doctorBlock(el,cfg,done){const name=cfg.chord,F=CH[name],idx=F.map((s,i)=>s[0]>=0?i:-1).filter(i=>i>=0);let st=new Array(6).fill(null),tries=0,timer=null,alive=true;
 const freq=i=>E.OPEN[i]*Math.pow(2,F[i][0]/12);
 const draw=msg=>{el.innerHTML=`<p class="kick">Chord check</p><h1>${esc(name)}</h1><p class="line">${esc(TIP[name]||"")}</p><div class="cd" style="margin:8px 0">${chordSVG(name,230,st)}</div><div class="cue" data-cue>${msg||""}</div><div data-mt></div><p style="text-align:center"><button class="link" data-h>▶ Hear the chord</button></p>`;el.querySelector("[data-h]").onclick=()=>E.strum(CH,name,0)};
 function fix(i,kind){const [fr,fi]=F[i],sn=`${STRN[i].split(" ")[0]} string`;if(fr>0)return kind==="open"?`On the ${sn} I hear the open string: finger ${fi} isn't pressing it down. Press with the fingertip, right behind the fret.`:`The ${sn} isn't ringing. Press finger ${fi} down with its tip, close to the fret, and check that no other finger is leaning on that string.`;
  const nb=[i-1,i+1].map(j=>F[j]).find(s=>s&&s[0]>0);return nb?`The open ${sn} is blocked. Finger ${nb[1]} is leaning on it: arch that finger so only its tip touches the neck.`:`The open ${sn} isn't ringing. Make sure nothing is resting on it.`}
 function ready(){st.fill(null);draw("Hold the chord. I'll check one string at a time.");setCTA(micCapable()?"I'm holding it: listen":"All strings ring",micCapable()?start:()=>result([]),{sec:micCapable()?"Skip for today":"Some strings are dead",secFn:micCapable()?()=>{stop();done({skip:true})}:()=>{draw("Pluck one string at a time, find the dead one, and fix that finger. Then try again.");setCTA("All strings ring now",()=>result([]),{sec:"Move on",secFn:()=>done({pass:false})})}})}
 let unO=null;
 function stop(){alive=false;clearInterval(timer);unO&&unO();unO=null;if(L){L.soft=false;L.cal=false}activeStop=null}
 async function start(){if(!(await micReady({noSetup:true}))){ready();return}alive=true;L.soft=true;L.cal=true;const bad=[];let k=0,hist=[],phase=0,t0=0,pre=null,a=null,stopMeter=null,heard=false,att=0,asked=0,ref=0,refT=0;
  unO&&unO();unO=L.on_("onset",()=>{heard=true});
  const halt=()=>{stop();stopMeter&&stopMeter();stopMeter=null};
  const ask=again=>{st[idx[k]]="cur";draw(again?`That didn't ring. Pluck the ${STRN[idx[k]].split(" ")[0]} string once more`:`Pluck the ${STRN[idx[k]]} string`);stopMeter&&stopMeter();stopMeter=meter(el.querySelector("[data-mt]"));hist=[];phase=0;heard=false;asked=E.now();
   setCTA("Stop",()=>{halt();ready()},{cls:"stop",sec:"I plucked it: no sound",secFn:()=>next(false,"dead")})};ask();
  activeStop=halt;
  const next=(ok,kind)=>{st[idx[k]]=ok?"ok":"bad";if(!ok)bad.push([idx[k],kind]);k++;att=0;if(k>=idx.length){halt();result(bad)}else ask()};
  timer=setInterval(()=>{if(!alive)return;const i=idx[k],fs=[freq(i)];if(F[i][0]>0)fs.push(E.OPEN[i]);const p=L.probe(fs);if(!p)return;hist.push(p);if(hist.length>14)hist.shift();
   const floor=Math.pow(L.gate()*0.5,2)*1024*1024*0.5;
   if(phase===0){if(hist.length<8){heard=false;return}const old=hist[hist.length-7];if(heard||(p.tot>old.tot*2&&p.tot>floor)){phase=1;t0=p.t;pre=old;heard=false}
    else if(asked&&E.now()-asked>7){asked=0;const cu=el.querySelector("[data-cue]");if(cu)cu.innerHTML=`I can't hear the ${STRN[i].split(" ")[0]} string.<br><span style="font-size:17px;font-weight:500">Pluck it harder. If it makes no sound, tap the link below.</span>`}}
   else if(phase===1){if(p.t-t0>=0.36){a=p;phase=2}}
   else if(p.t-t0>=0.8){if(a.tot<Math.max(floor*4,refT*0.003)){phase=0;heard=false;return}refT=Math.max(refT,a.tot);const rose=a.e[0]>pre.e[0]*4&&a.e[0]>a.tot*0.04&&a.e[0]>ref*0.01,sust=p.e[0]>a.e[0]*0.015,open=fs.length>1&&a.e[1]>pre.e[1]*4&&a.e[1]>a.e[0]*2&&a.e[1]>a.tot*0.04&&p.e[1]>a.e[1]*0.015;
    if(open)next(false,"open");else if(rose&&sust){ref=Math.max(ref,a.e[0]);next(true)}else if(att<1){att++;ask(true)}else next(false,"dead")}},40)}
 function result(bad){tries++;stop();const ok=!bad.length;if(ok){S.chords[name]={d:today()};save();speak("Clean chord.")}
  draw(ok?"":"");el.querySelector("[data-cue]").outerHTML=`<div class="verdict ${ok?"pass":"fail"}" style="padding:0"><div class="big">${ok?"✓ Every string rings":bad.length===1?"One string to fix":bad.length+" strings to fix"}</div></div>${ok?"":`<p class="line" style="text-align:center;margin-top:8px">${esc(fix(bad[0][0],bad[0][1]))}</p>`}`;
  if(bad.length>1){const fl=el.querySelector(".verdict + p.line")||el.querySelector(".verdict");fl.insertAdjacentHTML("afterend",`<p class="small mute" style="text-align:center">Also: ${bad.slice(1).map(b=>esc(STRN[b[0]].split(" ")[0])+" string "+(b[1]==="open"?"sounding open":"not ringing")).join(", ")}.</p>`)}
  el.insertAdjacentHTML("beforeend",`<p class="small mute" style="text-align:center;margin-top:8px">I listen to one string at a time for its note. I can't see your fingers, so the finger I name is my best guess from which note was missing.</p>`);
  resultCTA(ok,()=>{alive=true;ready()},()=>done({pass:ok}),{againLabel:ok?"↻ Check again":"Check again"})}
 ready()}

/* ---------- block: one-minute changes ---------- */
function changesBlock(el,cfg,done){const pair=cfg.pair;let iv=null,un=null,count=0,live=false,left=60;
 function ready(){const b=best(pair);el.innerHTML=`<p class="kick">${esc(cfg.kick||"Chord change of the day")}</p><h1>${esc(pair[0])} ⇄ ${esc(pair[1])}</h1><p class="line">One minute. Strum once per chord and count every clean change. ${b?`Your best is ${b}.`:""} ${GOAL} makes a song flow.</p>
  <div class="pair">${moveSVG(pair[0],pair[1],210)}</div><div class="timer" data-t style="display:none">1:00</div><div class="cue" data-cue></div>`;setCTA("Start 1 minute",start,cfg.skippable?{sec:"Skip for today",secFn:()=>{halt();done({skip:true})}}:null)}
 const halt=()=>{clearInterval(iv);un&&un();un=null;activeStop=null};
 async function start(){stopAll();live=await micReady();E.ac();left=cfg.secs||60;count=0;const t=el.querySelector("[data-t]"),cue=el.querySelector("[data-cue]");t.style.display="";t.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
  if(live){L.setChords(pair,0);let h=[],stable=null;cue.textContent="Changes heard: 0";un=L.on_("chord",c=>{if(!c||!c.n||c.score<0.72){h=[];return}h.push(c.n);if(h.length>3)h.shift();if(h.length===3&&h.every(x=>x===c.n)&&c.n!==stable){if(stable){count++;cue.textContent="Changes heard: "+count}stable=c.n}})}
  activeStop=()=>{clearInterval(iv);un&&un();un=null};setCTA("Stop",()=>{stopAll();ready()},{cls:"stop"});
  iv=setInterval(()=>{left--;t.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");if(left<=0){halt();E.tone(880);confirm()}},1000)}
 function confirm(){let n=live&&count?count:(best(pair)||15);el.innerHTML=`<p class="kick">Time!</p><h1>How many clean changes?</h1><p class="line">${live&&count?`I counted ${count}. Correct it if I'm off.`:"Set the number you counted."}</p><div class="step"><button data-m aria-label="One less">−</button><b data-n>${n}</b><button data-p aria-label="One more">+</button></div>`;
  const show=()=>el.querySelector("[data-n]").textContent=n;el.querySelector("[data-m]").onclick=()=>{n=Math.max(1,n-1);show()};el.querySelector("[data-p]").onclick=()=>{n=Math.min(120,n+1);show()};
  setCTA("Save",()=>{const prev=best(pair);S.logs.push({p:pair[0]+"|"+pair[1],n,d:today()});if(S.logs.length>1500)S.logs=S.logs.slice(-1500);save();const up=n-prev;
   el.innerHTML=`<div class="verdict ${n>=GOAL||up>0?"pass":""}"><div class="num">${n}</div><div class="big" style="font-size:30px">${n>=GOAL?"✓ That change is song-ready":prev&&up>0?`Up ${up} from your best`:prev?`Your best is still ${prev}`:"That's your starting number"}</div></div><p class="line" style="text-align:center">${n>=GOAL?"Fast enough to use in a song without thinking.":`${GOAL-n} to go. One minute a day moves this faster than anything else.`}</p>`;
   el.insertAdjacentHTML("beforeend",`<p class="small mute" style="text-align:center;margin-top:8px">${live&&count?`I counted a change each time the chord I heard switched and held. I can't tell whether every string rang, so the number you saved is the one that counts.`:"This is your own count. Nothing was measured."}</p>`);
   speak(n>=GOAL?"Song ready.":up>0&&prev?"New best.":"Saved.");resultCTA(true,()=>ready(),()=>done({pass:true,n}),{againLabel:"↻ Another minute"})})}
 ready()}

/* ---------- blocks: tune, info ---------- */
function tuneBlock(el,cfg,done){el.innerHTML=`<p class="kick">First things first</p><h1>Tune up</h1><div id="tb" style="margin-top:8px"></div>`;const stop=tunerWidget(el.querySelector("#tb"),{embed:true,onAll:()=>{speak("All six in tune.");setCTA("Next →",()=>{stop();done({pass:true})},{cls:"go"})}});
 activeStop=stop;const fin=()=>{stop();done({pass:true})};
 if(L&&L.on)setCTA("I'm in tune →",fin);else setCTA(micCapable()?"Start tuner":"I'm in tune",micCapable()?()=>{el.querySelector("#tb [data-go]").click();setCTA("I'm in tune →",fin)}:()=>done({pass:true}),micCapable()?{sec:"Already in tune",secFn:fin}:null)}
function infoBlock(el,cfg,done){el.innerHTML=`<p class="kick">${esc(cfg.kick||"")}</p><h1>${esc(cfg.title)}</h1><p class="line">${esc(cfg.line)}</p>${cfg.html||""}`;setCTA(cfg.cta||"Let's go",()=>done({pass:true}))}

/* ---------- AI coach ---------- */
let samp=null,sampImg=false;
async function blobB64(b){return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(",")[1]);f.readAsDataURL(b)})}
async function tutorAsk(prompt,images,out){if(!samp&&CFG.tutorUrl){if(!(await jwt())){out.innerHTML='Log in under <a href="#more">More</a> to use your coach.';return}out.textContent="Thinking…";
  try{const imgs=[];for(const b of (images||[]).slice(0,4))imgs.push(await blobB64(b));const j=await hostedCall({prompt,images:imgs});out.innerHTML=j&&j._ok?md(j.text||""):esc((j&&j.error)||"The tutor couldn't answer.")}catch(e){out.textContent="The tutor couldn't be reached."}return}
 if(!samp){out.textContent="The tutor isn't connected in this version yet.";return}out.textContent="Thinking…";
 try{const r=await samp(prompt,{images:images&&images.length&&sampImg?images:undefined,modelTier:"default",cache:false,onText:({text})=>{out.innerHTML=md(text)}});out.innerHTML=md(r.text)}
 catch(e){out.textContent=e&&e.code==="rate_limited"?"The tutor needs a short break. Try again in a minute.":"The tutor couldn't answer this time."}}
const md=t=>esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
const PROFILE="Student: left-handed person playing a right-handed acoustic guitar, so he strums with his non-dominant hand. About 6 months of playing. Knows basic open chords but changes are slow and strumming is his weakest skill. He is a personal trainer, so training analogies (reps, progressive overload, motor learning) land well. He learns visually. Be warm but direct, like an in-person teacher. No disclaimers.";
/* ---------- mic check + tuner ---------- */
function micCheckWidget(el){
 el.innerHTML=`<div class="row" style="justify-content:space-between"><button class="pri" data-mc>🎙 Start mic check</button><span>Strums heard: <b data-oc style="font:700 30px/1 'Barlow Condensed'">0</b> <span class="dot" data-dot></span></span></div>
 <div class="lvl" style="margin-top:10px"><i data-ml></i><em data-gm></em></div><p class="small mute" style="margin:4px 0 0" data-mt>The bar is what the mic hears. Only sounds that pass the marker count as a strum, so talking and small noises are ignored.</p>
 <div class="row" style="margin-top:10px"><button data-teach>Calibrate again</button><span class="small" data-tm>${S.calib?`Calibrated ${esc(S.calib.d)}.`:""}</span></div>`;
 const q=s=>el.querySelector(s);let u=[],n=0,lv=0,gate=0,raf=0,on=false;
 const paint=()=>{if(!on)return;q("[data-ml]").style.width=Math.min(100,Math.sqrt(lv)*140)+"%";q("[data-gm]").style.left=Math.min(100,Math.sqrt(gate)*140)+"%";lv*=0.92;raf=requestAnimationFrame(paint)};
 const stop=()=>{on=false;u.forEach(f=>f());u=[];cancelAnimationFrame(raf);q("[data-mc]").textContent="🎙 Start mic check"};
 const start=async()=>{if(!(await micReady()))return false;on=true;n=0;q("[data-oc]").textContent="0";q("[data-mc]").textContent="Stop mic check";
  u.push(L.on_("onset",()=>{n++;q("[data-oc]").textContent=n;const d=q("[data-dot]");d.classList.add("hit");setTimeout(()=>d.classList.remove("hit"),150)}),L.on_("level",v=>{lv=Math.max(lv,v.lev);gate=v.gate}));paint();return true};
 q("[data-mc]").onclick=()=>on?stop():start();
 q("[data-teach]").onclick=async()=>{stop();S.calib=null;if(await micReady())q("[data-tm]").textContent="Saved. Start the mic check and try it: talk, tap the table, then strum."};
 return stop}

/* ---------- tuner ----------
   Works like a clip-on tuner: it shows whatever it hears straight away and the needle follows the peg as you turn it.
   Readings come ~30 times a second; a 3-reading median drops stray ones; a string counts as tuned after 0.4 s inside ±4 cents. */
function tunerWidget(el,o){o=o||{};const NAMES=["E","A","D","G","B","E"],NUM=[6,5,4,3,2,1],FULL=["low E","A","D","G","B","high E"],OPEN=E.OPEN;
 el.innerHTML=`<div class="tuner"><div class="tstr">${NAMES.map((n,i)=>`<button data-s="${i}" aria-label="String ${NUM[i]}, ${FULL[i]}"><b>${n}</b><small>${NUM[i]}</small></button>`).join("")}</div>
 <div class="tface"><div class="tnote" data-n>&nbsp;</div><div class="tcents"><b data-c>&nbsp;</b><small data-cu></small></div></div>
 <div class="gauge" aria-hidden="true"><div class="gz"></div>${[-40,-30,-20,-10,10,20,30,40].map(c=>`<i style="left:${50+c}%"></i>`).join("")}<b class="gc"></b><div class="needle" data-nd></div></div>
 <div class="row small mute" style="justify-content:space-between"><span>♭ too low</span><span data-hz></span><span>too high ♯</span></div>
 <div class="tmsg" data-m>Tap start, then pluck one string</div><div class="small mute" data-sub style="text-align:center;min-height:1.4em">&nbsp;</div>
 <div class="lvl" style="margin-top:8px" aria-hidden="true"><i data-tl></i></div><div class="small" data-ms style="text-align:center;margin-top:4px;min-height:1.4em">Mic off</div>
 <div class="row" style="margin-top:10px;${o.embed?"display:none":""}"><button class="pri" data-go style="min-height:52px;flex:1">🎙 Start tuner</button></div>
 <p class="small mute" data-mode style="margin:8px 0 0;text-align:center">It finds the string you pluck. Tap a letter to stay on one string.</p></div>`;
 const q=s=>el.querySelector(s),root=q(".tuner"),btns=[...el.querySelectorAll("[data-s]")],nd=q("[data-nd]");
 let un=[],lock=null,cur=-1,sm=0,h3=[],cand=-1,candN=0,lastGood=0,lastT=0,okT=0,isOk=false,tuned=new Set(),rmsH=[],pluckT=-9,pos=0,raf=0,on=false,shown=false;
 const mark=()=>btns.forEach((b,j)=>{b.classList.toggle("cur",j===cur);b.classList.toggle("done",tuned.has(j));b.classList.toggle("lock",j===lock)});
 const idleMsg=()=>!on?"Tap start, then pluck one string":lock===null?"Pluck a string":`Pluck the ${FULL[lock]} string`;
 function idle(){cur=-1;h3=[];cand=-1;candN=0;okT=0;isOk=false;shown=false;root.classList.remove("tin","live");q("[data-n]").textContent=lock!==null?NAMES[lock]:"\u00a0";q("[data-c]").innerHTML="&nbsp;";q("[data-cu]").textContent="";q("[data-m]").textContent=idleMsg();q("[data-hz]").textContent="";mark()}
 btns.forEach((b,i)=>b.onclick=()=>{lock=lock===i?null:i;q("[data-mode]").textContent=lock===null?"It finds the string you pluck. Tap a letter to stay on one string.":`Staying on string ${NUM[lock]} (${FULL[lock]}). Tap it again to go back to automatic.`;idle()});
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
  lastGood=now;goodW=W();shown=true;root.classList.add("live");
  isOk=Math.abs(sm)<=(isOk?6:4);okT=isOk?okT+dt:Math.max(0,okT-dt*2);
  if(okT>=0.4&&!tuned.has(cur)){tuned.add(cur);mark();try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}if(tuned.size===6&&o.onAll)o.onAll()}
  const r=Math.round(sm),nxt=[0,1,2,3,4,5].find(i=>!tuned.has(i));root.classList.toggle("tin",isOk);q("[data-n]").textContent=NAMES[cur];q("[data-c]").textContent=(r>0?"+":r<0?"−":"")+Math.abs(r);q("[data-cu]").textContent="cents";
  q("[data-m]").textContent=isOk?"In tune ✓":sm<0?(sm<-60?"Far too low: keep tightening":"Too low: tighten"):(sm>60?"Far too high: keep loosening":"Too high: loosen");
  q("[data-sub]").textContent=isOk&&tuned.has(cur)?(nxt===undefined?"All six strings are in tune":`Next: the ${FULL[nxt]} string`):Math.abs(sm)>110&&lock===null?"Not the string you plucked? Tap its letter above.":"\u00a0";
  q("[data-hz]").textContent=`${p.f.toFixed(1)} Hz · target ${OPEN[cur].toFixed(1)}`}
 /* live mic status under the needle, so "it hears nothing" is never a mystery */
 let lv=0,pk=0,lvT=0,msT=0,goodW=0;const W=()=>performance.now()/1000;const onLevel=v=>{lv=Math.max(lv,v.lev);pk=Math.max(pk,v.lev);lvT=W()};
 function micStatus(){const t=W();if(t-msT<0.3)return;msT=t;const el2=q("[data-ms]"),i=L.info?L.info():{health:L.on?"ok":"off"};let m,warn=false;
  if(!on)m="Mic off";else if(i.health==="silent"){m="The phone sends pure silence (no mic signal at all). Tap the red bar.";warn=true;if(shown)idle()}else if(i.health==="paused"){m="iPhone has paused the mic for a moment. It comes back by itself.";warn=true}else if(i.health==="stalled"){m="Reconnecting the mic…";warn=true}else if(i.health!=="ok"){m="The mic stopped. Tap the red bar to turn it back on.";warn=true;if(shown)idle()}
  else if(t-lvT>1.2){m="Mic is on, but no sound is coming in. Tap Stop, then Start again.";warn=true}
  else if(pk<0.003)m="Listening… it's very quiet here. Pluck a string near the phone.";
  else if(t-goodW<1)m="Listening · hearing your guitar";
  else m="Listening · hearing sound, but no clear note yet. Pluck one string and let it ring.";
  pk*=0.5;el2.textContent=m+(on&&i.sr?` · ${Math.round(i.sr/1000)} kHz`:"");el2.style.color=warn?"var(--hot)":""}
 const paint=()=>{if(!on)return;const tgt=shown&&cur>=0?Math.max(-50,Math.min(50,sm)):0;pos+=(tgt-pos)*0.3;nd.style.left=(50+pos)+"%";q("[data-tl]").style.width=Math.min(100,Math.sqrt(lv)*140)+"%";lv*=0.9;micStatus();raf=requestAnimationFrame(paint)};
 const stop=()=>{if(!on)return;on=false;un.forEach(f=>f());un=[];cancelAnimationFrame(raf);q("[data-go]").textContent="🎙 Start tuner";q("[data-tl]").style.width="0";msT=0;micStatus();idle()};
 const begin=()=>{if(on)return;on=true;lvT=W();q("[data-go]").textContent="Stop tuner";idle();un.push(L.on_("pitch",onPitch),L.on_("level",onLevel));paint()};
 q("[data-go]").onclick=async()=>{if(on){stop();return}if(!(await micReady({noSetup:true})))return;begin()};
 /* the mic may already be on from earlier, but it may also have died while the phone slept: check it before trusting it */
 if(L&&L.on){begin();if(L.health!=="ok")L.ensure().catch(()=>{})}
 return stop}


/* ---------- session planner ---------- */
function songCfg(s,lvl,secI){const ps=pracSecs(s),sec=ps[secI%ps.length],key=lvKey(s.id,lvl),i=SONGS.indexOf(s);
 return{key,kick:`${s.t} · ${LEVELS[lvl].n}${ps.length>1?" · "+sec.n:""}`,title:levelName(s,lvl),capo:s.capo,bars:sec.bars,pats:levelPats(s,lvl,sec.bars),bpm:startBpm(s,lvl),cap:s.bpm,secs:60,cons:lvl===1?70:75,
  line:lvl===1?"Strum once on each chord and let it ring. Use the time to get the next shape ready.":lvl===2?"Steady downs. Keep strumming through the changes, even if a chord arrives late.":s.tip,
  onPass:()=>{const was=S["u"+s.id+lvl];S["u"+s.id+lvl]=1;if(was)return"";const m=[];if(lvl===2&&SONGS[i+1])m.push(`Next up: ${SONGS[i+1].t}.`);if(lvl<3&&levelOpen(s,lvl+1))m.push(`Level ${lvl+1} of this song is now open.`);return m.join(" ")}}}
function weakPair(s){const p=[...s.pairs].sort((a,b)=>best(a)-best(b))[0];if(p&&best(p)<GOAL)return p;const n=SONGS[SONGS.indexOf(s)+1];if(n){const q=[...n.pairs].sort((a,b)=>best(a)-best(b))[0];if(q&&best(q)<GOAL)return q}return null}
function buildPlan(){if(!S.placed)return[
  {k:"info",t:"Welcome",m:0,kick:"Day one",title:"Let's find your level",line:"Four short tests, about five minutes. I listen, then build your plan around what I hear.",cta:"Start"},
  {k:"loop",id:"pl1",t:"Strum test: down-ups",m:1,cfg:{key:"pl1",kick:"Test 1 of 4",title:"Down-ups on muted strings",line:"Lay your fretting hand flat across the strings so they only click. Strum down-up along with the pick.",pat:"pend",bpm:80,nb:8,muted:true,cons:80,fixed:true,oneTry:true}},
  {k:"loop",id:"pl2",need:"pl1",t:"Strum test: folk strum",m:1,cfg:{key:"pl2",kick:"Test 2 of 4",title:"The folk strum",line:"Still muted. Beat 3 is an air swing: the hand goes down but misses the strings.",pat:"folk",bpm:80,nb:8,muted:true,cons:75,fixed:true,oneTry:true}},
  {k:"changes",t:"Changes: D ⇄ A",m:1,pair:["D","A"],kick:"Test 3 of 4"},{k:"changes",t:"Changes: G ⇄ C",m:1,pair:["G","C"],kick:"Test 4 of 4"},{k:"placed",t:"Your plan",m:0}];
 const P=[{k:"tune",t:"Tune up",m:1}],lr=lastRung(),nr=nextRung(),fs=focusSong(),g=songGoal(fs),day=Object.keys(S.days).length;
 P.push({k:"warm",rung:lr.id,t:"Warm-up: "+PAT[lr.pat].n.toLowerCase(),m:2});
 if(nr)P.push({k:"rung",rung:nr.id,t:"New skill: "+nr.t.toLowerCase(),m:3});
 fs.chords.filter(c=>!S.chords[c]).slice(0,2).forEach(c=>P.push({k:"doctor",chord:c,t:"Chord check: "+c,m:1}));
 const wp=weakPair(fs);if(wp)P.push({k:"changes",t:`Changes: ${wp[0]} ⇄ ${wp[1]}`,m:2,pair:wp});
 P.push({k:"song",song:fs.id,lvl:g,sec:day,t:`${fs.t}: ${LEVELS[g].n.toLowerCase()}`,m:3});
 const prev=SONGS.filter((s,i)=>songOpen(i)&&s!==fs&&[1,2,3].some(l=>levelOpen(s,l)&&!lvPass(s.id,l))).pop();
 if(prev)P.push({k:"song",song:prev.id,lvl:songGoal(prev),sec:day,t:`${prev.t}: ${LEVELS[songGoal(prev)].n.toLowerCase()}`,m:3});else P.push({k:"song",song:fs.id,lvl:g,sec:day+1,t:`${fs.t}: once more`,m:3});
 return P}
const planMin=p=>p.reduce((a,b)=>a+(b.m||0),0);
function runBlock(el,b,done){
 if(b.k==="info")return infoBlock(el,b,done);if(b.k==="tune")return tuneBlock(el,b,done);if(b.k==="loop")return loopBlock(el,b.cfg,done);
 if(b.k==="warm"){const R=rung(b.rung);return loopBlock(el,{key:"rung:"+R.id,kick:"Warm-up",title:PAT[R.pat].n,line:"Muted strings, loose wrist. Follow the pick and keep the hand swinging.",pat:R.pat,muted:true,bpm:R.bpm,secs:45,cons:80,cap:130,skippable:true},done)}
 if(b.k==="rung")return rungBlock(el,b,done);if(b.k==="doctor")return doctorBlock(el,b,done);if(b.k==="changes")return changesBlock(el,Object.assign({skippable:S.placed},b),done);
 if(b.k==="song"){const s=song(b.song);return loopBlock(el,Object.assign(songCfg(s,b.lvl,b.sec||0),{skippable:true}),done)}
 if(b.k==="placed")return placedBlock(el,b,done);done({skip:true})}
function placedBlock(el,b,done){const P=S.sess.plan,res=S.sess.res,ix=id=>P.findIndex(x=>x.id===id),p1=res[ix("pl1")]==="pass",p2=res[ix("pl2")]==="pass";
 if(p1){S.rung.r1=S.rung.r1||{d:today()};S.rung.r2=S.rung.r2||{d:today()}}if(p2){["r3","r4","r5"].forEach(r=>S.rung[r]=S.rung[r]||{d:today()})}S.placed=true;save();const nr=nextRung(),fs=focusSong();
 el.innerHTML=`<p class="kick">Your plan</p><h1>${p2?"Your strumming hand is ahead of where I expected":p1?"Solid swing. We build the patterns next":"We start with the strumming hand"}</h1>
 <p class="line">${p2?"You can already play the folk strum on muted strings, so we go straight to songs and speed.":p1?"Your down-ups are steady. Next come the patterns that make songs sound like songs.":"That's the right place to start: a steady strumming hand makes everything else easier."}</p>
 <div class="path">${RUNGS.map(r=>`<div class="pr ${S.rung[r.id]?"done":r===nr?"cur":""}"><span class="ck">${S.rung[r.id]?"✓":""}</span><span><b>${esc(r.t)}</b>${r===nr?` <span class="chip">you start here</span>`:""}</span></div>`).join("")}</div>
 <p class="line">Chord changes: D ⇄ A at <b>${best(["D","A"])||"–"}</b> a minute, G ⇄ C at <b>${best(["G","C"])||"–"}</b>. First song: <b>${esc(fs.t)}</b>.</p>`;
 speak("Here's your plan.");setCTA("Start your first session",()=>{S.days[today()]=S.days[today()]||{n:1,of:1};S.sess={d:today(),plan:buildPlan(),i:0,res:[]};save();session()},{sec:"That's enough for today",secFn:()=>{S.days[today()]={n:1,of:1};S.sess={d:today(),plan:buildPlan(),i:0,res:[]};save();location.hash="today"}})}

/* ---------- session runner ---------- */
function nav(n){document.querySelectorAll("#tabs a").forEach(a=>a.classList.toggle("cur",a.dataset.n===n))}
function mode(sess){document.body.classList.toggle("session",!!sess);if(!sess)$("#segs").innerHTML=""}
function ensureSess(force){if(force||!S.sess||S.sess.d!==today()){S.sess={d:today(),plan:buildPlan(),i:0,res:[]};save()}return S.sess}
function session(){const ss=ensureSess();mode(true);scrollTo(0,0);
 while(ss.i<ss.plan.length&&ss.plan[ss.i].need&&ss.res[ss.plan.findIndex(x=>x.id===ss.plan[ss.i].need)]!=="pass"){ss.res[ss.i]="na";ss.i++}
 $("#segs").innerHTML=ss.plan.map((b,i)=>`<i class="${ss.res[i]==="pass"?"d":ss.res[i]==="miss"||ss.res[i]==="skip"?"m":i===ss.i?"c":""}"></i>`).join("");
 $("#prev").style.visibility=backFn()?"visible":"hidden";
 if(ss.i>=ss.plan.length)return summary();const b=ss.plan[ss.i];
 runBlock(view,b,r=>{stopAll();const was=ss.res[ss.i],now=r.skip?"skip":r.pass===false?"miss":"pass";
  /* a pass earlier today stays a pass if a later retry goes worse */
  ss.res[ss.i]=was==="pass"?"pass":was==="miss"&&now==="skip"?"miss":now;if(ss.ret!=null){ss.i=ss.ret;ss.ret=null}else ss.i++;save();session()})}
/* Back: the exercise before this one in today's session (null outside a session or on the first one) */
function backFn(){if(soloOn||!document.body.classList.contains("session"))return null;const ss=S.sess;if(!ss||ss.d!==today())return null;let j=Math.min(ss.i,ss.plan.length)-1;while(j>=0&&ss.res[j]==="na")j--;if(j<0)return null;
 return()=>{stopAll();ss.i=j;ss.ret=null;save();session()}}
/* Redo one exercise from the summary, then come back to the summary */
function redo(j){const ss=S.sess;stopAll();ss.ret=ss.plan.length;ss.i=j;save();session()}
function summary(){const ss=S.sess,real=ss.plan.map((b,i)=>[b,ss.res[i]]).filter(([b,r])=>r!=="na"&&b.k!=="info"&&b.k!=="placed"),ok=real.filter(([,r])=>r==="pass").length;
 if(ok>0)S.days[today()]={n:ok,of:real.length};ss.done=true;save();const nr=nextRung(),fs=focusSong(),miss=real.filter(([,r])=>r!=="pass");
 const good=real.filter(([b,r])=>r==="pass"&&(b.k==="rung"||b.k==="song")).map(([b])=>b.t.replace(/^New skill: /,""))[0];
 view.innerHTML=`<p class="kick">${streak()>1?`🔥 ${streak()} days in a row`:"Session finished"}</p><h1>${ok===real.length?"That's a full session":ok?`${ok} of ${real.length} done`:"Nothing passed today"}</h1>
 <p class="line">${ok?`${good?`Today's win: ${esc(good)}. `:""}${miss.length?`Coming back tomorrow: ${esc([...new Set(miss.map(([b])=>b.t.replace(/: once more$/,"")))].slice(0,2).join(" and "))}.`:nr?`Tomorrow: ${esc(nr.t.toLowerCase())}.`:`Tomorrow: ${esc(fs.t)}, ${LEVELS[songGoal(fs)].n.toLowerCase()}.`}`:"That happens. A skipped block doesn't count as done, so today stays open. Even five minutes tomorrow keeps things moving."}</p>
 <div class="tiles">${real.map(([b,r])=>`<div class="tile ${r==="pass"?"done":"miss"}"><span class="ic">${r==="pass"?"✓":r==="skip"?"–":"○"}</span><span><b>${esc(b.t)}</b><span class="s">${r==="pass"?"done":r==="skip"?"skipped, comes back tomorrow":"not yet, comes back tomorrow"}</span></span><button class="small" data-redo="${ss.plan.indexOf(b)}" aria-label="Do ${esc(b.t)} again">${r==="pass"?"↻ Again":"Try now"}</button></div>`).join("")}</div>
 <p class="small mute" style="text-align:center">Want another go at something? Tap it. You come back here after.</p>`;
 view.querySelectorAll("[data-redo]").forEach(x=>x.onclick=()=>redo(+x.dataset.redo));
 speak(ok?"Good session. See you tomorrow.":"See you tomorrow.");setCTA("Done",()=>{location.hash="today"},{cls:"go"})}

/* ---------- today ---------- */
function coachLine(){const days=Object.keys(S.days).sort(),last=days[days.length-1],sk=streak(),ss=S.sess&&S.sess.d===today()?S.sess:null,nr=nextRung(),fs=focusSong();
 if(!S.placed)return"Before we start, I want to hear where you are. Then I'll build your plan around it.";
 if(ss&&ss.done)return`Done for today${sk>1?`, ${sk} days in a row`:""}. Tomorrow: ${nr?nr.t.toLowerCase():fs.t+", "+LEVELS[songGoal(fs)].n.toLowerCase()}.`;
 const gap=last?Math.round((new Date(today())-new Date(last))/864e5):0;const focus=nr?`Today's new skill: ${nr.t.toLowerCase()}.`:`Today we push ${fs.t}.`;
 if(gap>2)return`It's been ${gap} days. No drama: we ease back in with the warm-up. ${focus}`;if(sk>1)return`Day ${sk+1} in a row if you play today. ${focus}`;return focus}
function todayView(){nav("today");mode(false);const ss=S.sess&&S.sess.d===today()?S.sess:null,plan=ss?ss.plan:buildPlan(),sk=streak(),prog=ss&&ss.i>0&&!ss.done,ms=missingStars();
 view.innerHTML=`<div class="row sp"><span class="kick">${new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"})}</span>${sk?`<span class="chip">🔥 ${sk} day${sk>1?"s":""}</span>`:""}</div>
 <h1 style="margin-top:6px">${esc(coachLine())}</h1>
 <div class="tiles">${plan.filter(b=>b.k!=="info"&&b.k!=="placed").map(b=>{const r=ss?ss.res[ss.plan.indexOf(b)]:null;return `<div class="tile ${r==="pass"?"done":r&&r!=="na"?"miss":""}"><span class="ic">${r==="pass"?"✓":r==="skip"?"–":""}</span><span><b>${esc(b.t)}</b></span><span class="s small mute">${b.m?b.m+" min":""}</span></div>`}).join("")}</div>
 ${window.GLM?GLM.todayCard():""}
 ${ms.length?`<div class="card" style="margin-top:12px"><h3>Missing stars</h3><p class="small mute" style="margin:2px 0 0">Your weakest parts in songs you've played. Practise one, then Play the song to win the stars.</p><div class="smap">${ms.map((m,k)=>`<div class="pr2"><span><b>${esc(m.s.t)}</b><br><span class="small">${esc(m.n)}</span></span><span class="small">${m.b<0?`<span class="mute">not played</span>`:`<span class="stars">${starTxt(stars(m.b))}</span> ${m.b}%`}</span><button data-ms="${k}" aria-label="Practise ${esc(m.n)}">⟳</button></div>`).join("")}</div></div>`:""}
 <div class="row" style="justify-content:center"><a class="link" href="#path">Your path</a><button class="link" id="askc">Ask your coach</button></div>`;
 $("#askc").onclick=()=>askSheet("today's plan");if(window.GLM)GLM.wireToday(view,()=>back("today"));
 view.querySelectorAll("[data-ms]").forEach(b=>b.onclick=()=>{const m=ms[+b.dataset.ms],lv=(S.paLvl&&S.paLvl[m.s.id])||songGoal(m.s);solo(el=>playBlock(el,m.s,{lvl:lv,loop:m.i,mode:"practice",wait:false},()=>back("today")))});
 setCTA(ss&&ss.done?"Play another session":prog?"Continue session":`Start · about ${Math.max(5,planMin(plan))} min`,()=>{if(ss&&ss.done)ensureSess(true);else ensureSess();location.hash="session"})}
function pathView(){nav("today");mode(false);setCTA(null);const nr=nextRung();
 view.innerHTML=`<a class="link" href="#today">← Today</a><h1>Your path</h1><h2 style="margin-top:14px">Strumming ladder</h2><div class="path">${RUNGS.map(r=>`<div class="pr ${S.rung[r.id]?"done":r===nr?"cur":""}"><span class="ck">${S.rung[r.id]?"✓":""}</span><span><b>${esc(r.t)}</b><br><span class="small mute">${esc(PAT[r.pat].say)}</span></span></div>`).join("")}</div>
 <h2 style="margin-top:14px">Songs</h2><div class="path">${SONGS.map((s,i)=>`<div class="pr ${lvPass(s.id,3)?"done":songOpen(i)?"cur":""}"><span class="ck">${lvPass(s.id,3)?"✓":songOpen(i)?"":"🔒"}</span><span><b>${esc(s.t)}</b><br><span class="lv3">${[1,2,3].map(l=>`<i class="${lvPass(s.id,l)?"on":""}"></i>`).join("")}</span></span></div>`).join("")}</div>
 <h2 style="margin-top:14px">Chord changes</h2><p class="small mute">Best clean changes in one minute. ${GOAL} is song-ready.</p><div class="path">${[...new Map(SONGS.flatMap(s=>s.pairs).map(p=>[p.join("|"),p])).values()].filter(p=>best(p)).map(p=>`<div class="pr ${best(p)>=GOAL?"done":""}"><span class="ck">${best(p)>=GOAL?"✓":""}</span><span><b>${esc(p[0])} ⇄ ${esc(p[1])}</b> · ${best(p)}</span></div>`).join("")||`<p class="small mute">None measured yet.</p>`}</div>`}

/* ---------- songs: a guided play-along, start to finish ----------
   The song moves past a playhead: chords and strum arrows arrive in time, the next chord shows a few beats early,
   his own lyrics sit under the lane with the word he's on lit up.
   Two modes, as in Yousician: Practice (loop any part, speed 50–100% that adjusts itself, or wait mode where the song stops at each
   chord until he strums) and Play (the whole song, scored; only Play saves stars and unlocks songs).
   The mic marks every strum as it lands, each part gets its own mark, and the end shows a score. */
const SPEED_MIN=50,SPEED_MAX=100;
const CLKL={all:"🔔 Click: every beat",alt:"🔔 Click: every other bar",off:"🔕 Click: off"},FDL=["Lane: everything","Lane: chord names only","Lane: part names only"];
const pa=id=>{S.pa=S.pa||{};return S.pa[id]||(S.pa[id]={best:{},runs:0})};
const pracSecs=s=>{const seen=new Set();return s.secs.filter(x=>!x.inst).concat(s.secs.filter(x=>x.inst)).filter(x=>{const k=JSON.stringify(x.bars);if(seen.has(k))return false;seen.add(k);return true})};
function songTimeline(s){const txt=(S.sheets||{})[s.id]||s.sheet;let sh=null;if(txt&&!s.inst){try{sh=GLS.prepare(s,txt)}catch(e){sh=null}}
 let tl=GLS.buildTimeline(s,sh);if(!tl.bars.length)tl=GLS.buildTimeline(s,null);tl.sheet=sh;return tl}
const stars=p=>p>=92?3:p>=80?2:p>=60?1:0;
const starTxt=n=>"★★★".slice(0,n)+"☆☆☆".slice(0,3-n);
const HUE={};const hueOf=c=>{if(HUE[c]==null){const base=bare0(c);let h=0;for(const ch of base)h=(h*31+ch.charCodeAt(0))%360;HUE[c]=h}return HUE[c]};
const bare0=c=>String(c).replace(/\s*\(.*\)$/,"");

/* ---------- song course: one song, step by step (Yousician's Song Courses) ----------
   chords → the hardest change → walk through in wait mode → each part to ★★ in Practice → the whole song in Play.
   Steps 3–5 are per level, because each level has its own strum. */
const crs=(id,lvl)=>{S.course=S.course||{};const k=id+":"+lvl;const c=S.course[k]||(S.course[k]={walk:0,prac:{},play:0});c.prac=c.prac||{};return c};
const uniqParts=tl=>{const seen=new Map();tl.secs.forEach((x,i)=>{if(!seen.has(x.sec))seen.set(x.sec,i)});return[...seen.entries()]};
function courseSteps(s,lvl,back){const tl=songTimeline(s),c=crs(s.id,lvl),parts=uniqParts(tl),todo=s.chords.filter(ch=>CH[ch]&&!S.chords[ch]),hard=s.pairs.length?[...s.pairs].sort((a,b)=>best(a)-best(b))[0]:null,weak=parts.find(([nm])=>(c.prac[nm]||0)<80);
 return[
  {t:"Learn the chords",d:todo.length?`${s.chords.length-todo.length} of ${s.chords.length} checked · next: ${todo[0]}`:`${s.chords.join(" · ")} all checked`,done:!todo.length,run:()=>solo(el=>doctorBlock(el,{chord:todo[0]||s.chords[0]},back))},
  {t:"Practise the hardest change",d:hard?`${hard[0]} ⇄ ${hard[1]}: best ${best(hard)||"–"} a minute · aim for 20`:"No changes to practise",done:!hard||best(hard)>=20,run:()=>hard?solo(el=>changesBlock(el,{pair:hard,kick:s.t+" · the hardest change"},back)):toast("This song has no chord changes to practise.")},
  {t:"Walk through it",d:c.walk?"Done. The song waited at every chord.":"The song stops at every chord until you strum it.",done:!!c.walk,run:()=>solo(el=>playBlock(el,s,{lvl,mode:"practice",wait:true},back))},
  {t:"Practise each part to ★★",d:`${parts.filter(([nm])=>(c.prac[nm]||0)>=80).length} of ${parts.length} parts at 80% on time${weak?` · next: ${tl.secs[weak[1]].n}`:""}`,done:!weak,run:()=>solo(el=>playBlock(el,s,{lvl,mode:"practice",wait:false,loop:weak?weak[1]:0},back))},
  {t:"Play the whole song",d:c.play?`Best ${c.play}% on time · ★★ is 80%`:"One scored run, start to finish. ★★ is 80% on time.",done:(c.play||0)>=80,run:()=>solo(el=>playBlock(el,s,{lvl,mode:"play"},back))}]}
/* Missing stars: the weakest parts of songs he has played in Play mode, to win back (Yousician's "Missing Stars") */
function missingStars(){const out=[];SONGS.forEach(s=>{const p=pa(s.id);if(!p.runs)return;let tl;try{tl=songTimeline(s)}catch(e){return}
 uniqParts(tl).forEach(([nm,i])=>{const b=p.best[nm];if(b==null||b<80)out.push({s,i,n:tl.secs[i].n,b:b==null?-1:b})})});return out.sort((a,b)=>(a.b<0?999:a.b)-(b.b<0?999:b.b)).slice(0,3)}

function songsView(){nav("songs");mode(false);setCTA(null);const f=focusSong();
 view.innerHTML=`<h1>Your songs</h1><p class="line">Play any song from start to finish. The chords come to you in time, with your own lyrics underneath.</p>${window.GLM?`<a class="card song" href="#jam" style="margin:10px 0"><span><b>🎸 Jam</b><br><span class="small mute">A band loops the chords. Play anything. No score.</span></span><span class="mute">▶</span></a>`:""}<div class="songs">${SONGS.map((s,i)=>{const p=pa(s.id),bs=Object.values(p.best||{}),avg=bs.length?Math.round(bs.reduce((a,b)=>a+b,0)/bs.length):null;
  return `<a class="card song" href="#song-${s.id}"><span><b>${esc(s.t)}</b>${s===f?` <span class="chip" style="border-color:var(--hot)">Next up</span>`:""}<br><span class="small mute">${esc(s.a)}${s.capo?" · capo "+s.capo:""} · ${s.chords.length} chords${(S.sheets||{})[s.id]?" · 🎤 your lyrics":s.sheet?" · 🎤 lyrics included":s.inst?" · no singing":""}${window.GLM&&GLM.learned(s.id)?" · 🧠 by heart":""}</span></span><span class="small" style="text-align:right">${avg!=null?`<span class="stars">${starTxt(stars(avg))}</span><br><span class="mute">${avg}%</span>`:`<span class="mute">▶</span>`}</span></a>`}).join("")}</div>`}

let curSong=null;
function songView(id){nav("songs");mode(false);const s=song(id);if(!s)return songsView();curSong=id;const tl=songTimeline(s),p=pa(s.id),lv=S.paLvl&&S.paLvl[id]||songGoal(s);
 const toSong=()=>back("song-"+id),steps=courseSteps(s,lv,toSong);if(window.GLM)steps.push(GLM.courseStep(s,()=>solo(el=>GLM.memStep(el,s,toSong))));const nx=steps.findIndex(x=>!x.done);
 const lvlBtns=[1,2,3].map(l=>{const open=levelOpen(s,l);return`<button data-l="${l}" class="${l===lv?"on":""}" ${open?"":"disabled"} title="${open?"":esc("Opens when you pass “"+rung(l===2?"r1":s.need).t+"” on the strumming ladder")}">${l}<small>${esc(levelName(s,l))}</small></button>`}).join("");
 view.innerHTML=`<a class="link" href="#songs">← Songs</a><h1>${esc(s.t)}</h1><p class="line">${esc(s.a)}${s.capo?` · <b>capo ${s.capo}</b>`:""} · about ${s.bpm} BPM${s.simple?" · simplified chart":""}</p>
 <div class="card"><h3>Level</h3><div class="lvsel">${lvlBtns}</div>${[2,3].filter(l=>!levelOpen(s,l)).map(l=>`<p class="small mute">Level ${l} opens when you pass “${esc(rung(l===2?"r1":s.need).t)}” on the strumming ladder (Today).</p>`).join("")}</div>
 <div class="card" style="margin-top:12px"><h3>Learn it step by step <span class="small mute">· level ${lv}</span></h3><div class="smap">${steps.map((x,i)=>`<div class="pr2 ${x.done?"done":""}"><span><b>${x.done?"✓ ":i===nx?"→ ":""}${i+1}. ${esc(x.t)}</b><br><span class="small mute">${esc(x.d)}</span></span><span></span><button data-cs="${i}" aria-label="${esc(x.t)}">${x.done?"↻":"▶"}</button></div>`).join("")}</div>
 ${nx<0?`<p class="small" style="margin:6px 0 0">All ${steps.length} steps done at this level.${lv<3&&levelOpen(s,lv+1)?` Level ${lv+1} is open: pick it above.`:lv<3?` Level ${lv+1} opens when you pass “${esc(rung(lv===1?"r1":s.need).t)}” on the strumming ladder.`:""}</p>`:""}</div>
 <h3 style="margin-top:16px">The song</h3><div class="row" style="margin:6px 0"><button data-pw>⏸ Walk through (waits for you)</button><button data-pm>⟳ Practise with the beat</button></div><p class="small mute">Practice doesn't change your saved stars; Play does. Tap ⟳ to practise one part. ${tl.fromSheet?"Parts come from your lyrics sheet.":""}</p>
 <div class="smap">${tl.secs.map((x,i)=>{const b=p.best[x.sec];const cyc=[...new Set(tl.bars.slice(x.start,x.end).map(b=>b.chords.join("/")))];return`<div class="pr2"><span><b>${esc(x.n)}</b> <span class="small mute">${x.end-x.start} bars</span><br><span class="small">${cyc.slice(0,6).map(esc).join(" · ")}</span></span><span class="small">${b!=null?`<span class="stars">${starTxt(stars(b))}</span>`:""}</span><button data-loop="${i}" aria-label="Loop ${esc(x.n)}">⟳</button></div>`}).join("")}</div>
 <h3 style="margin-top:16px">Chords</h3><p class="small mute">Tap one to check it string by string.</p><div class="chords" style="margin-top:8px">${s.chords.map(c=>`<button data-c="${esc(c)}">${chordSVG(c,84,null)}<span>${esc(c)}${S.chords[c]?" ✓":""}</span></button>`).join("")}</div>
 ${window.GLM?GLM.songCards(s,tl):""}
 ${s.inst?`<p class="small mute" style="margin-top:16px">No singing in this one, so there are no lyrics to add.</p>`:`<h3 style="margin-top:16px">Your lyrics</h3><div data-sheet style="margin-top:8px"></div>`}
 <details class="lim" style="margin-top:16px"><summary>Short loops (the old practice mode)</summary><div class="lvb">${[1,2,3].map(l=>{const open=levelOpen(s,l),st=S.lv[lvKey(s.id,l)];return `<button data-ol="${l}" ${open?"":"disabled"}><span style="color:var(--ink);font-weight:600;font-size:17px">${LEVELS[l].n}: ${esc(levelName(s,l))}<span>${open?(st?`${st.bpm} BPM${st.pass?" · passed":""}`:`starts at ${startBpm(s,l)} BPM`):"locked"}</span></span><b>${st&&st.pass?"✓":open?"▶":"🔒"}</b></button>`}).join("")}</div></details>
 <p class="small mute" style="margin-top:14px">Hear the original: <a href="https://open.spotify.com/search/${encodeURIComponent(s.t+" "+s.a)}" target="_blank" rel="noopener">Spotify</a> · <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.t+" "+s.a)}" target="_blank" rel="noopener">YouTube</a></p>`;
 if(!s.inst)sheetCard(view.querySelector("[data-sheet]"),s);if(window.GLM)GLM.wireSongCards(view,s,toSong);
 const setL=l=>{S.paLvl=S.paLvl||{};S.paLvl[id]=l;save();songView(id)};
 view.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>setL(+b.dataset.l));
 view.querySelectorAll("[data-loop]").forEach(b=>b.onclick=()=>solo(el=>playBlock(el,s,{lvl:lv,loop:+b.dataset.loop,mode:"practice",wait:false},toSong)));
 view.querySelectorAll("[data-cs]").forEach(b=>b.onclick=()=>steps[+b.dataset.cs].run());
 view.querySelector("[data-pw]").onclick=()=>solo(el=>playBlock(el,s,{lvl:lv,mode:"practice",wait:true},toSong));
 view.querySelector("[data-pm]").onclick=()=>solo(el=>playBlock(el,s,{lvl:lv,mode:"practice",wait:false},toSong));
 view.querySelectorAll("[data-ol]").forEach(b=>b.onclick=()=>solo(el=>loopBlock(el,songCfg(s,+b.dataset.ol,0),()=>back("song-"+id))));
 view.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>solo(el=>doctorBlock(el,{chord:b.dataset.c},()=>back("song-"+id))));
 const playIt=()=>solo(el=>playBlock(el,s,{lvl:lv,mode:"play"},toSong));
 if(nx>=0)setCTA(`▶ Step ${nx+1}: ${steps[nx].t}`,steps[nx].run,{sec:"Play the whole song (scored)",secFn:playIt});else setCTA("▶ Play the song (scored)",playIt)}

/* ---------- your lyrics: paste once, see what the app understood ---------- */
function sheetCard(el,s){const own=(S.sheets||{})[s.id]||"",txt=own||s.sheet||"";const find=`https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(s.t+" "+s.a)}`;
 const readout=v=>{if(!v.trim())return`<p class="small mute">Nothing pasted yet.</p>`;const sh=GLS.prepare(s,v),tl=GLS.buildTimeline(s,sh),sm=GLS.summary(s,sh,tl);const m=[];
  if(!tl.lines.length)m.push(`<p class="bad">I couldn't find any lyric lines in that. Paste the words, with or without the chords above them.</p>`);
  else m.push(`<p class="ok">✓ I read <b>${sm.lines} lines</b> in ${esc(sm.parts)}.</p>`);
  if(sm.sheetChords.length){if(sm.shift)m.push(`<p class="amb">This sheet is written in another key. I've moved its chords to this song's shapes${s.capo?` (capo ${s.capo})`:""}.</p>`);
   if(sm.unknown.length)m.push(`<p class="amb">I don't know how to place ${sm.unknown.map(esc).join(", ")}. Those words follow the nearest chord I do know.</p>`);else m.push(`<p class="small">Chords: ${sm.chords.map(esc).join(", ")} ✓</p>`)}
  else if(tl.lines.length)m.push(`<p class="small mute">No chords in the paste, so each line gets the song's usual length.</p>`);
  return m.join("")};
 const edit=()=>{el.innerHTML=`<div class="card"><p class="small" style="margin:0 0 8px"><b>1.</b> <a href="${find}" target="_blank" rel="noopener">Find the song on a chord site</a>, select the words and chords, and copy.<br><b>2.</b> Tap in the box below, then tap <b>Paste</b>.</p>
  <textarea data-tx rows="9" style="width:100%;font-family:ui-monospace,Menlo,monospace;font-size:14px;border-radius:10px;border:1.5px solid var(--line);background:var(--bg);padding:8px" placeholder="Paste here. Chords on the line above the words, or [Am] inside the words, or just the words.">${esc(txt)}</textarea>
  <div class="row" style="margin-top:6px"><button data-pc>Paste from clipboard</button>${own?`<button data-rm>${s.sheet?"Back to the built-in lyrics":"Remove"}</button>`:""}</div><div data-ro style="margin-top:8px">${readout(txt)}</div>
  <div class="row" style="margin-top:8px"><button class="pri" data-sv>Save lyrics</button>${txt?`<button data-cx>Cancel</button>`:""}</div><p class="small mute" style="margin-top:6px">Saved to your own account only. The app never shares it.</p></div>`;
  const ta=el.querySelector("[data-tx]"),ro=el.querySelector("[data-ro]");let t=0;ta.oninput=()=>{clearTimeout(t);t=setTimeout(()=>ro.innerHTML=readout(ta.value),250)};
  ta.addEventListener("paste",()=>setTimeout(()=>ro.innerHTML=readout(ta.value),60));
  el.querySelector("[data-pc]").onclick=async()=>{let v="";try{v=await navigator.clipboard.readText()||""}catch(e){}
   if(!v.trim()){toast("Your phone didn't hand over the clipboard. Tap in the box, hold for a second, and choose Paste.");ta.focus();return}ta.value=v;ro.innerHTML=readout(v)};
  el.querySelector("[data-sv]").onclick=()=>{const v=ta.value.slice(0,20000).trimEnd();S.sheets=S.sheets||{};if(v.trim())S.sheets[s.id]=v;else delete S.sheets[s.id];save();songView(s.id)};
  const cx=el.querySelector("[data-cx]");if(cx)cx.onclick=()=>sheetCard(el,s);const rm=el.querySelector("[data-rm]");if(rm)rm.onclick=()=>{delete S.sheets[s.id];save();songView(s.id)}};
 if(!txt){el.innerHTML=`<p class="small mute" style="margin:0 0 8px">The app doesn't come with lyrics. Paste them in once and they appear under the chords as you play, with the word you're on lit up.</p><button data-add class="pri">Add lyrics</button>`;el.querySelector("[data-add]").onclick=edit;return}
 el.innerHTML=`<div class="card">${!own&&s.sheet?`<p class="small mute" style="margin:0 0 6px">This song comes with its lyrics (a traditional song, free to use). Edit them to sing your own version.</p>`:""}${readout(txt)}<div class="row" style="margin-top:8px"><button data-ed>Edit lyrics</button></div></div>`;el.querySelector("[data-ed]").onclick=edit}

/* ---------- the play-along ---------- */
function playBlock(el,s,o,done){const tl=songTimeline(s);let lvl=o.lvl||1;if(!levelOpen(s,lvl))lvl=1;let play=o.mode==="play";
 const six=!!s.six,C=six?6:8,BW=six?216:224,PH=60;let loopI=play||o.loop==null?null:o.loop,wait=!play&&(o.wait!=null?!!o.wait:!!S.paWait);const st=lvS(lvKey(s.id,lvl),startBpm(s,lvl));
 let pct=Math.max(SPEED_MIN,Math.min(SPEED_MAX,Math.round(st.bpm/s.bpm*100/5)*5));
 let sound=S.paSound||"click",running=false,raf=0,lis=null,stopMeter=null,live=false,secRes={},played=[],passN=0,passStats=[];
 /* musicianship (musician.js): lane fading (0 everything, 1 chord names only, 2 part names only), memory step, peeks,
    listen-then-play rounds, click step-down, and a chord check from the mic */
 let fade0=Math.max(0,Math.min(2,o.fade||0)),fade=fade0,mem=play&&o.mem||0,peeks=0,listenM=!play&&!wait&&!!o.listen,clickM=S.paClick||"all",cw=null,cjs=[],curFd=-1;const cmarks=new Map();
 if(mem)sound="click";
 const lisBar=b=>!!(B&&B.lis&&B.lis[((b%B.N)+B.N)%B.N]),fadeAt=bi=>B.lis?(B.lis[bi]?0:Math.min(2,fade+1)):fade;
 function setFd(f){if(f===curFd)return;curFd=f;el.classList.remove("fd0","fd1","fd2");el.classList.add("fd"+f)}
 const range=()=>loopI!=null?[tl.secs[loopI].start,tl.secs[loopI].end]:[0,tl.bars.length];
  const bpm=()=>Math.round(s.bpm*pct/100);
 function build(){const [a,b]=range();let ti=[],lz=null;for(let i=a;i<b;i++)ti.push(i);
  /* listen, then play: the app plays a phrase (up to 4 bars), then he plays it back */
  if(listenM){const t2=[],l2=[];let i=0;while(i<ti.length){const sec=tl.bars[ti[i]].sec;let j=i;while(j<ti.length&&j-i<4&&tl.bars[ti[j]].sec===sec)j++;const ch=ti.slice(i,j);ch.forEach(x=>{t2.push(x);l2.push(true)});ch.forEach(x=>{t2.push(x);l2.push(false)});i=j}ti=t2;lz=l2}
  const bars=ti.map(i=>tl.bars[i]),pats=levelPats(s,lvl,bars.map(x=>x.chords));
  /* chord events across the range, held chords merged: for "next chord in 3 beats" */
  const ev=[];bars.forEach((x,bi)=>x.chords.forEach((c,j)=>{if(!ev.length||ev[ev.length-1].c!==c)ev.push({c,cell:bi*C+j*C/x.chords.length})}));
  return{a,b,bars,pats,N:bars.length,ev,ti,lis:lz}}
 let B=build();
 const q=k=>el.querySelector(k);
 function ui(){lastNow=lastNext=lastLyr="";drawn=-99;el.innerHTML=`<p class="kick">${play?"Play · scored":wait?"Practice · waits for you":"Practice"} · ${esc(s.t)}${s.capo?` · capo ${s.capo}`:""} · Level ${lvl}: ${esc(levelName(s,lvl))}</p>
  <div class="parts" data-parts>${tl.secs.map((x,i)=>`<button data-p="${i}" style="flex:${x.end-x.start}" class="${loopI===i?"loop":""}" aria-label="Loop ${esc(x.n)}"><i data-pf="${i}"></i><span>${esc(tl.secs.length>5?x.n.replace(/^Verse\s*/,"V").replace(/^Chorus\s*/,"Ch").replace(/^Pre-chorus/,"Pre").replace(/^Instrumental/,"Inst"):x.n)}</span></button>`).join("")}</div>
  <div class="row sp small" style="margin:4px 0 8px"><span data-where class="mute"></span>${loopI!=null?`<button class="chip" data-unloop>⟳ ${esc(tl.secs[loopI].n)} ✕</button>`:`<span class="mute">${play?"Whole song, scored":"Tap a part to loop it"}</span>`}</div>
  <div class="nn"><div class="cur"><div class="cname" data-now>${esc(B.bars[0].chords[0])}</div><div data-nd>${chordSVG(B.bars[0].chords[0],84)}</div></div><div class="nx"><div class="small mute" data-in>Next</div><div data-xd></div><div class="small" data-xn></div><div class="small mute" data-xh></div></div></div>
  <div class="lane" data-lane><div class="track" data-tr></div><div class="ph"></div><div class="cnt" data-cnt></div></div>
  <div class="lyr" data-lyr>${tl.lines.length?"":s.inst?"":`<p class="small mute">Add your lyrics on the song page and they'll show here, in time.</p>`}</div>
  <div class="cue" data-cue></div><div data-mt></div>
  <div class="ctl" ${wait?'style="display:none"':""}><span class="row"><button data-sp="-5" aria-label="Slower">−</button><b data-pct>${pct}%</b><button data-sp="5" aria-label="Faster">+</button><span class="small mute" data-bpm>${bpm()} BPM</span></span>
   <button data-snd>${{click:"🔔 Click",guitar:"🎸 Click + guitar",band:"🥁 Band"}[sound]}</button></div>
  ${play?"":`<div class="ctl" style="justify-content:center"><button data-wt class="${wait?"on":""}">${wait?"⏸ Waits for you at each chord":"▶ Keeps time with the beat"} <span class="small" style="opacity:.75">· switch</span></button></div>`}
  ${wait?"":`<div class="ctl mus"><button data-clk ${sound==="band"?"disabled":""}>${CLKL[clickM]}</button>${mem?`<span class="chip">Memory step ${mem}: ${esc(GLM.STEPS[mem].t)}</span>`:play?"":`<button data-fd>${FDL[fade]}${loopI!=null&&S.paFadeAuto!==false?" · fades as you get it":""}</button><button data-lis class="${listenM?"on":""}">👂 Listen, then play</button>`}${fade>=2||mem>=3?`<button data-peek>👁 Peek${mem>=3?` (${peeks}/2)`:""}</button>`:""}</div>`}
  <p class="small mute" data-sndnote style="text-align:center"></p>`;
  const ck=q("[data-clk]");if(ck)ck.onclick=()=>{clickM={all:"alt",alt:"off",off:"all"}[clickM];S.paClick=clickM;save();ck.textContent=CLKL[clickM];if(running)restart()};
  const fd=q("[data-fd]");if(fd)fd.onclick=()=>{fade0=fade=(fade+1)%3;restart()};
  const lb=q("[data-lis]");if(lb)lb.onclick=()=>{listenM=!listenM;restart()};
  const pk=q("[data-peek]");if(pk)pk.onclick=()=>{if(el.classList.contains("peek"))return;peeks++;el.classList.add("peek");if(mem>=3)pk.textContent=`👁 Peek (${peeks}/2)`;setTimeout(()=>el.classList.remove("peek"),2500)};
  q("[data-parts]").querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{if(play){toast("Looping a part is in Practice. Play runs the whole song for a score.");return}const i=+b.dataset.p;loopI=loopI===i?null:i;restart()});
  const wt=q("[data-wt]");if(wt)wt.onclick=()=>{wait=!wait;S.paWait=wait;save();restart()};
  const ul=q("[data-unloop]");if(ul)ul.onclick=()=>{loopI=null;restart()};
  el.querySelectorAll("[data-sp]").forEach(b=>b.onclick=()=>{if(play&&running){toast("Set the speed before you start a scored run.");return}pct=Math.max(SPEED_MIN,Math.min(SPEED_MAX,pct+ +b.dataset.sp));st.bpm=bpm();save();q("[data-pct]").textContent=pct+"%";q("[data-bpm]").textContent=bpm()+" BPM";if(running)restart()});
  q("[data-snd]").onclick=()=>{sound={click:"guitar",guitar:"band",band:"click"}[sound];S.paSound=sound;save();q("[data-snd]").textContent={click:"🔔 Click",guitar:"🎸 Click + guitar",band:"🥁 Band"}[sound];note();if(running)restart()};
  curFd=-1;setFd(fadeAt(0));note();drawLane(-1.2);lyrics(B.a,0);nextUp(0);idleCTA()}
 const note=()=>{const n=q("[data-sndnote]");if(n)n.textContent=sound==="click"?"":"Guitar and band come out of the speaker, which can confuse the mic. Headphones fix that."};
 function idleCTA(){setCTA(play?"▶ Play (scored)":wait?(loopI!=null?`▶ Walk through ${tl.secs[loopI].n}`:"▶ Walk through the song"):loopI!=null?`▶ Loop ${tl.secs[loopI].n}`:"▶ Practise",wait?startWait:start,{sec:"Back to the song",secFn:()=>{halt();done()}})}
 function restart(){const was=running;activeStop=null;halt();if(lis){lis.stop();lis=null}B=build();ui();if(was)start()}

 /* the lane: bars slide right to left past the playhead (PH px from the left) */
 let drawn=-99;
 function drawLane(pos){const tr=q("[data-tr]");if(!tr)return;const first=Math.floor(pos)-1;
  if(first!==drawn){drawn=first;let h="";for(let b=Math.max(-1,first);b<first+5;b++){if(loopI==null&&b>=B.N)break;h+=barHTML(b)}tr.innerHTML=h;
   tr.querySelectorAll("[data-k]").forEach(x=>{const r=marks.get(x.dataset.k);if(r)x.classList.add(r)})}
  tr.style.transform=`translateX(${PH-pos*BW}px)`}
 const marks=new Map();
 function barHTML(b){const x=b*BW;if(b<0)return`<div class="lbar ci" style="left:${x}px;width:${BW}px">${[...Array(six?2:4)].map((_,i)=>`<span style="left:${i*BW/(six?2:4)}px">${i+1}</span>`).join("")}</div>`;
  const bi=((b%B.N)+B.N)%B.N,bar=B.bars[bi],pat=B.pats[bi],ti=B.ti[bi],sec=tl.secs[tl.bars[ti].sec],secStart=ti===sec.start;
  const ch=bar.chords.map((c,j)=>`<div class="cb ${{ok:"cok",wrong:"cbad"}[cmarks.get(b+":"+j)]||""}" data-cb="${b}:${j}" style="left:${j*BW/bar.chords.length}px;width:${BW/bar.chords.length-3}px;--h:${hueOf(c)}"><b>${esc(c)}</b></div>`).join("");
  const ar=[...pat].map((c,j)=>`<i data-k="${b}:${j}" class="${c==="-"?"gh":""} ${j%(six?3:2)===0?"bt":""}" style="left:${j*BW/C}px;width:${BW/C}px">${c==="D"?"↓":c==="U"?"↑":"·"}</i>`).join("");
  const lz=B.lis?B.lis[bi]:null;
  return`<div class="lbar f${fadeAt(bi)} ${lz?"lis":lz===false?"you":""}" style="left:${x}px;width:${BW}px">${secStart||(B.lis&&(bi===0||B.lis[bi]!==B.lis[bi-1]))?`<span class="sl">${lz?"👂 Listen · ":lz===false?"🎸 You · ":""}${esc(sec.n)}</span>`:""}${ch}<div class="ar">${ar}</div></div>`}
 /* lyrics: the line he's singing, with each chord over its word, and the next line */
 let lastLyr="";
 function lyrics(ti,frac){const box=q("[data-lyr]");if(!box||!tl.lines.length)return;const bar=tl.bars[ti];let li=bar?bar.line:null;
  if(li==null){const nx=tl.lines.findIndex(l=>l.start>ti);box.innerHTML=nx>=0&&tl.lines[nx].start-ti<=2?`<div class="l0 soon">${lineHTML(tl.lines[nx],-1)}</div>`:`<div class="l0 mute small">${bar&&tl.secs[bar.sec].inst?"♪ "+esc(tl.secs[bar.sec].n):""}</div>`;lastLyr="";return}
  const L=tl.lines[li];let k=-1;L.chunks.forEach((c,i)=>{if(ti>c.bar||(ti===c.bar&&frac>=c.frac-0.01))k=i});const key=li+":"+k;if(key===lastLyr)return;lastLyr=key;
  const nx=tl.lines[li+1];box.innerHTML=`<div class="l0">${lineHTML(L,k)}</div>${nx&&nx.sec===L.sec?`<div class="l1">${esc(nx.words)}</div>`:nx?`<div class="l1"><span class="mute small">${esc(tl.secs[nx.sec].n)}:</span> ${esc(nx.words)}</div>`:""}`}
 function lineHTML(L,k){if(!L.chunks.length)return`<span class="seg on"><span>${esc(L.words)}</span></span>`;const w=L.words,cs=L.chunks;let h="";
  if(cs[0].col>0)h+=`<span class="seg ${k>=0?"past":""}"><b>&nbsp;</b><span>${esc(w.slice(0,cs[0].col))}</span></span>`;
  cs.forEach((c,i)=>{const t=w.slice(c.col,i+1<cs.length?cs[i+1].col:w.length);h+=`<span class="seg ${i===k?"on":i<k?"past":""}"><b>${esc(c.raw||c.chord)}</b><span>${esc(t)||"&nbsp;"}</span></span>`});return h}
 /* now / next chord, with a beat countdown to the change */
 let lastNow="",lastNext="";
 function nextUp(pc){const ev=B.ev,per=six?3:2;if(!ev.length)return;let i=-1;for(let k=0;k<ev.length;k++)if(ev[k].cell<=pc+0.01)i=k;
  const cur=ev[Math.max(0,i)].c;let nx=i<0?ev[0]:ev[i+1],at=nx?nx.cell:0;if(!nx&&loopI!=null&&ev.length>1){nx=ev[0];at=B.N*C}else if(!nx&&loopI!=null){nx=null}
  const beats=nx?(at-pc)/per:99;
  if(cur!==lastNow){lastNow=cur;q("[data-now]").textContent=cur;q("[data-nd]").innerHTML=chordSVG(cur,84)}
  const nn=nx?nx.c:null;if(nn!==lastNext){lastNext=nn;q("[data-xd]").innerHTML=nn?chordSVG(nn,60):"";q("[data-xn]").textContent=nn||(loopI!=null?"":"End");const xh=q("[data-xh]");if(xh)xh.textContent=nn&&window.GLM?GLM.hint(cur,nn):""}
  const inn=q("[data-in]");if(inn)inn.textContent=nn&&beats>0&&beats<=4.01?`Next in ${Math.ceil(beats-0.01)}`:"Next";
  q(".nn .nx").classList.toggle("soon",!!nn&&beats>0&&beats<=2.01)}

 async function start(){stopAll();live=await micReady();if(live){L.soft=!!S.quiet;stopMeter=meter(q("[data-mt]"));roomCheck(()=>running)}
  running=true;secRes={};played=[];passN=0;passStats=[];marks.clear();drawn=-99;peeks=0;cjs=[];cmarks.clear();if(cw){cw.un();cw=null}
  /* chord check: only with the click as the sound, because the app's own guitar or band from the speaker would be heard as his chords */
  if(live&&sound==="click"&&window.GLM){const LS=GLM.listenSet(s.chords);try{L.setChords(LS.names,S.noCapo&&S.noCapo[s.id]?0:(s.capo||0))}catch(e){}
   cw={cls:LS.cls,rd:[]};cw.un=L.on_("chord",c=>{cw.rd.push(GLM.reading(c,LS,L.lat,E.now()));if(cw.rd.length>6000)cw.rd.splice(0,2000)})}
  const cue=q("[data-cue]");cue.textContent="";
  if(live)lis=listen(x=>x.bar>=0&&!lisBar(x.bar),(x,d)=>{const tol=Math.min(0.07,x.dt*0.35),m=median([...lis.hits.values()]);mark(x,Math.abs(d-m)<=tol?"good":"meh")},x=>mark(x,"miss"));
  setCTA("■ Stop",()=>{stopAll()},{cls:"stop"});
  activeStop=()=>{halt();results()};
  const per=six?3:2;let lastBar=-2;
  player.start({pattern:B.pats[0],barPat:b=>B.pats[((b%B.N)+B.N)%B.N],bpm:bpm(),bars:B.bars.map(x=>x.chords),capo:s.capo,guitar:sound!=="click"||listenM,guitarBar:listenM?(b=>lisBar(b)||sound!=="click"):null,click:sound!=="band",clickBar:b=>clickM==="all"||(clickM==="alt"&&b%2===0),band:sound==="band"?0.9:0,countIn:true,liveClick:live,
   onCell:e=>{if(e.bar<0){if(e.cell%per===0)q("[data-cnt]").textContent=e.cell/per+1;return}
    if(e.bar!==lastBar){q("[data-cnt]").textContent="";if(lastBar>=0)barDone(lastBar);lastBar=e.bar;
     if(loopI==null&&e.bar>=B.N){finish();return}
     if(loopI!=null&&e.bar>0&&e.bar%B.N===0)loopPass(e.bar/B.N)}}});
  const dur=()=>player.dt*C;
  const tick=()=>{if(!running)return;const ctx=E.ac(),lat=(ctx.outputLatency||0)+(ctx.baseLatency||0);const pos=(E.now()-lat-player.t0)/dur()-1;
   drawLane(pos);if(pos<0){setFd(fadeAt(0));nextUp(pos*C);lyrics(B.a,0)}else{const b=Math.floor(pos),bi=((b%B.N)+B.N)%B.N;if(loopI!=null||b<B.N){const ti=B.ti[bi];setFd(fadeAt(bi));lyrics(ti,(pos-b));nextUp((bi+pos-b)*C);where(ti)}}
   raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}
 function where(ti){const w=q("[data-where]");const sec=tl.bars[ti].sec,x=tl.secs[sec];const t=`${x.n} · bar ${ti-x.start+1} of ${x.end-x.start}`;if(w.textContent!==t)w.textContent=t;
  tl.secs.forEach((y,i)=>{const f=el.querySelector(`[data-pf="${i}"]`);if(!f)return;f.style.width=(loopI!=null&&i!==sec?0:i<sec?100:i>sec?0:100*(ti-y.start+1)/(y.end-y.start))+"%"})}
 function mark(x,cls){const k=x.bar+":"+x.cell;marks.set(k,cls);const n=el.querySelector(`[data-k="${k}"]`);if(n){n.classList.remove("good","meh","miss");n.classList.add(cls)}}
 /* after each bar: mark strums that never came, and close a part when its last bar is done */
 function barDone(b){if(!live||!lis||lisBar(b))return;if(cw)setTimeout(()=>chordBar(b),260);setTimeout(()=>{if(!lis)return;player.slots.filter(x=>x.bar===b&&x.sym!=="-"&&!lis.hits.has(x.t)).forEach(x=>mark(x,"miss"))},180);
  const bi=((b%B.N)+B.N)%B.N,ti=B.ti[bi],si=tl.bars[ti].sec;if(B.lis)return;if(ti===tl.secs[si].end-1||(loopI!=null&&bi===B.N-1))setTimeout(()=>partDone(si,b),220)}
 function chordBar(b){if(!cw)return;const sl=player.slots.filter(x=>x.bar===b&&x.chord);if(!sl.length)return;const segs=[];
  sl.forEach(x=>{const l=segs[segs.length-1];if(l&&l.c===x.chord)l.t1=x.t+x.dt;else segs.push({c:x.chord,t0:x.t,t1:x.t+x.dt})});
  segs.forEach((g,j)=>{const r=GLM.spanJudge(cw.rd,g.t0,g.t1,g.c,cw.cls);r.want=g.c;r.bar=b;cjs.push(r);cmarks.set(b+":"+j,r.st);const n=el.querySelector(`[data-cb="${b}:${j}"]`);if(n&&r.st!=="unclear")n.classList.add(r.st==="ok"?"cok":"cbad")})}
 function partDone(si,b){const x=tl.secs[si],len=Math.min(x.end-x.start,loopI!=null?B.N:99),sl=player.slots.filter(y=>y.bar>b-len&&y.bar<=b);if(!sl.filter(y=>y.sym!=="-").length)return;
  const r=grade(sl,lis.hits,lis.extras,player.dt,lvl===1?70:75,[B.pats[0]]),ot=onTime(r);secRes[si]=secRes[si]||[];secRes[si].push(ot);
  const f=el.querySelector(`[data-p="${si}"]`);if(f){f.classList.remove("r1","r2","r3","r0");f.classList.add("r"+stars(ot))}
  const cue=q("[data-cue]");cue.innerHTML=`${esc(x.n)}: <b>${ot}%</b> on time ${starTxt(stars(ot))}`;
  if(!r.heard&&b>=2&&lis.hits.size===0){cue.textContent="I can't hear you. Move the phone closer to the guitar."}}
 /* on time = heard, and within the tolerance of his own pulse */
 function onTime(r){if(!r.heard||!r.slots)return 0;const exp=r.slots.filter(y=>y.sym!=="-");if(!exp.length)return 0;let n=0;exp.forEach(y=>{if(r.hits.has(y.t)&&Math.abs(r.hits.get(y.t)-r.med)<=r.tol)n++});return Math.round(100*n/exp.length)}
 /* each time a loop comes round: show how it went and adjust the speed like a teacher would */
 function loopPass(k){if(!live)return;const sl=player.slots.filter(y=>y.bar>=(k-1)*B.N&&y.bar<k*B.N&&!lisBar(y.bar)),r=grade(sl,lis.hits,lis.extras,player.dt,75,[B.pats[0]]),ot=onTime(r);passStats.push(ot);
  const cue=q("[data-cue]");let msg=`Loop ${k}: <b>${ot}%</b> on time ${starTxt(stars(ot))}`;
  /* the lane fades as he gets it, and comes back if he loses it */
  if(S.paFadeAuto!==false&&!play){const f0=fade;if(ot>=80&&fade<2)fade++;else if(ot<60&&fade>fade0)fade--;if(fade!==f0){msg+=` · lane: ${FDL[fade].replace(/^Lane: /,"")}`;drawn=-99;const f=q("[data-fd]");if(f)f.textContent=FDL[fade]+" · fades as you get it"}}
  if(S.paAuto!==false&&passStats.length>=2){const a=passStats.slice(-2);if(a.every(v=>v>=90)&&pct<SPEED_MAX){pct+=5;msg+=` · faster: ${pct}%`;passStats=[];st.bpm=bpm();save();cue.innerHTML=msg;setTimeout(()=>{if(running)restart()},60);return}
   if(a.every(v=>v<60)&&pct>SPEED_MIN){pct-=5;msg+=` · slower: ${pct}%`;passStats=[];st.bpm=bpm();save();cue.innerHTML=msg;setTimeout(()=>{if(running)restart()},60);return}}
  cue.innerHTML=msg}
 /* wait mode (Practice): the song stops at each chord until he strums it, like Yousician's "Wait To Play". No backing plays, so the
    mic only hears him. Any strum moves it on; if the chord detector agrees it was the right chord the cue says so (a hint, never a fail).
    "Next ›" always works, so a missed strum never traps him. */
 let wUn=[],wPos=0,wAnim=0,wIdx=0,wLap=0,wLast=-9,wN=0,wTap=0,wJust=null,wJustT=-9;
 const wTarget=()=>wLap*B.N+B.ev[wIdx].cell/C;
 function wShow(){const e=B.ev[wIdx],bar=Math.floor(e.cell/C);lyrics(B.ti[bar],e.cell/C-bar+0.001);nextUp(e.cell+0.01);where(B.ti[bar]);q("[data-cnt]").textContent="";
  q("[data-cue]").innerHTML=`Strum <b>${esc(e.c)}</b> when you're ready`;const inn=q("[data-in]");if(inn)inn.textContent="Next";q(".nn .nx").classList.remove("soon")}
 function wMove(to){cancelAnimationFrame(wAnim);const from=wPos,t0=performance.now();const f=()=>{const k=Math.min(1,(performance.now()-t0)/280),e=1-Math.pow(1-k,3);wPos=from+(to-from)*e;drawLane(wPos);if(k<1)wAnim=requestAnimationFrame(f)};f()}
 async function startWait(){stopAll();live=await micReady();running=true;marks.clear();drawn=-99;wIdx=0;wLap=0;wN=0;wTap=0;wJust=null;wPos=wTarget()-0.6;wMove(wTarget());wShow();
  activeStop=()=>{wHalt();ui()};
  setCTA("Next ›",()=>wAdv(true),{sec:"■ Stop",secFn:()=>stopAll()});
  if(!live){q("[data-cue]").innerHTML+=` <span class="small mute">(mic off: tap Next after each chord)</span>`;return}
  L.soft=!!S.quiet;stopMeter=meter(q("[data-mt]"));roomCheck(()=>running);try{L.setChords(s.chords.map(bare0).filter(c=>CH[c]),s.capo||0)}catch(e){}
  wUn.push(L.on_("onset",o=>{if(!running||o.t-wLast<0.35)return;wLast=o.t;wAdv(false)}));
  wUn.push(L.on_("chord",c=>{if(!running||!wJust||!c||!c.n||c.score<0.72||E.now()-wJustT>1.5)return;const want=bare0(wJust),cue=q("[data-cue]");if(!cue||cue.dataset.h===wJustT+"")return;cue.dataset.h=wJustT+"";
   cue.innerHTML+=c.n===want?`<br><span class="small" style="color:var(--ok)">Your ${esc(want)} sounded right ✓</span>`:`<br><span class="small mute">Your ${esc(want)} sounded more like ${esc(c.n)}. A hint, not a grade.</span>`}))}
 function wAdv(tap){if(!running)return;const e=B.ev[wIdx],bar=Math.floor(e.cell/C),j=Math.round(e.cell-bar*C);mark({bar:wLap*B.N+bar,cell:j},tap?"meh":"good");
  wN++;if(tap)wTap++;wJust=e.c;wJustT=E.now();wIdx++;
  if(wIdx>=B.ev.length){if(loopI!=null){wIdx=0;wLap++}else{wFin();return}}
  wMove(wTarget());wShow()}
 function wHalt(){running=false;cancelAnimationFrame(wAnim);wUn.forEach(f=>f());wUn=[];if(stopMeter){stopMeter();stopMeter=null}}
 function wFin(){activeStop=null;wHalt();const c=crs(s.id,lvl),byMic=!live||(wN-wTap)>=wN*0.5;if(byMic)c.walk=1;save();speak("You made it through the whole song.");
  el.innerHTML=`<div class="verdict pass"><div class="big">Through the whole song</div><div class="small mute">${wN} chord changes · ${wN-wTap} heard by the mic${wTap?` · ${wTap} moved on by tapping Next`:""}</div></div>
  <p class="line" style="text-align:center">${byMic?"Wait mode isn't scored: it's for getting the changes into your hands. Next, play it with the beat at a speed where you can keep going.":"Most chords moved on by tapping Next, so the “walk through” step stays open. Strum each chord to move on and it counts."}</p>`;
  setCTA("▶ Now with the beat",()=>{wait=false;S.paWait=false;save();B=build();ui()},{alt:[["↻ Walk through again",()=>{B=build();ui();startWait()}],["Back to the song",()=>done()]]})}
 function halt(){running=false;cancelAnimationFrame(raf);player.stop();if(cw)cw.un();el.classList.remove("peek");if(stopMeter){stopMeter();stopMeter=null}wUn.forEach(f=>f());wUn=[];cancelAnimationFrame(wAnim)}
 function finish(){const slots=player.slots.filter(y=>y.bar>=0&&y.bar<B.N);setTimeout(()=>{activeStop=null;halt();results(slots)},400)}
 function results(slots0){const slots=(slots0||player.slots.filter(y=>y.bar>=0)).filter(y=>!lisBar(y.bar));const L0=lis;if(lis){lis.stop()}lis=null;running=false;
  const barsPlayed=new Set(slots.map(y=>y.bar)).size;
  if(barsPlayed<2){ui();return}
  if(!live){el.innerHTML=`<div class="verdict"><div class="big">${loopI==null&&barsPlayed>=B.N?"Played to the end":"Stopped"}</div></div><p class="line" style="text-align:center">The mic is off, so there's no score this time. ${micCapable()?"":"Open the live site to have it listen."}</p>`;resultCTA(true,()=>{ui()},()=>done(),{nextLabel:"Done",againLabel:"↻ Play again"});return}
  const r=grade(slots,L0.hits,L0.extras,player.dt,lvl===1?70:75,[B.pats[0]]),ot=onTime(r),n=stars(ot),p=pa(s.id),full=loopI==null&&barsPlayed>=B.N,cr=crs(s.id,lvl);
  let unlock="";
  if(play){/* Play: best per part, kept across runs (Yousician adds up your best part results the same way); the song's mark is the average of its parts' bests */
   Object.entries(secRes).forEach(([si,v])=>{const nm=tl.secs[si].sec,b=Math.max(...v);if(p.best[nm]==null||b>p.best[nm])p.best[nm]=b});p.runs++;
   if(full)cr.play=Math.max(cr.play||0,ot);
   if(r.heard&&barsPlayed>=8){(st.h=st.h||[]).push({d:today(),bpm:bpm(),pass:r.pass,cons:r.cons,hit:r.hit,pa:1});if(st.h.length>20)st.h=st.h.slice(-20);
    if(r.pass){st.pass=true;unlock=songCfg(s,lvl,0).onPass()||""}}}
  else Object.entries(secRes).forEach(([si,v])=>{const nm=tl.secs[si].sec,b=Math.max(...v);cr.prac[nm]=Math.max(cr.prac[nm]||0,b)});
  tuneLat(r);save();speak(r.heard?`${ot} percent on time.`:"I couldn't hear enough to score that.");
  const parts=Object.entries(secRes).map(([si,v])=>[+si,Math.max(...v)]).sort((a,b)=>a[0]-b[0]),worst=parts.slice().sort((a,b)=>a[1]-b[1])[0];
  const cs=cw&&cjs.length?GLM.chordSummary(cjs):null,memH=mem&&window.GLM?GLM.onMemRun(s,mem,{full,ot,chord:cs,peeks,sound}):"";
  const nclk=r.heard&&ot>=80&&sound!=="band"&&clickM!=="off"?{all:"alt",alt:"off"}[clickM]:null;
  el.innerHTML=`<div class="verdict ${n>=2?"pass":"fail"}"><div class="stars big3">${starTxt(n)}</div><div class="num">${ot}<small>% on time</small></div><div class="small mute">${r.hit}% of strums heard · ${r.cons}% steady · ${bpm()} BPM (${pct}%)${full?" · whole song":loopI!=null?" · loop: "+esc(tl.secs[loopI].n):""}</div></div>
  ${unlock?`<p style="text-align:center;font-weight:600">${esc(unlock)}</p>`:""}
  <div class="tip"><b>${r.pass?"Keep doing this":"Fix this first"}</b><p>${esc(r.cue)}</p></div>
  ${memH}
  ${cs?`<div class="card" style="margin-top:10px"><b>Chords: ${cs.reliable?`${cs.ok} of ${cs.ok+cs.wrong} sounded right (${cs.acc}%)`:"not clear enough to check"}</b>${cs.worst.length&&cs.reliable?`<p class="small" style="margin-top:4px">${cs.worst.map(w=>`Where the song has <b>${esc(w.want)}</b>, ${w.n}× it sounded more like ${esc(w.heard)}.`).join(" ")}</p>`:""}<p class="small mute" style="margin-top:4px">${cs.unclear} of ${cs.total} chords I couldn't hear clearly (soft strums, or the click on top). I listen from a third of the way into each chord, once your fingers have landed. Chords that share most notes can be mixed up.</p></div>`:sound!=="click"&&live?`<p class="small mute" style="margin-top:8px">No chord check this time: with ${sound==="band"?"the band":"the app's guitar"} coming out of the speaker I'd hear its chords instead of yours. Use Click (or headphones) for a chord check.</p>`:""}
  ${nclk?`<div class="card" style="margin-top:10px"><b>Your time is steady with the click ${clickM==="all"?"on every beat":"every other bar"}.</b><p class="small" style="margin-top:4px">Next: ${nclk==="alt"?"the click plays one bar, then goes quiet for a bar. You keep the beat in the gap.":"no click after the count-in. The lane still moves, so you can see if you drift."}</p><button data-nclk style="margin-top:6px">${CLKL[nclk]} →</button></div>`:""}
  ${parts.length>1?`<h3 style="margin-top:12px">Part by part</h3><div class="smap">${parts.map(([si,v])=>`<div class="pr2"><span><b>${esc(tl.secs[si].n)}</b></span><span><span class="stars">${starTxt(stars(v))}</span> ${v}%</span><button data-lp="${si}" aria-label="Loop ${esc(tl.secs[si].n)}">⟳</button></div>`).join("")}</div>`:""}
  ${worst&&parts.length>1&&worst[1]<80?`<p style="text-align:center;margin-top:10px"><button data-lp="${worst[0]}" class="pri">⟳ Loop ${esc(tl.secs[worst[0]].n)}, your weakest part</button></p>`:""}
  <details class="lim" style="margin-top:12px"><summary>Full timing report</summary>${window.GLF?GLF.report(r,{bpm:bpm(),prev:null,consMin:lvl===1?70:75}):""}</details>
  <p class="small mute" style="text-align:center;margin-top:8px">Stars: ★ 60% on time, ★★ 80%, ★★★ 92%. On time means the strum was heard and landed within ${Math.round(r.tol*1000)} ms of your own pulse.${play?"":" Practice runs don't change your saved stars: use Play on the song page for that."}</p>`;
  el.querySelectorAll("[data-lp]").forEach(b=>b.onclick=()=>{activeStop=null;play=false;mem=0;wait=false;loopI=+b.dataset.lp;B=build();ui()});
  const nb=el.querySelector("[data-nclk]");if(nb)nb.onclick=()=>{clickM=nclk;S.paClick=nclk;save();B=build();ui();start()};
  resultCTA(n>=2,()=>{B=build();ui();start()},()=>done(),{nextLabel:"Done",againLabel:loopI!=null?"↻ Loop again":"↻ Play again"})}
 ui()}

let soloOn=false;
function solo(fn){soloOn=true;mode(true);$("#segs").innerHTML="";$("#prev").style.visibility="hidden";scrollTo(0,0);fn(view)}
function back(h){stopAll();soloOn=false;if(location.hash==="#"+h)route();else location.hash=h}

/* ---------- tuner + more ---------- */
function tunerView(){nav("tuner");mode(false);setCTA(null);view.innerHTML=`<h1>Tuner</h1><div id="tw" style="margin-top:10px"></div>`;activeStop=tunerWidget($("#tw"))}
function moreView(){nav("more");mode(false);setCTA(null);const all=Object.keys(CH);
 view.innerHTML=`<h1>More</h1>
 <div class="card" style="margin-top:12px"><h2>Microphone</h2><p class="small mute" style="margin:4px 0 10px">Check what the app hears, or redo the setup if you move to another room or phone.</p><div id="mcw"></div>
 <details style="margin-top:10px"><summary class="small" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Timing fine-tune</summary><p class="small mute">Audio delay: <b data-lat></b>${S.calib&&S.calib.auto?` (fine-tuned ${S.calib.auto} time${S.calib.auto>1?"s":""} from your playing)`:""}. Grades use steadiness, so this can't fail you.</p><div class="row"><button data-m="-10">−10 ms</button><button data-m="10">+10 ms</button></div></details></div>
 <div class="card" style="margin-top:12px"><h2>Screen</h2><p class="small mute" style="margin:4px 0 0" data-awake></p></div>
 <div class="card" style="margin-top:12px"><h2>Practice settings</h2><div style="display:grid;gap:8px;margin-top:8px"><button data-t="quiet" class="${S.quiet?"on":""}">Quiet mode (soft thumb strums): ${S.quiet?"on":"off"}</button><button data-t="speak" class="${S.speak!==false?"on":""}">Coach speaks: ${S.speak!==false?"on":"off"}</button><button data-t="guide" class="${S.guide?"on":""}">Guide guitar while I play (headphones): ${S.guide?"on":"off"}</button></div></div>
 ${sb?`<div class="card" style="margin-top:12px"><h2>Your account</h2><div data-acct></div></div>`:""}
 <div class="card" style="margin-top:12px"><h2>Chord book</h2><p class="small mute">Tap a chord to check it string by string.</p><div class="chords" style="margin-top:8px">${all.map(n=>`<button data-c="${esc(n)}">${chordSVG(n,84)}<span>${esc(n)}</span></button>`).join("")}</div></div>
 <p class="small mute" style="margin-top:14px"><button class="link" id="redo">Redo the day-one level test</button></p>`;
 const stopM=micCheckWidget($("#mcw"));activeStop=stopM;const latShow=()=>{$("[data-lat]").textContent=S.lat!=null?Math.round(S.lat*1000)+" ms":"not measured yet"};latShow();
 const aw=()=>{const e=$("[data-awake]");if(!e||!e.isConnected)return clearInterval(awT);e.textContent=window.GLAwake?GLAwake.status():"Screen keep-on did not load."};const awT=setInterval(aw,2000);aw();
 view.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{S.lat=Math.max(0,(S.lat||0.03)+ +b.dataset.m/1000);if(L)L.lat=S.lat;save();latShow()});
 view.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{const k=b.dataset.t;S[k]=k==="speak"?S.speak===false:!S[k];save();moreView();if(k==="speak"&&S.speak)speak("I'll talk you through it.")});
 view.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>solo(el=>doctorBlock(el,{chord:b.dataset.c},()=>back("more"))));
 $("#redo").onclick=()=>{S.placed=false;S.sess=null;save();location.hash="today"};renderAcct()}
function askSheet(context){const o=document.createElement("div");o.className="overlay";o.innerHTML=`<div class="card ov"><div class="row sp"><h2>Ask your coach</h2><button data-x aria-label="Close">✕</button></div><textarea data-q style="margin-top:10px" placeholder="e.g. my wrist gets tired · my ring finger mutes the thin string"></textarea><div class="row" style="margin-top:8px"><button data-a>Ask</button><button data-w>Weekly review</button></div><div class="out" data-o style="margin-top:10px"></div></div>`;document.body.appendChild(o);
 const data=()=>JSON.stringify({ladderPassed:Object.keys(S.rung),nextRung:(nextRung()||{}).t,focusSong:focusSong().t,levels:Object.fromEntries(Object.entries(S.lv).map(([k,v])=>[k,{bpm:v.bpm,pass:v.pass,recent:(v.h||[]).slice(-4)}])),changes:Object.fromEntries(SONGS.flatMap(s=>s.pairs).filter(p=>best(p)).map(p=>[p.join("⇄"),best(p)])),chordsChecked:Object.keys(S.chords),streak:streak(),daysPlayed:Object.keys(S.days).slice(-21)});
 const out=o.querySelector("[data-o]"),base=`You are Rafn's personal guitar coach: invested in making him great, direct, specific, encouraging but honest.\n${PROFILE}\nHe is looking at: ${context}.\nHis progress data from the app: ${data()}\n`;
 o.querySelector("[data-x]").onclick=()=>o.remove();o.querySelector("[data-a]").onclick=()=>{const q=o.querySelector("[data-q]").value.trim();if(!q){out.textContent="Type a question first.";return}tutorAsk(base+`His question: ${q}\nAnswer in under 140 words with concrete physical cues or actions. Plain text, **bold** key points.`,null,out)};
 o.querySelector("[data-w]").onclick=()=>tutorAsk(base+`Write his weekly review in under 180 words, plain text with **bold** labels: **What went well**, **What's holding you back** (specific, from the data), **This week's focus** (one or two priorities with exact targets), **Coach's challenge**.`,null,out)}

function renderAcct(){const el=$("[data-acct]");if(!el)return;
 if(sbUser){el.innerHTML=`<p>Logged in as <b>${esc(sbUser.email)}</b>. The tutor and progress sync are on.</p><button data-so>Log out</button>`;el.querySelector("[data-so]").onclick=async()=>{await sb.auth.signOut();sbUser=null;renderAcct()};return}
 el.innerHTML=`<p class="mute small">Log in to use the AI tutor and sync progress between your devices. You'll get a login link by email.</p><div class="row"><input type="email" data-em placeholder="you@example.com" autocomplete="email" style="min-height:44px;padding:0 10px;border-radius:10px;border:1.5px solid var(--line);background:var(--bg);flex:1;min-width:200px"><button class="pri" data-sl>Email me a link</button></div><p class="small" data-msg></p>`;
 el.querySelector("[data-sl]").onclick=async()=>{const em=el.querySelector("[data-em]").value.trim(),m=el.querySelector("[data-msg]");if(!/^\S+@\S+\.\S+$/.test(em)){m.textContent="Enter your email address first.";return}m.textContent="Sending…";
  const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:CFG.site,shouldCreateUser:false}});if(error){m.textContent="Couldn't send the email: "+error.message;return}m.innerHTML=`Check your email. Open the link on this device, <b>or</b> type the 6-digit code here (use the code if you added Guitar lab to your home screen):<div class="row" style="margin-top:8px"><input data-code inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="123456" class="num" style="width:140px"><button data-vc>Log in</button></div><span data-ve></span>`;
  m.querySelector("[data-vc]").onclick=async()=>{const code=m.querySelector("[data-code]").value.trim(),ve=m.querySelector("[data-ve]");if(!/^\d{6,8}$/.test(code)){ve.textContent="Enter the code from the email.";return}
   const {error:e2}=await sb.auth.verifyOtp({email:em,token:code,type:"email"});ve.textContent=e2?"That code didn't work: "+e2.message:"Logged in."}}}

/* ---------- routing + start ---------- */
function route(){stopAll();soloOn=false;setCTA(null);const h=location.hash.slice(1);
 if(h==="session")session();else if(h==="songs")songsView();else if(h.startsWith("song-"))songView(h.slice(5));else if(h==="tuner")tunerView();else if(h==="more")moreView();else if(h==="path")pathView();else if(h==="jam"&&window.GLM)solo(el=>GLM.jamView(el));else todayView()}
/* musician.js gets the app's helpers it needs */
if(window.GLM)GLM.init({S:()=>S,save,today,esc,chordSVG,setCTA,resultCTA,solo,back,micReady,speak,toast,stopAll,L,E,playBlock,changesBlock,songTimeline,
 setStop:f=>{activeStop=f},lvlOf:s=>S.paLvl&&S.paLvl[s.id]||songGoal(s),bpmOf:s=>{const lv=S.paLvl&&S.paLvl[s.id]||songGoal(s),st=S.lv[lvKey(s.id,lv)];return st&&st.bpm||startBpm(s,lv)}});
$("#prev").onclick=()=>{const f=backFn();f&&f()};
$("#exit").onclick=()=>{stopAll();if(soloOn){soloOn=false;route()}else location.hash="today"};
$("#help").onclick=()=>askSheet(soloOn?"a practice exercise":"today's session, block: "+(((S.sess&&S.sess.plan[S.sess.i])||{}).t||"summary"));
addEventListener("hashchange",()=>{route();scrollTo(0,0)});route();
window.GLT={player,L,E,get S(){return S}};
(async()=>{try{const idle=()=>!player.on&&!document.body.classList.contains("session");
 if(!(window.claude&&claude.use)){if(!CFG.supabaseUrl)return;await new Promise((res,rej)=>{const sc=document.createElement("script");sc.src="supabase.js";sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)});
  sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,detectSessionInUrl:true,flowType:"implicit"}});
  const pull=async()=>{const j=await hostedCall({action:"get"});if(!j||!j._ok)return;const had=S.ts;if(j.s&&typeof j.s==="object")adopt(j.s);if(S.ts!==had){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(idle())route()}else hostedPush()};
  sb.auth.onAuthStateChange((ev,ses)=>{const was=sbUser;sbUser=ses?ses.user:null;if(ev==="SIGNED_IN"&&!was){setTimeout(pull,0);if(/access_token/.test(location.hash))history.replaceState(null,"",location.pathname+"#today")}renderAcct()});
  const {data}=await sb.auth.getSession();sbUser=data.session?data.session.user:null;if(sbUser)pull();if(location.hash==="#more")route();return}
 const [db,u,sm]=await Promise.all([claude.use("db"),claude.use("user"),claude.use("sample")]);if(sm){samp=sm;try{sampImg=!!((await sm.limits()).images)}catch(e){}}
 const id=u&&await u.id();if(db&&id){ref=db.doc("data/users/"+id+"/guitar5");const snap=await Promise.race([ref.get(),new Promise((_,r)=>setTimeout(()=>r(0),10000))]);const d=snap&&snap.exists&&snap.data();
  if(d&&d.s&&d.s.v===5&&(d.s.ts||0)>(S.ts||0)){S=Object.assign(fresh(),JSON.parse(JSON.stringify(d.s)));try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(idle())route()}else if(S.ts)push()}}catch(e){}})();
}
