{
const {CH,TIPS,PAT,SONGS,LESSONS,STAGES,UNITS}=window.GL;const E=window.GLE;
const $=s=>document.querySelector(s),view=$("#view");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const GOAL=30;

/* ---------- state + sync ---------- */
let S={done:{},logs:[],songs:{},recs:[],quiet:false,steps:{},att:{},days:{},practice:{}};
try{const l=JSON.parse(localStorage.getItem("guitarlab2")||"null");if(l)S=Object.assign(S,l)}catch(e){}
let ref=null,tmr=null,busy=false,again=false;
function save(){try{localStorage.setItem("guitarlab2",JSON.stringify(S))}catch(e){}clearTimeout(tmr);tmr=setTimeout(push,900)}
async function push(){if(!ref){return hostedPush()}if(busy){again=true;return}busy=true;try{await ref.set({s:JSON.parse(JSON.stringify(S))})}catch(e){}busy=false;if(again){again=false;push()}}
let sb=null,sbUser=null;
async function jwt(){if(!sb)return null;const {data}=await sb.auth.getSession();return data&&data.session?data.session.access_token:null}
async function hostedCall(body,retry){const C=window.GLCONFIG||{};const t=await jwt();if(!C.tutorUrl||!t)return null;
 const r=await fetch(C.tutorUrl,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+t},body:JSON.stringify(body)});const j=await r.json().catch(()=>({error:"Bad response"}));
 if(!r.ok&&j.code==="jti_reused"&&!retry){await sb.auth.refreshSession();return hostedCall(body,true)}return Object.assign(j,{_ok:r.ok})}
async function hostedPush(){try{await hostedCall({action:"set",s:JSON.parse(JSON.stringify(S))})}catch(e){}}
const best=p=>S.logs.filter(l=>l.p===p[0]+"|"+p[1]).reduce((m,l)=>Math.max(m,+l.n||0),0);
const song=id=>SONGS.find(s=>s.id===id);
const work=s=>{const v=S.songs[s.id]&&+S.songs[s.id].bpm;return v||Math.max(50,Math.round(s.bpm*0.6/5)*5)};
const nextLesson=()=>LESSONS.find(l=>!S.done[l.id])||LESSONS[LESSONS.length-1];
const curStage=()=>{const u=nextLesson().unit;return STAGES.find(s=>s.id===Math.max(1,u))||STAGES[0]};

/* ---------- visuals ---------- */
function chordSVG(name,w){const f=CH[name];if(!f)return"";w=w||84;const X=i=>14+i*13,Y=r=>26+r*19;let g="";
 for(let r=0;r<=4;r++)g+=`<line x1="14" x2="79" y1="${Y(r)}" y2="${Y(r)}" stroke="currentColor" stroke-width="${r?1:3.5}" opacity="${r?.45:1}"/>`;
 for(let i=0;i<6;i++)g+=`<line x1="${X(i)}" x2="${X(i)}" y1="26" y2="102" stroke="currentColor" stroke-width="${1+(5-i)*0.25}" opacity=".6"/>`;
 const barre=name==="F";if(barre)g+=`<rect x="${X(0)-6}" y="${Y(.5)-6}" width="${X(5)-X(0)+12}" height="12" rx="6" fill="var(--wood)"/>`;
 if(name==="F (mini)")g+=`<rect x="${X(4)-6}" y="${Y(.5)-6}" width="${X(5)-X(4)+12}" height="12" rx="6" fill="var(--wood)"/>`;
 f.forEach(([fr,fi],i)=>{if(fr===-1)g+=`<text x="${X(i)}" y="18" text-anchor="middle" font-size="12" fill="currentColor">×</text>`;else if(fr===0)g+=`<circle cx="${X(i)}" cy="14" r="4" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  else if(!(fr===1&&(barre||(name==="F (mini)"&&i>=4))))g+=`<circle cx="${X(i)}" cy="${Y(fr-.5)}" r="7.5" fill="var(--wood)"/><text x="${X(i)}" y="${Y(fr-.5)+4.5}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--panel)">${fi}</text>`;
  else if(fr===1&&i===0||fr===1&&name==="F (mini)"&&i===4)g+=`<text x="${(X(i)+X(5))/2}" y="${Y(.5)+4.5}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--panel)">1</text>`});
 ["E","A","D","G","B","E"].forEach((s,i)=>g+=`<text x="${X(i)}" y="117" text-anchor="middle" font-size="9" fill="currentColor" opacity=".55">${s}</text>`);
 return `<svg viewBox="0 0 94 122" width="${w}" height="${Math.round(w*122/94)}" role="img" aria-label="${esc(name)} chord diagram">${g}</svg>`}
const VIS={
 fingers:`<svg viewBox="0 0 330 96" width="100%" style="max-width:420px" role="img" aria-label="Finger numbers: 1 index, 2 middle, 3 ring, 4 pinky, T thumb">${[["1","index"],["2","middle"],["3","ring"],["4","pinky"],["T","thumb"]].map(([n,l],i)=>`<circle cx="${36+i*64}" cy="36" r="24" fill="${i<4?"var(--wood)":"none"}" stroke="var(--wood)" stroke-width="2"/><text x="${36+i*64}" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="${i<4?"var(--panel)":"currentColor"}">${n}</text><text x="${36+i*64}" y="86" text-anchor="middle" font-size="14" fill="currentColor">${l}</text>`).join("")}</svg>`,
 pick:`<svg viewBox="0 0 300 150" width="100%" style="max-width:380px" role="img" aria-label="Pick held between thumb and side of index finger with a small tip showing"><rect x="20" y="60" width="200" height="34" rx="17" fill="none" stroke="currentColor" stroke-width="2"/><text x="40" y="54" font-size="13" fill="currentColor">side of index finger</text><path d="M200 77 L258 66 Q270 77 258 88 Z" fill="var(--hot)"/><rect x="120" y="38" width="90" height="26" rx="13" fill="none" stroke="currentColor" stroke-width="2"/><text x="122" y="30" font-size="13" fill="currentColor">thumb on top</text><line x1="232" y1="100" x2="268" y2="100" stroke="var(--hot)" stroke-width="2"/><text x="214" y="122" font-size="13" fill="currentColor">2–3 mm showing</text></svg>`,
 fret:`<svg viewBox="0 0 320 120" width="100%" style="max-width:420px" role="img" aria-label="Press just behind the fret wire, not in the middle"><line x1="10" y1="50" x2="310" y2="50" stroke="currentColor" stroke-width="2"/><line x1="60" y1="20" x2="60" y2="80" stroke="currentColor" stroke-width="5"/><line x1="250" y1="20" x2="250" y2="80" stroke="currentColor" stroke-width="5"/><circle cx="232" cy="50" r="11" fill="var(--ok)"/><text x="196" y="104" font-size="14" fill="currentColor">✓ just behind the fret</text><circle cx="155" cy="50" r="11" fill="none" stroke="var(--bad)" stroke-width="3"/><text x="96" y="104" font-size="14" fill="currentColor">✗ middle</text><text x="230" y="16" font-size="12" fill="currentColor">fret wire</text></svg>`};

function grid(pat){const c=PAT[pat].c,six=c.length===6,lab=six?["1","2","3","4","5","6"]:["1","&","2","&","3","&","4","&"];
 return `<div class="grid8" style="grid-template-columns:repeat(${c.length},minmax(0,1fr))">${[...c].map((ch,i)=>`<div class="cell ${ch==="-"?"gh":""}" data-c="${i}">${i%2?"↑":"↓"}<small>${lab[i]}</small></div>`).join("")}</div>`}



/* ---------- mic + voice ---------- */
const L=window.GLL,CFG=window.GLCONFIG||{};let noMic=false;
function toast(html){let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";t.className="card";t.style.cssText="margin:0 0 14px;border-color:var(--hot)";view.before(t)}t.innerHTML=html+` <button class="small" style="min-height:36px;margin-left:6px" onclick="this.parentNode.remove()">OK</button>`}
const micCapable=()=>!!(L&&L.supported())&&!noMic;
async function micReady(opt){opt=opt||{};if(!micCapable())return false;try{await L.ensure()}catch(e){noMic=true;toast(`I can't use the microphone here, so attempts will ask you to rate yourself.${CFG.site&&!location.href.startsWith(CFG.site)?` For live listening open <a href="${CFG.site}" target="_blank" rel="noopener">the live site</a>.`:" Allow microphone access for this site in your browser settings, then reload."}`);micBtn();return false}
 if(!opt.noSetup&&(S.lat==null||!S.strumLev)){const ok=await micSetup();if(!ok){micBtn();return false}}
 L.lat=S.lat==null?0.03:S.lat;L.strum=S.strumLev||0;micBtn();return true}
/* One-time mic setup: measure the audio delay, then learn how loud his strum is. */
function micSetup(){return new Promise(res=>{stopAll();const o=document.createElement("div");o.className="overlay";o.innerHTML=`<div class="card ov"><span class="mute small">Mic setup · takes 20 seconds, once</span><h2 data-t>Step 1 of 2: stay quiet</h2><p data-p style="margin:8px 0 12px">I'm measuring the room and the delay between your phone's speaker and its mic. You'll hear a few ticks.</p>
 <div class="lvl"><i data-ml></i><em data-gm></em></div><div class="dots4" data-d style="margin:16px 0"></div><p class="small" data-m></p><div class="row" style="justify-content:space-between;margin-top:8px"><button data-x>Cancel</button><button class="pri" data-r style="display:none">Try again</button></div></div>`;document.body.appendChild(o);
 const q=k=>o.querySelector(k);let lv=0,gate=0,raf=0,alive=true,un=[];const paint=()=>{if(!alive)return;q("[data-ml]").style.width=Math.min(100,Math.sqrt(lv)*140)+"%";q("[data-gm]").style.left=Math.min(100,Math.sqrt(gate)*140)+"%";lv*=0.92;raf=requestAnimationFrame(paint)};
 un.push(L.on_("level",v=>{lv=Math.max(lv,v.lev);gate=v.gate}));paint();
 const close=ok=>{alive=false;cancelAnimationFrame(raf);un.forEach(f=>f());L.cal=false;o.remove();res(ok)};q("[data-x]").onclick=()=>close(false);
 const step2=()=>{if(!alive)return;q("[data-t]").textContent="Step 2 of 2: strum 4 times";q("[data-p]").textContent="Play any chord at your normal volume, with the phone where you'll keep it while practising. Leave a second between strums.";q("[data-r]").style.display="none";
  const got=[];const dots=()=>{q("[data-d]").innerHTML=[0,1,2,3].map(i=>`<i class="${i<got.length?"on":""}"></i>`).join("")};dots();q("[data-m]").textContent="";L.cal=true;
  const u=L.on_("onset",e=>{if(got.length>=4)return;got.push(e);dots();if(got.length===4)setTimeout(done,350)});un.push(u);const to=setTimeout(()=>done(),20000);
  function done(){clearTimeout(to);u();L.cal=false;if(!alive)return;const hf=median(got.map(g=>g.hf||0));
   if(got.length<4){q("[data-m]").innerHTML=`<span class="bad">I only heard ${got.length} of 4 strums.</span> Move the phone closer (about 50 cm from the sound hole) and try again.`;q("[data-r]").style.display="";q("[data-r]").onclick=step2;return}
   S.strumLev=median(got.map(g=>g.lev));L.strum=S.strumLev;save();q("[data-t]").textContent="Heard 4 of 4 ✓";q("[data-p]").textContent=hf<10?"Your strum level is set, but the sound is faint. Moving the phone closer will make listening more reliable.":"Your strum level is set. Quieter sounds like talking or tapping are now ignored.";
   q("[data-d]").innerHTML="";q("[data-x]").style.display="none";q("[data-r]").style.display="";q("[data-r]").textContent="Done";q("[data-r]").onclick=()=>close(true)}};
 (async()=>{const r=await L.calibrate();if(!alive)return;S.lat=r.lat;save();if(!r.ok)q("[data-m]").textContent="";step2()})()})}
function speak(t){if(S.speak===false||!("speechSynthesis" in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.05;speechSynthesis.speak(u)}catch(e){}}
function micBtn(){const b=$("#live");if(!b)return;const on=!!(L&&L.on);b.textContent=on?"🎙 Mic on":"🎙 Mic off";b.classList.toggle("on",on)}

/* ---------- simple player (demos, metronome) ---------- */
const player=new E.Player(CH);let activeStop=null;
function stopAll(){player.stop();if(activeStop){const f=activeStop;activeStop=null;f()}}
function playerWidget(el,cfg){let bpm=cfg.bpm||80;const pat=cfg.pat||"pend";
 el.innerHTML=`${grid(pat)}<p class="mute small" style="margin:6px 0 10px">Say it: <i>${esc(PAT[pat].say)}</i>. Dashed boxes are air swings.</p>
 <div class="row" style="justify-content:space-between"><div class="row"><button data-d="-5" aria-label="5 BPM slower">−5</button><span class="bpm" data-bpm>${bpm}</span><button data-d="5" aria-label="5 BPM faster">+5</button><span class="mute small">BPM</span></div><button class="pri" data-play style="min-width:110px">▶ Play</button></div>`;
 const cells=[...el.querySelectorAll(".cell")];let lit=null;
 const reset=()=>{el.querySelector("[data-play]").textContent="▶ Play";cells.forEach(c=>c.classList.remove("lit"))};
 const start=()=>{stopAll();activeStop=reset;el.querySelector("[data-play]").textContent="■ Stop";player.start({pattern:PAT[pat].c,bpm,chord:cfg.chord,muted:cfg.muted,guitar:cfg.guitar!==false,countIn:true,onCell:e=>{if(lit)lit.classList.remove("lit");lit=cells[e.cell];lit&&lit.classList.add("lit")}})};
 el.querySelector("[data-play]").onclick=()=>player.on&&activeStop===reset?stopAll():start();
 el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{bpm=Math.max(40,Math.min(200,bpm+ +b.dataset.d));el.querySelector("[data-bpm]").textContent=bpm;if(player.on&&activeStop===reset)start()})}

/* ---------- the coach: graded attempts ---------- */
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
function attemptWidget(el,cfg){
 const so=cfg.song?song(cfg.song):null,sec=so?so.secs[cfg.sec||0]:null,pat=cfg.pat||(so?so.pat:"pend"),P=PAT[pat].c,cells=P.length,per=cells===6?3:2;
 const labs=cells===6?["1","2","3","4","5","6"]:["1","&","2","&","3","&","4","&"];
 const muted=!!(cfg.muted||(S.quiet&&cfg.allowQuiet));const N=cfg.bars||(sec?Math.max(sec.bars.length,Math.ceil(8/sec.bars.length)*sec.bars.length):8);
 const key=cfg.key;const hist=()=>(S.att[key]||[]);let bpm=cfg.bpm||(so?work(so):80);
 const lastPassBpm=hist().filter(h=>h.pass).map(h=>h.bpm);if(cfg.useLevel&&lastPassBpm.length)bpm=Math.max(bpm,Math.max(...lastPassBpm));
 const passCons=cfg.cons||75;const gaps=P.includes("-");let guitar=false,film=false,running=false;
 const chs=muted?null:sec?[...new Set(sec.bars.flat())]:(cfg.chord?[cfg.chord]:null);
 const goal=()=>`Play <b>${N} bars</b> of the <b>${esc(PAT[pat].n)}</b> pattern${sec?` through the chart`:cfg.chord?` on <b>${esc(cfg.chord)}</b>`:""}${muted?" (strings muted)":""} at <b>${bpm} BPM</b>. To pass: ${passCons}% of strums steady${gaps?", and nothing on the gaps":""}.`;
 el.innerHTML=`<div class="goal"><span class="small mute">🎯 Your goal</span><p style="margin:2px 0 0" data-goal>${goal()}</p></div>
 ${sec?`<div class="now-next" style="margin-top:12px"><div><div class="mute small">Now</div><div class="cname" data-now>${esc(sec.bars[0][0])}</div></div><div data-nd>${chordSVG(sec.bars[0][0],92)}</div><div class="nx"><div class="mute small">Next</div><div data-xd>${chordSVG(sec.bars[1%sec.bars.length][0],56)}</div></div></div>
 <div class="chart" style="margin:10px 0">${sec.bars.map((b,i)=>`<div class="bar" data-b="${i}">${b.map(esc).join(" <span class='mute'>/</span> ")}</div>`).join("")}</div>`:""}
 <div style="margin-top:12px">${grid(pat)}</div><p class="mute small" style="margin:6px 0 8px">Say it: <i>${esc(PAT[pat].say)}</i>. Dashed boxes are air swings: the hand moves, but misses the strings.</p>
 <div class="row" style="justify-content:space-between"><div class="row"><button data-d="-5" aria-label="5 BPM slower">−5</button><span class="bpm" data-bpm>${bpm}</span><button data-d="5" aria-label="5 BPM faster">+5</button><span class="mute small">BPM</span></div><button data-hear>▶ Hear it first</button></div>
 <div class="row" style="margin-top:8px"><button data-g>Guide guitar: off</button>${navigator.mediaDevices&&micCapable()?`<button data-film>📹 Film my hands: off</button>`:""}</div>
 <video data-cam playsinline muted style="display:none;width:120px;border-radius:10px;margin-top:8px;transform:scaleX(-1)"></video>
 <button class="pri big" data-go style="width:100%;margin-top:12px;min-height:56px;font-size:19px">● Start attempt</button>
 <div data-st style="margin-top:10px"></div><div data-res></div>
 <p class="small mute" data-h style="margin:8px 0 0"></p>`;
 const q=s=>el.querySelector(s),cellEls=[...el.querySelectorAll(".cell")];
 const showHist=()=>{const h=hist();if(!h.length){q("[data-h]").textContent="";return}const p=h.filter(x=>x.pass);q("[data-h]").textContent=`${h.length} attempt${h.length>1?"s":""} so far${p.length?` · passed at up to ${Math.max(...p.map(x=>x.bpm))} BPM`:""}.`};showHist();
 const setB=v=>{bpm=Math.max(40,Math.min(220,v));q("[data-bpm]").textContent=bpm;q("[data-goal]").innerHTML=goal()};
 el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{if(!running)setB(bpm+ +b.dataset.d)});
 q("[data-g]").onclick=e=>{guitar=!guitar;e.target.textContent="Guide guitar: "+(guitar?"on":"off");e.target.classList.toggle("on",guitar);if(guitar&&micCapable())toast("With the guide guitar on, use headphones. Otherwise the app hears the guide as well as you.")};
 if(q("[data-film]"))q("[data-film]").onclick=e=>{film=!film;e.target.textContent="📹 Film my hands: "+(film?"on":"off");e.target.classList.toggle("on",film)};
 let lit=null,lastBar=-2;
 const paint=e=>{if(lit)lit.classList.remove("lit");lit=cellEls[e.cell];lit&&lit.classList.add("lit");
  if(sec&&e.bar>=0&&e.bar!==lastBar){lastBar=e.bar;const bi=e.bar%sec.bars.length;el.querySelectorAll(".bar").forEach(b=>b.classList.toggle("now",+b.dataset.b===bi));q("[data-xd]").innerHTML=chordSVG(sec.bars[(bi+1)%sec.bars.length][0],56)}
  if(sec&&e.chord&&q("[data-now]").textContent!==e.chord){q("[data-now]").textContent=e.chord;q("[data-nd]").innerHTML=chordSVG(e.chord,92)}};
 const flash=(c,cl)=>{const x=cellEls[c];if(!x)return;x.classList.add(cl);setTimeout(()=>x.classList.remove(cl),240)};
 q("[data-hear]").onclick=()=>{if(running)return;stopAll();const reset=()=>{cellEls.forEach(c=>c.classList.remove("lit"));q("[data-hear]").textContent="▶ Hear it first"};activeStop=reset;q("[data-hear]").textContent="■ Stop";
  player.start({pattern:P,bpm,bars:sec?sec.bars:null,chord:cfg.chord,capo:so?so.capo:0,muted,guitar:true,click:true,countIn:true,onCell:e=>{paint(e);if(e.bar>=2)stopAll()}})};
 let cam=null;
 q("[data-go]").onclick=async()=>{if(running){stopAll();return}stopAll();q("[data-res]").innerHTML="";const live=await micReady();
  let frames=[];if(film){try{cam=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:640},audio:false});const v=q("[data-cam]");v.srcObject=cam;v.style.display="block";await v.play()}catch(e){cam=null;toast("I couldn't open the camera, so this attempt won't include photos.")}}
  const snap=()=>{if(!cam)return;try{const v=q("[data-cam]"),c=document.createElement("canvas");c.width=480;c.height=Math.round(480*(v.videoHeight||360)/(v.videoWidth||480));c.getContext("2d").drawImage(v,0,0,c.width,c.height);c.toBlob(b=>b&&frames.push(b),"image/jpeg",0.75)}catch(e){}};
  running=true;q("[data-go]").textContent="■ Stop";const hits=new Map(),cellHit=new Array(cells).fill(0);let extras=0,cOK=0,cN=0,cur=null,finished=false,lvl=0,lastSnapBar=-1;const extraCell=new Array(cells).fill(0);
  if(live)L.setChords(chs,so?so.capo:0);
  const st=q("[data-st]");st.innerHTML=`<div class="row" style="justify-content:space-between"><b data-ph>Get ready…</b>${live?`<span class="small mute">🎙 listening</span>`:""}</div>${live?`<div class="meter" style="margin-top:6px"><i data-lv style="width:0;background:var(--ok);transition:width .08s"></i></div>`:""}<div class="big-count" data-cnt></div>`;
  const u1=live?L.on_("onset",o=>{if(!running)return;const t=o.t-L.lat;let b=null,bd=9;for(const s of player.slots){if(s.bar<0||s.bar>=N)continue;const d=t-s.t;if(Math.abs(d)<Math.abs(bd)){bd=d;b=s}}if(!b||Math.abs(bd)>player.dt*0.5)return;
   if(b.sym==="-"){extras++;extraCell[b.cell]++;flash(b.cell,"bad")}else if(!hits.has(b.t)){hits.set(b.t,bd);cellHit[b.cell]++;flash(b.cell,"good")}}):null;
  const u2=live&&chs?L.on_("chord",c=>{if(!running||!cur||!c||!c.n||c.score<0.6)return;cN++;if(c.n===cur)cOK++}):null;
  let lvT=0;const u3=live?L.on_("level",v=>{lvl=Math.max(v.lev,lvl*0.9);const now=performance.now();if(now-lvT<50)return;lvT=now;const x=q("[data-lv]");x&&(x.style.width=Math.min(100,Math.round(Math.sqrt(lvl)*140))+"%")}):null;
  const cleanup=()=>{running=false;u1&&u1();u2&&u2();u3&&u3();q("[data-go]").textContent="● Start attempt";cellEls.forEach(c=>c.classList.remove("lit"));if(cam){cam.getTracks().forEach(t=>t.stop());cam=null;q("[data-cam]").style.display="none"}};
  activeStop=()=>{if(!finished){cleanup();st.innerHTML=`<span class="mute small">Stopped.</span>`}};
  player.start({pattern:P,bpm,bars:sec?sec.bars:null,chord:cfg.chord,capo:so?so.capo:0,muted,guitar,click:true,countIn:true,liveClick:live,onCell:e=>{paint(e);if(e.chord)cur=e.chord;
   const ph=q("[data-ph]"),ct=q("[data-cnt]");if(e.bar<0){ph&&(ph.textContent="Count-in…");if(e.cell%per===0&&ct)ct.textContent=String(e.cell/per+1)}else{ct&&(ct.textContent="");ph&&(ph.textContent=`Bar ${Math.min(e.bar+1,N)} of ${N}`)}
   if(film&&e.cell===0&&e.bar>=0&&e.bar%Math.max(1,Math.floor(N/4))===1&&e.bar!==lastSnapBar){lastSnapBar=e.bar;snap()}
   if(e.bar>=N&&!finished){finished=true;const slots=player.slots.filter(s=>s.bar>=0&&s.bar<N);setTimeout(()=>{player.stop();activeStop=null;cleanup();st.innerHTML="";
    if(live)grade({slots,hits:[...hits.values()],cellHit,extraCell,extras,chord:cN>4?Math.round(100*cOK/cN):null,frames});else selfGrade(frames)},450)}}})};
 function record(r){(S.att[key]=S.att[key]||[]).push({d:today(),bpm,pass:r.pass,cons:r.cons,hit:r.hit});if(S.att[key].length>40)S.att[key]=S.att[key].slice(-40);
  if(r.pass&&so){S.songs[so.id]={bpm:Math.max(work(so),bpm)}}if(r.pass)S.days=Object.assign(S.days||{},{[today()]:1});else S.days=Object.assign(S.days||{},{[today()]:1});save();showHist()}
 function fails(){let n=0;for(const h of hist().slice().reverse()){if(h.bpm!==bpm||h.pass)break;n++}return n}
 function grade(m){const exp=m.slots.filter(s=>s.sym!=="-"),air=m.slots.filter(s=>s.sym==="-");const dt=60/bpm/per;const devs=m.hits;
  const hit=exp.length?Math.round(100*devs.length/exp.length):0;const med=median(devs);const tol=Math.min(0.045,dt*0.32);const cons=devs.length?Math.round(100*devs.filter(d=>Math.abs(d-med)<=tol).length/devs.length):0;
  const extraRate=air.length?m.extras/air.length:0;const heard=devs.length+m.extras>=exp.length*0.35;
  const pass=heard&&cons>=passCons&&hit>=80&&extraRate<=0.25;
  const r={pass,cons,hit,extraRate,med,chord:m.chord,heard};
  /* the single most useful cue */
  let cue,say;const bars=N;const missUp=[],missDown=[];P.split("").forEach((c,i)=>{if(c==="U"&&m.cellHit[i]/bars<0.6)missUp.push(labs[i]);if(c==="D"&&m.cellHit[i]/bars<0.6)missDown.push(labs[i])});
  const ex=m.extraCell.map((n,i)=>[n,i]).filter(([n])=>n/bars>0.3).map(([,i])=>labs[i]);
  if(!heard){cue="I could barely hear you, so this attempt doesn't count. Move the phone closer to the sound hole, about 50 cm away, and check that the green meter moves when you strum. Tools → Mic check helps.";say="I couldn't hear you well. Move the phone closer."}
  else if(pass){cue=`Steady and clean: ${cons}% of your strums were evenly in time. ${bpm>=(so?so.bpm:999)?"That's the record's tempo.":"Ready for more? Level up 5 BPM, or move to the next step."}`;say=`Passed. ${cons} percent steady. Nice work.`}
  else if(ex.length&&extraRate>0.25){cue=`You're hitting the strings on ${ex.map(x=>`"${x}"`).join(" and ")}, which should be an air swing. Keep the hand moving down there, but let it pass just above the strings.`;say=`You're hitting the gap on ${ex[0]}. Swing past the strings there.`}
  else if(hit<80&&missUp.length&&missUp.length>=missDown.length){cue=`Some up-strums aren't landing (${missUp.map(x=>`"${x}"`).join(", ")}). On the way up, brush just the top three or four strings, lightly. They should be quieter than the downs, but still heard.`;say="Your up strums are missing. Brush the top strings on the way up."}
  else if(hit<80){cue=`You're missing some strums (${(missDown.concat(missUp)).slice(0,3).map(x=>`"${x}"`).join(", ")||"several"}). That's usually from stopping the hand during chord changes. Keep the pendulum going, even if a strum hits open strings.`;say="You're dropping strums. Keep the hand moving through the changes."}
  else if(cons<passCons){cue=`Your timing wobbles: ${cons}% of strums were steady. Count out loud ("1, 2 and, and 4 and") and lock onto the click. ${fails()>=1?"Drop 5 BPM. Slower and steady beats faster and messy.":""}`;say="Timing is a bit uneven. Count out loud and lock onto the click."}
  else{cue="Close. Go again.";say="Close. Go again."}
  const offs=Math.round(med*1000);const offNote=heard&&Math.abs(offs)>=45?`<p class="small mute" style="margin:6px 0 0">You were consistently ${Math.abs(offs)} ms ${offs<0?"ahead of":"behind"} the click. ${S.lat!=null?"If that feels wrong, recalibrate under Tools.":""} This doesn't affect your grade.</p>`:"";
  const prevA=hist().slice(-1)[0];if(heard&&prevA&&prevA.cons!=null){const dc=cons-prevA.cons;if(pass&&!prevA.pass)cue+=` That's the fix: last time you were at ${prevA.cons}% steady.`;else if(dc>=5)cue+=` Steadiness is up ${dc} points from your last try, so you're getting there.`;else if(dc<=-8&&!pass)cue+=` That was a step back from ${prevA.cons}%. Shake out the arm, breathe, and slow it down.`}
  record(r);speak(say);
  const f=fails();const res=q("[data-res]");
  res.innerHTML=`<div class="verdict ${pass?"pass":heard?"fail":""}"><b>${pass?"✓ Passed":heard?"Not yet":"Didn't hear you"}</b></div>
  ${heard?`<div class="stats" style="margin-top:10px"><div class="stat"><span class="mute small">Steady</span><b class="${cons>=passCons?"ok":"bad"}">${cons}%</b><span class="small">need ${passCons}%</span></div><div class="stat"><span class="mute small">Strums landed</span><b class="${hit>=80?"ok":"bad"}">${hit}%</b><span class="small">need 80%</span></div>${gaps?`<div class="stat"><span class="mute small">Gap hits</span><b class="${extraRate<=0.25?"ok":"bad"}">${m.extras}</b><span class="small">swing past these</span></div>`:""}</div>`:""}
  <p style="margin:12px 0 0">${esc(cue)}</p>${offNote}
  <div class="row" style="margin-top:12px">${pass?`${cfg.onNext?`<button class="pri" data-nx>${esc(cfg.nextLabel||"Next step →")}</button>`:""}<button data-up>Level up: ${bpm+5} BPM</button><button data-ag>Again</button>`:`<button class="pri" data-ag>Try again</button>${f>=2?`<button data-dn>Slow down: ${bpm-5} BPM</button>`:""}`}<button data-cn>Coach's notes</button></div><div class="out tutor-out" data-co style="margin-top:10px"></div>`;
  if(pass&&cfg.onPass)cfg.onPass(r);
  const b=s=>res.querySelector(s);b("[data-ag]").onclick=()=>q("[data-go]").click();if(b("[data-nx]"))b("[data-nx]").onclick=cfg.onNext;
  if(b("[data-up]"))b("[data-up]").onclick=()=>{setB(bpm+5);if(so){S.songs[so.id]={bpm:Math.min(so.bpm+20,bpm)};save()}res.innerHTML="";q("[data-go]").scrollIntoView({block:"center",behavior:"smooth"})};
  if(b("[data-dn]"))b("[data-dn]").onclick=()=>{setB(bpm-5);res.innerHTML=""};
  b("[data-cn]").onclick=()=>coachNotes(b("[data-co]"),{cfg,so,sec,pat,bpm,r,m:{extras:m.extras,missUp,missDown,extraOn:ex,offsetMs:offs},frames:m.frames})}
 function selfGrade(frames){const res=q("[data-res]");res.innerHTML=`<div class="verdict"><b>How did that go?</b></div><p class="small mute">The mic isn't available here, so rate it yourself. Be honest: it decides what comes next.</p><div class="feel"><button data-s="2">Clean, no stops</button><button data-s="1">A few slips</button><button data-s="0">Messy</button></div><div data-sr></div>`;
  res.querySelectorAll("[data-s]").forEach(x=>x.onclick=()=>{const v=+x.dataset.s,pass=v===2;record({pass,cons:null,hit:null});const sr=res.querySelector("[data-sr]");
   sr.innerHTML=`<p style="margin:10px 0 0">${pass?"Great. Move on, or level up 5 BPM.":v===1?"Go again. Two clean runs in a row is the standard.":"Slow down 5–10 BPM and go again. Slow and clean builds the skill fastest."}</p><div class="row" style="margin-top:10px">${pass&&cfg.onNext?`<button class="pri" data-nx>${esc(cfg.nextLabel||"Next step →")}</button>`:""}${pass?`<button data-up>Level up: ${bpm+5} BPM</button>`:`<button class="pri" data-ag>Try again</button>`}</div>`;
   if(pass&&cfg.onPass)cfg.onPass({pass});const g=s=>sr.querySelector(s);if(g("[data-nx]"))g("[data-nx]").onclick=cfg.onNext;if(g("[data-ag]"))g("[data-ag]").onclick=()=>q("[data-go]").click();if(g("[data-up]"))g("[data-up]").onclick=()=>{setB(bpm+5);res.innerHTML=""}})}
 return{stop:()=>{if(running)stopAll()}}}

async function coachNotes(out,x){out.textContent="Your coach is looking at this attempt…";const {cfg,so,sec,pat,bpm,r,m,frames}=x;
 const prompt=`You are Rafn's guitar teacher, reviewing one graded practice attempt the app just measured.\n${PROFILE}\n\nExercise: ${cfg.title||"practice"}. Pattern ${PAT[pat].n} (${PAT[pat].say}). ${so?`Song ${so.t}, chart ${sec.bars.map(b=>b.join("/")).join(" | ")}${so.capo?", capo "+so.capo:""}.`:cfg.chord?`Chord ${cfg.chord}.`:""} Tempo ${bpm} BPM.\nResult: ${r.pass?"PASSED":"not passed"}. Steadiness ${r.cons}% (share of strums within ~40 ms of his own average timing; this ignores device latency), strums landed ${r.hit}% of the expected ones, gap hits ${m.extras} (slots ${JSON.stringify(m.extraOn)}), weak up-strum slots ${JSON.stringify(m.missUp)}, weak down-strum slots ${JSON.stringify(m.missDown)}, chord match ${r.chord==null?"not measured":r.chord+"%"}, average offset ${m.offsetMs} ms (negative = ahead of the click; may include calibration error).\nRecent attempts on this exercise: ${JSON.stringify((S.att[cfg.key]||[]).slice(-8))}\n${frames&&frames.length?`Attached are ${frames.length} photos of his hands taken during the attempt (mirrored, front camera). Comment only on what you can actually see: strumming wrist and forearm motion, pick grip, fretting-hand thumb and finger arch.`:""}\n\nReply in under 150 words, plain text with **bold** labels: **What I noticed**, **Fix this first** (one concrete physical cue), **Do next** (exact next exercise with BPM, or move on).`;
 await tutorAsk(prompt,frames,out)}

/* ---------- one-minute changes ---------- */
function drillWidget(el,pair,opt){opt=opt||{};let left=60,iv=null;
 el.innerHTML=`<div class="goal"><span class="small mute">🎯 Your goal</span><p style="margin:2px 0 0">Switch <b>${esc(pair[0])} ⇄ ${esc(pair[1])}</b> as many times as you can in 1 minute, one strum per chord. Clean changes only. Best so far: <b data-best>${best(pair)}</b>. The target is ${GOAL}.</p></div>
 <div class="dia" style="margin-top:10px">${chordSVG(pair[0],88)}<b style="font-size:26px">⇄</b>${chordSVG(pair[1],88)}<div><div class="timer" data-t>1:00</div><div class="small" data-lc></div></div></div>
 <div class="row" style="margin-top:10px"><button class="pri" data-go style="min-height:52px">● Start 1 minute</button><button data-hear>▶ Hear the change</button></div>
 <div data-end style="margin-top:10px"></div>`;
 const t=el.querySelector("[data-t]"),lc=el.querySelector("[data-lc]");let un=null,count=0,live=false;
 el.querySelector("[data-hear]").onclick=()=>{E.strum(CH,pair[0],0);setTimeout(()=>E.strum(CH,pair[1],0),900)};
 const finish=()=>{clearInterval(iv);un&&un();un=null;E.tone(880);t.textContent="Time!";const end=el.querySelector("[data-end]");
  end.innerHTML=`<div class="row"><label>Clean changes <input class="num" type="number" inputmode="numeric" min="1" max="200" data-n value="${live&&count?count:""}"></label><button class="pri" data-log>Save</button></div>${live?`<p class="small mute" style="margin:4px 0 0">I counted ${count}. Correct it if I missed some or counted messy ones.</p>`:""}<div data-msg></div>`;
  end.querySelector("[data-log]").onclick=()=>{const n=Math.round(+end.querySelector("[data-n]").value),m=end.querySelector("[data-msg]");if(!(n>0&&n<=200)){m.innerHTML=`<p class="small bad">Enter how many clean changes you made.</p>`;return}
   const prev=best(pair);S.logs.push({p:pair[0]+"|"+pair[1],n,d:today()});if(S.logs.length>3000)S.logs=S.logs.slice(-3000);S.days=Object.assign(S.days||{},{[today()]:1});save();el.querySelector("[data-best]").textContent=best(pair);
   const txt=n>=GOAL?"✓ Pair cleared! That change is now automatic enough for songs.":n>prev?`New best: up ${n-prev}. ${GOAL-n} to go. This improves fastest with one minute a day, every day.`:`Saved. Your best is still ${prev}. On a slow day, focus on clean landings rather than speed.`;
   speak(n>=GOAL?"Pair cleared.":n>prev?"New best.":"Saved.");m.innerHTML=`<p style="margin:10px 0 0">${esc(txt)}</p>${opt.onNext?`<div class="row" style="margin-top:8px"><button class="pri" data-nx>${esc(opt.nextLabel||"Next step →")}</button></div>`:""}`;
   if(opt.onPass)opt.onPass();if(m.querySelector("[data-nx]"))m.querySelector("[data-nx]").onclick=opt.onNext}};
 el.querySelector("[data-go]").onclick=async e=>{clearInterval(iv);un&&un();un=null;el.querySelector("[data-end]").innerHTML="";live=await micReady();E.ac();left=60;count=0;t.textContent="1:00";e.target.textContent="↺ Restart";
  if(live){L.setChords(pair,0);let h=[],stable=null;lc.innerHTML='🎙 Counted: <b data-c style="font-size:22px">0</b>';un=L.on_("chord",c=>{if(!c||!c.n||c.score<0.72){h=[];return}h.push(c.n);if(h.length>3)h.shift();if(h.length===3&&h.every(x=>x===c.n)&&c.n!==stable){if(stable&&pair.includes(c.n)&&pair.includes(stable)){count++;const x=lc.querySelector("[data-c]");x&&(x.textContent=count)}stable=c.n}})}
  stopAll();activeStop=()=>{clearInterval(iv);un&&un();un=null};iv=setInterval(()=>{left--;t.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");if(left<=0){activeStop=null;finish()}},1000)};}

/* ---------- recording upload + tutor ---------- */
/* ---------- recording + tutor ---------- */
let samp=null,sampImg=false;
async function blobB64(b){return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(",")[1]);f.readAsDataURL(b)})}
async function tutorAsk(prompt,images,out){if(!samp&&CFG.tutorUrl){if(!(await jwt())){out.innerHTML='Log in under <a href="#tools">Tools</a> to use the tutor.';return}out.textContent="Thinking…";
  try{const imgs=[];for(const b of (images||[]).slice(0,4))imgs.push(await blobB64(b));const j=await hostedCall({prompt,images:imgs});out.innerHTML=j&&j._ok?md(j.text||""):esc((j&&j.error)||"The tutor couldn't answer.")}catch(e){out.textContent="The tutor couldn't be reached."}return}
 if(!samp){out.textContent="The tutor isn't connected in this version yet.";return}out.textContent="Thinking…";
 try{const r=await samp(prompt,{images:images&&images.length&&sampImg?images:undefined,modelTier:"default",cache:false,onText:({text})=>{out.innerHTML=md(text)}});out.innerHTML=md(r.text)}
 catch(e){out.textContent=e&&e.code==="rate_limited"?"The tutor needs a short break. Try again in a minute.":"The tutor couldn't answer this time."}}
const md=t=>esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
const PROFILE="Student: left-handed person playing a right-handed acoustic guitar, so he strums with his non-dominant hand. About 6 months of playing. Knows basic open chords but changes are slow and strumming is his weakest skill. He is a personal trainer, so training analogies (reps, progressive overload, motor learning) land well. He learns visually. Be warm but direct, like an in-person teacher. No disclaimers.";
function recordWidget(el,ctx){
 el.innerHTML=`<div class="hint">For the cleanest result, play with the click in headphones, or with no click at all. The phone speaker's click confuses the measuring. Hold or prop the phone about 50 cm from the sound hole.</div>
 <div class="row" style="margin-top:10px"><label class="pri" style="display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:10px;background:var(--hot);color:#fff;font-weight:600;cursor:pointer">● Record video<input type="file" accept="video/*" capture="user" hidden data-f></label>
 <label style="display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:10px;border:1.5px solid var(--line);font-weight:600;cursor:pointer">🎙 Record audio<input type="file" accept="audio/*" capture hidden data-f></label>
 <label style="display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:10px;border:1.5px solid var(--line);font-weight:600;cursor:pointer">Choose a file<input type="file" accept="audio/*,video/*" hidden data-f></label></div><div data-res style="margin-top:14px"></div>`;
 el.querySelectorAll("[data-f]").forEach(inp=>inp.onchange=async()=>{const f=inp.files&&inp.files[0];inp.value="";if(!f)return;const R=el.querySelector("[data-res]");R.innerHTML=`<p class="mute">Listening to your take…</p>`;
  try{stopAll();const {x,sr}=await E.decodeFile(f);const so=ctx.song?song(ctx.song):null;const sec=so?so.secs[ctx.sec||0]:null;const pat=ctx.pat||(so?so.pat:"pend");
   const chords=sec?sec.bars:(ctx.chords?ctx.chords.map(c=>[c]):null);const names=new Set();(chords||[]).forEach(b=>b.forEach(c=>names.add(c)));const templates={};names.forEach(n=>templates[n]=E.pitchClasses(CH,n,so?so.capo:0));
   const bpm=ctx.bpm||(so?work(so):80);await new Promise(r=>setTimeout(r,30));
   const a=E.analyzeSamples(x,sr,{bpm,cells:PAT[pat].c.length,pattern:PAT[pat].c,chords,templates:names.size>1?templates:(names.size===1?templates:null),muted:ctx.muted||S.quiet});
   renderResult(R,a,pat,ctx,f)}catch(e){R.innerHTML=`<p class="bad">I couldn't read that file. Try recording audio instead, or a shorter clip.</p>`}})}
function renderResult(R,a,pat,ctx,file){if(!a.ok){R.innerHTML=`<p class="bad">${esc(a.msg)}</p>`;return}
 const labs=PAT[pat].c.length===6?["1","2","3","4","5","6"]:["1","&","2","&","3","&","4","&"];
 const tv=a.tempo>a.target*1.04?"faster than the target: you rushed":a.tempo<a.target*0.96?"slower than the target: you dragged":"right on the target";
 const drift=a.tempoStart&&a.tempoEnd&&Math.abs(a.tempoEnd-a.tempoStart)>2?(a.tempoEnd>a.tempoStart?` You sped up from ${a.tempoStart} to ${a.tempoEnd} during the take.`:` You slowed from ${a.tempoStart} to ${a.tempoEnd} during the take.`):" Your tempo held steady from start to finish.";
 R.innerHTML=`<div class="stats"><div class="stat"><span class="mute small">On the beat</span><b>${a.onGrid}%</b><span class="small">of strums within 35 ms</span></div>
 <div class="stat"><span class="mute small">Average miss</span><b>${a.meanDevMs} ms</b><span class="small">${a.meanDevMs<25?"tight":a.meanDevMs<45?"getting there":"loose"}</span></div>
 <div class="stat"><span class="mute small">Your tempo</span><b>${a.tempo}</b><span class="small">target ${a.target}</span></div>
 ${a.chordMatch!=null?`<div class="stat"><span class="mute small">Right chord</span><b>${a.chordMatch}%</b><span class="small">approximate</span></div>`:""}</div>
 <p style="margin:12px 0 4px">${esc(a.tempo)} BPM is ${tv}.${esc(drift)}</p>
 <h3 style="margin-top:14px">Timing, strum by strum</h3><p class="mute small" style="margin:2px 0 6px">Each dot is a strum. The middle line is the beat. Above means late, below means early. Green dots are within 35 ms.</p><div class="fig" data-fig></div>
 <h3 style="margin-top:14px">Pattern check</h3><p class="mute small" style="margin:2px 0 6px">How often you hit each slot over ${esc(a.bars)} bars. Orange slots should be hit, dashed slots skipped.</p>
 <div class="grid8" style="grid-template-columns:repeat(${a.cellRate.length},minmax(0,1fr))">${a.cellRate.map((c,i)=>`<div class="cell ${c.expected?"":"gh"}" style="aspect-ratio:auto;padding:8px 2px"><small>${labs[i]}</small><span style="font-size:clamp(12px,3.4vw,18px)" class="${c.expected?(c.rate>=.8?"ok":c.rate>=.6?"":"bad"):(c.rate>.4?"bad":"ok")}">${Math.round(c.rate*100)}%</span></div>`).join("")}</div>
 ${a.clarity&&Object.keys(a.clarity).length?`<p class="small" style="margin-top:10px">Chord clarity (how much of the sound belongs to the chord): ${Object.entries(a.clarity).map(([k,v])=>`<b>${esc(k)}</b> ${v}%`).join(" · ")}</p>`:""}
 <div class="card tutor" style="margin-top:14px"><h3>Tutor feedback</h3><div class="out" data-out style="margin-top:6px"><span class="mute">Get a teacher's read on this take: what's working, what to fix first, and a drill.</span></div><button class="pri" data-ask style="margin-top:10px">Get feedback</button></div>`;
 const fig=R.querySelector("[data-fig]");const draw=()=>{const W=fig.clientWidth,H=fig.clientHeight;if(!W)return;const T=a.devs.length?a.devs[a.devs.length-1][0]:1,t0=a.devs[0][0];const y=v=>H/2+Math.max(-1,Math.min(1,v/150))*(H/2-10);
  fig.innerHTML=`<svg viewBox="0 0 ${W} ${H}"><rect x="0" y="${y(-35)}" width="${W}" height="${y(35)-y(-35)}" fill="var(--ok)" opacity=".12"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="currentColor" opacity=".4"/><text x="4" y="14" font-size="11" fill="currentColor" opacity=".6">late</text><text x="4" y="${H-4}" font-size="11" fill="currentColor" opacity=".6">early</text>${a.devs.map(([t,d])=>`<circle cx="${8+(t-t0)/(T-t0||1)*(W-16)}" cy="${y(d)}" r="3.5" fill="${Math.abs(d)<=35?"var(--ok)":"var(--hot)"}"/>`).join("")}</svg>`};
 const ro=new ResizeObserver(draw);ro.observe(fig);draw();
 const rec={d:today(),lesson:ctx.lesson||null,song:ctx.song||null,tempo:a.tempo,target:a.target,onGrid:a.onGrid,meanDevMs:a.meanDevMs,chordMatch:a.chordMatch};S.recs.push(rec);if(S.recs.length>60)S.recs=S.recs.slice(-60);save();
 R.querySelector("[data-ask]").onclick=async e=>{e.target.disabled=true;const out=R.querySelector("[data-out]");out.textContent="Looking at your take…";const frames=await E.grabFrames(file,4);
  const so=ctx.song?song(ctx.song):null;const sum=Object.assign({},a);delete sum.devs;const prev=S.recs.slice(-6,-1);
  const prompt=`You are a guitar teacher giving feedback on one recorded take.\n${PROFILE}\n\nWhat he was practising: ${ctx.title||"practice"}${so?` (song: ${so.t}, chord loop: ${(so.secs[ctx.sec||0].bars).map(b=>b.join("/")).join(" | ")}${so.capo?", capo "+so.capo:""})`:""}. Strum pattern: ${PAT[pat].n} = ${PAT[pat].say} (slots 1 & 2 & 3 & 4 &; "-" slots are air swings). Target tempo ${a.target} BPM.${ctx.muted||S.quiet?" Strings were muted, so ignore chords.":""}\n\nMeasurements from the audio (automatic, approximate): ${JSON.stringify(sum)}\nField notes: onGrid = % of strums within 35 ms of the beat grid; meanDevMs = average distance from the grid; tempoStart/tempoEnd = first and second half; cellRate = how often each pattern slot was hit (expected:true slots should be near 1, expected:false near 0); missed/extra list slot indexes; chordMatch = % of strums whose sound matched the expected chord; clarity = share of energy on the chord's notes (low can mean buzzing or muted strings).\nRecent earlier takes: ${JSON.stringify(prev)}\n${frames.length?"Attached are "+frames.length+" frames from his video. Comment on what you can actually see: strumming arm motion and wrist looseness, pick grip, fretting-hand thumb position and finger arch. Don't guess at what isn't visible.":""}\n\nReply in this shape, under 170 words, plain text with **bold** labels:\n**What's working:** one specific thing.\n**Fix this first:** the single most important problem and exactly how to fix it.\n**Drill:** one 2–5 minute drill with a BPM.\n**Next step:** stay at this tempo, add 5 BPM, or move to the next lesson.\nIf the measurements look unreliable (very few strums, lock below 0.5), say so and ask for a better recording instead.`;
  await tutorAsk(prompt,frames,out);e.target.disabled=false;e.target.textContent="Ask again"}}
function askBox(el,context){el.innerHTML=`<h3>Ask your tutor</h3><p class="mute small" style="margin:2px 0 8px">Stuck on something? Ask about this step in plain words.</p><textarea data-q placeholder="e.g. my ring finger keeps muting the high E string"></textarea><div class="row" style="margin-top:8px"><button data-a>Ask</button></div><div class="out" data-o style="margin-top:10px"></div>`;
 el.querySelector("[data-a]").onclick=()=>{const q=el.querySelector("[data-q]").value.trim();const o=el.querySelector("[data-o]");if(!q){o.textContent="Type a question first.";return}
  tutorAsk(`You are his guitar teacher.\n${PROFILE}\nHe is on this lesson: ${context}\nHis question: ${q}\nAnswer like an in-person teacher in under 140 words: concrete, physical cues he can try right now. Plain text, **bold** for key cues.`,null,o)}}


/* ---------- mic check + tuner ---------- */
function micCheckWidget(el){
 el.innerHTML=`<div class="row" style="justify-content:space-between"><button class="pri" data-mc>🎙 Start mic check</button><span>Strums heard: <b data-oc style="font:700 30px/1 'Barlow Condensed'">0</b> <span class="dot" data-dot></span></span></div>
 <div class="lvl" style="margin-top:10px"><i data-ml></i><em data-gm></em></div><p class="small mute" style="margin:4px 0 0" data-mt>The bar is what the mic hears. Only sounds that pass the marker count as a strum, so talking and small noises are ignored.</p>
 <div class="row" style="margin-top:10px"><button data-teach>Redo mic setup</button><span class="small" data-tm>${S.strumLev?"Strum volume saved.":""}</span></div>`;
 const q=s=>el.querySelector(s);let u=[],n=0,lv=0,gate=0,raf=0,on=false;
 const paint=()=>{if(!on)return;q("[data-ml]").style.width=Math.min(100,Math.sqrt(lv)*140)+"%";q("[data-gm]").style.left=Math.min(100,Math.sqrt(gate)*140)+"%";lv*=0.92;raf=requestAnimationFrame(paint)};
 const stop=()=>{on=false;u.forEach(f=>f());u=[];cancelAnimationFrame(raf);q("[data-mc]").textContent="🎙 Start mic check"};
 const start=async()=>{if(!(await micReady()))return false;on=true;n=0;q("[data-oc]").textContent="0";q("[data-mc]").textContent="Stop mic check";
  u.push(L.on_("onset",()=>{n++;q("[data-oc]").textContent=n;const d=q("[data-dot]");d.classList.add("hit");setTimeout(()=>d.classList.remove("hit"),150)}),L.on_("level",v=>{lv=Math.max(lv,v.lev);gate=v.gate}));paint();return true};
 q("[data-mc]").onclick=()=>on?stop():start();
 q("[data-teach]").onclick=async()=>{stop();S.strumLev=0;if(await micReady())q("[data-tm]").textContent="Saved. Start the mic check and try it: talk, tap the table, then strum."};
 return stop}
function tunerWidget(el){const NAMES=["E","A","D","G","B","E"],NUM=[6,5,4,3,2,1],FULL=["low E","A","D","G","B","high E"];
 el.innerHTML=`<div class="tuner"><div class="tstr">${NAMES.map((n,i)=>`<button data-s="${i}" aria-label="String ${NUM[i]}, ${FULL[i]}"><b>${n}</b><small>${NUM[i]}</small></button>`).join("")}</div>
 <div class="tmain"><div class="tnote" data-n>–</div><div class="tmsg" data-m>Tap start, then pluck one string</div><div class="small mute" data-sub>&nbsp;</div></div>
 <div class="gauge" aria-hidden="true"><div class="gz"></div>${[-50,-25,-10,10,25,50].map(c=>`<i style="left:${50+c}%"></i>`).join("")}<b class="gc"></b><div class="needle" data-nd></div></div>
 <div class="row small mute" style="justify-content:space-between"><span>♭ too low</span><span data-hz></span><span>too high ♯</span></div>
 <div class="lvl" style="height:6px;margin-top:10px"><i data-lv></i></div>
 <div class="row" style="margin-top:10px;justify-content:space-between"><button class="pri" data-go style="min-height:52px;flex:1">🎙 Start tuner</button></div><p class="small mute" data-mode style="margin:8px 0 0">It finds the string you pluck. Tap a string above to lock onto it.</p></div>`;
 const q=s=>el.querySelector(s),root=el.querySelector(".tuner"),btns=[...el.querySelectorAll("[data-s]")];
 let un=[],lock=null,est=-1,hist=[],pend=[],ema=0,nulls=0,inTune=0,locked=false,settle=0,allow=true,prevR=0,tuned=new Set(),lv=0,raf=0,on=false;
 const mark=()=>btns.forEach((b,j)=>{b.classList.toggle("cur",j===est);b.classList.toggle("done",tuned.has(j));b.classList.toggle("lock",j===lock)});
 const rest=txt=>{est=-1;hist=[];pend=[];inTune=0;locked=false;allow=true;root.classList.remove("ok");const nd=q("[data-nd]");nd.style.left="50%";nd.style.opacity=".25";q("[data-n]").textContent=lock!==null?NAMES[lock]:"–";q("[data-m]").textContent=txt;q("[data-sub]").innerHTML="&nbsp;";q("[data-hz]").textContent="";mark()};
 btns.forEach((b,i)=>b.onclick=()=>{lock=lock===i?null:i;q("[data-mode]").textContent=lock===null?"It finds the string you pluck. Tap a string above to lock onto it.":`Locked on string ${NUM[lock]} (${FULL[lock]}). Tap it again to unlock.`;rest(on?(lock===null?"Pluck a string":`Pluck the ${FULL[lock]} string`):"Tap start, then pluck one string")});
 const onPitch=p=>{if(!p||p.conf<0.85){nulls++;if(nulls===9)q("[data-nd]").style.opacity=".25";if(nulls===32)rest(lock===null?"Pluck a string":`Pluck the ${FULL[lock]} string`);prevR*=0.9;return}
  nulls=0;if(p.rms>prevR*1.8&&prevR>0){settle=2;pend=[];allow=true}prevR=prevR?prevR*0.6+p.rms*0.4:p.rms;if(settle>0){settle--;return}
  let bi=lock,c;if(bi===null){c=1e9;E.OPEN.forEach((f,i)=>{const x=1200*Math.log2(p.f/f);if(Math.abs(x)<Math.abs(c)){c=x;bi=i}})}else{c=1200*Math.log2(p.f/E.OPEN[bi]);while(c>700)c-=1200;while(c<-700)c+=1200}
  if(est<0||allow){pend.push([bi,c]);if(pend.length>3)pend.shift();if(pend.length<3||!pend.every(x=>x[0]===bi&&Math.abs(x[1]-c)<30))return;if(bi!==est){inTune=0;locked=false}est=bi;hist=pend.map(x=>x[1]);ema=median(hist);pend=[];allow=false;mark()}
  else{if(bi!==est||Math.abs(c-median(hist))>80)return;hist.push(c);if(hist.length>5)hist.shift();ema+=0.35*(median(hist)-ema)}
  const ok=locked?Math.abs(ema)<=8:Math.abs(ema)<=5;inTune=ok?inTune+1:0;if(!ok)locked=false;if(inTune>=13&&!locked){locked=true;tuned.add(est);mark();try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}}
  const nd=q("[data-nd]");nd.style.opacity="1";nd.style.left=(50+Math.max(-50,Math.min(50,ema)))+"%";root.classList.toggle("ok",ok);q("[data-n]").textContent=NAMES[est];
  const nxt=[0,1,2,3,4,5].find(i=>!tuned.has(i));q("[data-m]").textContent=locked?"In tune ✓":ok?"Hold it…":ema<0?"Tighten ↑":"Loosen ↓";
  q("[data-sub]").textContent=locked?(nxt===undefined?"All 6 strings in tune":`Next: pluck the ${FULL[nxt]} string`):ok?"almost there":`${Math.abs(Math.round(ema))} cents too ${ema<0?"low":"high"}${Math.abs(ema)>45?" (a long way off)":""}`;
  q("[data-hz]").textContent=`${p.f.toFixed(1)} Hz → ${E.OPEN[est].toFixed(1)}`};
 const paint=()=>{if(!on)return;q("[data-lv]").style.width=Math.min(100,Math.sqrt(lv)*140)+"%";lv*=0.9;raf=requestAnimationFrame(paint)};
 const stop=()=>{on=false;un.forEach(f=>f());un=[];cancelAnimationFrame(raf);q("[data-go]").textContent="🎙 Start tuner";q("[data-lv]").style.width="0"};
 q("[data-go]").onclick=async()=>{if(on){stop();rest("Tap start, then pluck one string");return}if(!(await micReady({noSetup:true})))return;on=true;q("[data-go]").textContent="Stop tuner";rest(lock===null?"Pluck a string":`Pluck the ${FULL[lock]} string`);un.push(L.on_("pitch",onPitch),L.on_("level",v=>{lv=Math.max(lv,v.lev)}));paint()};
 return stop}

/* ---------- views ---------- */
function nav(n){document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("cur",a.dataset.n===n))}
const PRACTICE_TYPES=["pattern","play","check","drill"];
const stepKey=(l,i)=>l.id+":"+i;
const isPractice=s=>PRACTICE_TYPES.includes(s.type);
function streak(){const d=S.days||{};let n=0;const t=new Date();for(;;){const k=t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");if(d[k]){n++;t.setDate(t.getDate()-1)}else if(n===0&&k===today()){t.setDate(t.getDate()-1)}else break}return n}
function coachBrief(){const nx=nextLesson(),st=curStage(),pairs=[...st.pairs].sort((a,b)=>best(a)-best(b)),wp=pairs[0],so=song(st.songs[0]);const days=Object.keys(S.days||{}).sort(),last=days[days.length-1],sk=streak();
 const all=Object.values(S.att||{}).flat(),recent=all.slice(-12),passes=recent.filter(a=>a.pass).length;const lines=[];
 if(!days.length)lines.push("Welcome. I'm going to get you playing real songs, cleanly, as fast as your hands allow. We start with the strumming hand, because that's your weak side. Ten focused minutes a day beats an hour on Sunday.");
 else{if(last!==today()){const gap=Math.round((new Date(today())-new Date(last))/864e5);lines.push(gap>2?`It's been ${gap} days. No guilt. We'll ease back in with the warm-up and pick up where you left off.`:sk>1?`${sk}-day streak. Consistency is what's building this, so keep it alive today.`:"Good to see you back. Today keeps the chain going.")}
  else lines.push(`You've already put work in today.${sk>1?` That's ${sk} days in a row.`:""}`);
  if(recent.length>=3)lines.push(passes/recent.length>=0.7?`You've passed ${passes} of your last ${recent.length} attempts, so you're ready for more challenge. When an attempt passes, take the level-up.`:passes/recent.length<0.35?`Only ${passes} of your last ${recent.length} attempts passed. That's a sign to slow down 5–10 BPM. Clean reps wire the skill; messy reps wire the mess.`:`${passes} of your last ${recent.length} attempts passed. That's the right difficulty, where learning happens.`)}
 if(wp){const b=best(wp);lines.push(b>=GOAL?`Your chord changes are in good shape.`:b?`Focus change: ${wp[0]} ⇄ ${wp[1]}, best ${b} a minute. Getting it to ${GOAL} is what makes ${so.t} flow.`:`First chord-change test today: ${wp[0]} ⇄ ${wp[1]}. It's in your daily practice.`)}
 if(so){const w=work(so);lines.push(`${so.t}: working tempo ${w} of about ${so.bpm} BPM${w>=so.bpm?". You've reached the record's tempo. Time to sing along.":"."}`)}
 lines.push(`Today: ${S.done[nx.id]?"daily practice":"lesson “"+nx.t+"”, then daily practice"}.`);return lines}
function home(){nav("home");const nx=nextLesson();const done=LESSONS.filter(l=>S.done[l.id]).length;const partial=LESSONS.filter(l=>S.done[l.id]&&!S.done[l.id].full);const st=streak();const pracToday=S.practice&&S.practice[today()];
 const cb=coachBrief();view.innerHTML=`<div class="card coach"><div class="row" style="gap:12px;align-items:flex-start"><div class="avatar" aria-hidden="true">🎸</div><div style="flex:1"><span class="mute small">Your coach</span>${cb.map(x=>`<p style="margin:4px 0">${esc(x)}</p>`).join("")}<details style="margin-top:6px"><summary class="small" style="cursor:pointer;min-height:40px;display:flex;align-items:center">Talk to your coach</summary><textarea data-cq placeholder="e.g. what should I focus on this week? / my wrist gets tired"></textarea><div class="row" style="margin-top:6px"><button data-ca>Ask</button><button data-cw>Weekly review</button></div><div class="out" data-co style="margin-top:8px"></div></details></div></div></div>
 <div class="card hero" style="margin-top:14px"><div class="row" style="justify-content:space-between"><span class="mute small">Today's plan</span>${st?`<span class="chip">🔥 ${st}-day streak</span>`:""}</div>
 <ol class="plan"><li class="${S.done[nx.id]?"pdone":""}"><a href="#lesson-${nx.id}"><b>Lesson:</b> ${esc(nx.t)}</a> <span class="mute small">${nx.mins} min · ${esc(nx.goal)}</span></li>
 <li class="${pracToday?"pdone":""}"><a href="#practice"><b>Daily practice</b></a> <span class="mute small">${pracToday?"done today ✓":"about 10 min: warm-up, changes, song"}</span></li>
 ${partial.length?`<li><a href="#lesson-${partial[0].id}"><b>Repeat:</b> ${esc(partial[0].t)}</a> <span class="mute small">has skipped steps</span></li>`:""}</ol>
 <div class="meter"><i style="width:${Math.round(done/LESSONS.length*100)}%"></i></div><span class="mute small">${done} of ${LESSONS.length} lessons done</span>
 <div class="row"><a href="#lesson-${nx.id}"><button class="pri">${done?"Continue the lesson":"Start your first lesson"}</button></a></div></div>
 ${UNITS.map((u,ui)=>{const ls=LESSONS.filter(l=>l.unit===ui);if(!ls.length)return"";return `<section class="unit"><h2>${ui===0?"Warm-up: ":"Unit "+ui+": "}${esc(u)}</h2><div class="ls">${ls.map(l=>{const d=S.done[l.id];return `<a class="li ${d?(d.full?"done":"part"):""} ${l.id===nx.id?"next":""}" href="#lesson-${l.id}"><span class="ck">${d?(d.full?"✓":"◐"):""}</span><span><b>${esc(l.t)}</b><br><span class="mute small">${esc(l.goal)}</span></span><span class="mute small">${l.mins}′</span></a>`}).join("")}</div></section>`}).join("")}`;
 const progress=()=>JSON.stringify({lessonsDone:Object.keys(S.done).length,lessonsTotal:LESSONS.length,next:nextLesson().t,stage:curStage().n,changesBest:Object.fromEntries(curStage().pairs.map(p=>[p.join("⇄"),best(p)])),songTempos:Object.fromEntries(SONGS.filter(x=>S.songs[x.id]).map(x=>[x.t,S.songs[x.id].bpm+"/"+x.bpm])),recentAttempts:Object.entries(S.att||{}).map(([k,v])=>[k,v.slice(-5)]).slice(-10),streak:streak(),practiceDays:Object.keys(S.days||{}).slice(-21)});
 const co=$("[data-co]");$("[data-ca]").onclick=()=>{const q=$("[data-cq]").value.trim();if(!q){co.textContent="Type a question first.";return}tutorAsk(`You are Rafn's personal guitar coach: deeply invested in making him great, direct, specific, encouraging but honest.\n${PROFILE}\nHis progress data: ${progress()}\nHis question: ${q}\nAnswer in under 160 words with concrete actions. Plain text, **bold** key points.`,null,co)};
 $("[data-cw]").onclick=()=>tutorAsk(`You are Rafn's personal guitar coach: deeply invested in making him great, direct, specific, encouraging but honest.\n${PROFILE}\nHis progress data: ${progress()}\nWrite his weekly review in under 200 words, plain text with **bold** labels: **What went well**, **What's holding you back** (be specific, based on the data), **This week's focus** (one or two priorities with exact targets: BPM, changes per minute, lessons), **Coach's challenge** (one stretch goal).`,null,co)}
let stepI=0,curL=null,cur=null;
function lesson(id){nav("home");const l=LESSONS.find(x=>x.id===id);if(!l)return home();if(curL!==id){curL=id;const first=l.steps.findIndex((s,i)=>isPractice(s)&&S.steps[stepKey(l,i)]!=="pass");stepI=S.done[id]&&!S.done[id].full&&first>=0?first:0}
 const n=l.steps.length,fin=stepI>=n;
 view.innerHTML=`<a href="#home" class="small mute">← All lessons</a><div style="margin-top:8px"><span class="mute small">${esc(UNITS[l.unit])} · step ${Math.min(stepI+1,n)} of ${n}</span><h1>${esc(l.t)}</h1></div>
 <div class="steps">${l.steps.map((s,i)=>{const k=S.steps[stepKey(l,i)];return `<i class="${k==="pass"?"p":i<stepI?"d":i===stepI?"c":""}" title="${isPractice(s)?(k==="pass"?"passed":"practice step"):"read"}"></i>`}).join("")}<i class="${fin?"c":""}"></i></div>
 <div class="card" id="stp"></div><div class="row" style="justify-content:space-between;margin-top:12px" id="lnav"></div><div class="card tutor" id="ask" style="margin-top:16px"></div>`;
 const go=d=>{stopAll();stepI+=d;lesson(id);scrollTo(0,0)};
 const navR=()=>{const s=l.steps[stepI];const k=s&&S.steps[stepKey(l,stepI)];let right="";
  if(!fin){if(!isPractice(s))right=`<button class="pri" id="nx">Got it →</button>`;else if(k==="pass")right=`<button class="pri" id="nx">Next step →</button>`;else right=`<button id="nx" class="ghost">Skip for now →</button>`}
  $("#lnav").innerHTML=`<button id="bk" ${stepI===0?"disabled":""}>← Back</button>${right}`;$("#bk").onclick=()=>go(-1);if($("#nx"))$("#nx").onclick=()=>{if(s&&isPractice(s)&&S.steps[stepKey(l,stepI)]!=="pass"){S.steps[stepKey(l,stepI)]="skip";save()}go(1)}};
 if(fin)renderFinish($("#stp"),l);else renderStep($("#stp"),l.steps[stepI],l,stepI,()=>{S.steps[stepKey(l,stepI)]="pass";save();navR()},()=>go(1));navR();
 askBox($("#ask"),l.t+(fin?"":" — step: "+(l.steps[stepI].title||l.steps[stepI].chord||"")))}
function renderStep(box,s,l,i,onPass,onNext){const T=s.title||(s.chord?"Learn "+s.chord:"");const pr=isPractice(s);let h=`<div class="step"><div class="row" style="justify-content:space-between"><h2>${esc(T)}</h2>${pr?`<span class="chip">${S.steps[stepKey(l,i)]==="pass"?"✓ passed":"practice"}</span>`:""}</div>`;
 if(s.type==="text"){h+=`<p class="body">${s.body}</p>${s.visual?VIS[s.visual]:""}`}
 else if(s.type==="anatomy"){h+=`<div class="dia">${chordSVG("Em",170)}<ul class="tips"><li>Thick bar on top = the <b>nut</b></li><li>Left line = <b>thick low E</b> string</li><li><b>Brown dot + number</b> = which finger, where</li><li><b>○</b> = play open &nbsp; <b>×</b> = skip</li></ul></div><p class="body">${s.body}</p>`}
 else if(s.type==="quiz"){h+=`<p class="body">${esc(s.q)}</p><div class="dia">${chordSVG(s.chord,130)}<div class="opts">${s.opts.map((o,j)=>`<button data-o="${j}">${esc(o)}</button>`).join("")}</div></div><p data-r></p>`}
 else if(s.type==="tones"){h+=`<p class="body">${s.body}</p><div class="row">${["E","A","D","G","B","E"].map((n,j)=>`<button data-t="${j}" style="min-width:56px">${n}</button>`).join("")}</div><p class="small mute">Or use the built-in tuner under <a href="#tools">Tools</a>.</p>`}
 else if(s.type==="chord"){const tp=TIPS[s.chord]||[];h+=`<div class="dia">${chordSVG(s.chord,170)}<div><div class="cname">${esc(s.chord)}</div><div class="row" style="margin-top:10px"><button data-h>▶ Hear it</button><button data-p>▶ Pluck test</button></div></div></div><ul class="tips">${tp.map(t=>`<li>${esc(t)}</li>`).join("")}</ul><p class="body small mute">Pluck test: place the chord and pick each string from low to high. Fix any dead or buzzing string before you strum. Then lift your hand off, place it again, and repeat 5 times.</p>`}
 else if(s.type==="move"){h+=`<div class="dia">${chordSVG(s.from,130)}<b style="font-size:34px">→</b>${chordSVG(s.to,130)}</div><p class="body">${s.body}</p><div class="row"><button data-mv>▶ Hear the change</button></div>`}
 else if(pr){h+=`${s.body?`<p class="body">${s.body}</p>`:""}<div data-w></div>`}
 box.innerHTML=h+`</div>`;
 if(s.type==="quiz")box.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const ok=+b.dataset.o===s.a;box.querySelector("[data-r]").innerHTML=`<span class="${ok?"ok":"bad"}"><b>${ok?"Correct.":"Not quite."}</b></span> ${esc(s.why)}`});
 if(s.type==="tones")box.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>E.tone(E.OPEN[+b.dataset.t]));
 if(s.type==="chord"){box.querySelector("[data-h]").onclick=()=>E.strum(CH,s.chord,0);box.querySelector("[data-p]").onclick=()=>{E.ac();E.chordFreqs(CH,s.chord,0).filter(Boolean).forEach((f,j)=>setTimeout(()=>E.tone(f),j*450))}}
 if(s.type==="move")box.querySelector("[data-mv]").onclick=()=>{[0,1,2,3].forEach(j=>setTimeout(()=>E.strum(CH,j%2?s.to:s.from,0),j*1000))};
 const w=box.querySelector("[data-w]");const key=stepKey(l,i);const common={key,title:l.t+": "+T,onPass,onNext};
 if(s.type==="pattern")attemptWidget(w,Object.assign({pat:s.pat,bpm:s.bpm,chord:s.chord,allowQuiet:true,useLevel:true},common));
 if(s.type==="play"){const so=song(s.song);attemptWidget(w,Object.assign({song:s.song,sec:s.sec,bpm:s.bpm||work(so)},common))}
 if(s.type==="check"){const so=s.song?song(s.song):null;attemptWidget(w,Object.assign(so?{song:s.song,sec:s.sec,bpm:s.bpm||work(so),useLevel:true}:{pat:s.pat,bpm:s.bpm,chord:s.chords?s.chords[0]:null,muted:s.muted,useLevel:true},common,{nextLabel:"Finish the lesson →"}))}
 if(s.type==="drill")drillWidget(w,s.pair,{onPass,onNext})}
function renderFinish(box,l){const i=LESSONS.indexOf(l),nx=LESSONS[i+1];const pr=l.steps.map((s,j)=>[s,j]).filter(([s])=>isPractice(s));const passed=pr.filter(([,j])=>S.steps[stepKey(l,j)]==="pass");const full=passed.length===pr.length;
 S.done[l.id]={d:today(),full};S.days=Object.assign(S.days||{},{[today()]:1});save();speak(full?"Lesson complete.":"Lesson done, with a few steps to repeat.");
 box.innerHTML=`<div class="step"><div class="verdict ${full?"pass":""}"><b>${full?"✓ Lesson complete":"Lesson done, with steps to repeat"}</b></div>
 <ul class="tips" style="margin-top:12px">${pr.map(([s,j])=>`<li>${S.steps[stepKey(l,j)]==="pass"?"✓":"○"} ${esc(s.title||s.type)}${S.steps[stepKey(l,j)]==="pass"?"":` <span class="mute small">(skipped)</span>`}</li>`).join("")}</ul>
 <p class="body">${full?"Every practice step passed. That skill is in your hands now, and daily practice will keep it there.":`You skipped ${pr.length-passed.length} practice step${pr.length-passed.length>1?"s":""}. That's fine for now. Repeat them tomorrow, after your daily practice, before you move on.`}</p>
 <div class="row">${nx?`<a href="#lesson-${nx.id}"><button class="pri">Next lesson: ${esc(nx.t)} →</button></a>`:""}${full?"":`<button id="rep">Repeat skipped steps</button>`}<a href="#practice"><button>Daily practice</button></a></div></div>`;
 if($("#rep"))$("#rep").onclick=()=>{curL=null;lesson(l.id)}}
function songs(){nav("songs");view.innerHTML=`<h1>Your songs</h1><p class="mute">Each song has a chart, a guide guitar and graded attempts. Pass an attempt and your working tempo moves up.</p><div class="songs">${SONGS.map(s=>{const w=work(s);return `<a href="#song-${s.id}" class="card"><span class="mute small">Unit ${s.st}</span><h3>${esc(s.t)}</h3><span class="mute small">${esc(s.a)}${s.capo?" · capo "+s.capo:""}</span><div class="row" style="margin:8px 0">${[...new Set(s.secs.flatMap(x=>x.bars.flat()))].map(c=>`<span class="chip">${esc(c)}</span>`).join("")}</div><div class="meter"><i style="width:${Math.min(100,w/s.bpm*100)}%"></i></div><span class="small">Working ${w} of ≈${s.bpm} BPM</span></a>`}).join("")}</div>`}
let secI=0,curS=null;
function songView(id){nav("songs");const s=song(id);if(!s)return songs();if(curS!==id){curS=id;secI=0}const sec=s.secs[secI];
 view.innerHTML=`<a href="#songs" class="small mute">← All songs</a><h1 style="margin-top:8px">${esc(s.t)}</h1><p class="mute" style="margin:4px 0 12px">${esc(s.a)}${s.capo?` · <b>capo ${s.capo}</b> (or play without it, just lower in pitch)`:""} · ${esc(PAT[s.pat].n)} strum${s.note?" · "+esc(s.note):""} · record tempo ≈${s.bpm}</p>
 ${s.secs.length>1?`<div class="sec-tabs">${s.secs.map((x,i)=>`<button data-s="${i}" class="${i===secI?"on":""}">${esc(x.n)}</button>`).join("")}</div>`:""}
 <div class="card" style="margin-top:10px"><h3>${esc(sec.n)}</h3>${sec.note?`<p class="mute small" style="margin:2px 0 8px">${esc(sec.note)}</p>`:""}<div id="aw"></div></div>
 ${micCapable()?"":`<details class="card" style="margin-top:14px"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center"><b>Upload a recording for feedback instead</b></summary><div id="rw" style="margin-top:8px"></div></details>`}
 <p class="small mute">Listen to the original: <a href="https://open.spotify.com/search/${encodeURIComponent(s.t+" "+s.a)}" target="_blank" rel="noopener">Spotify</a> · <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.t+" "+s.a)}" target="_blank" rel="noopener">YouTube</a></p>`;
 document.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{stopAll();secI=+b.dataset.s;songView(id)});
 attemptWidget($("#aw"),{key:"song:"+id+":"+secI,title:"Playing "+s.t+" ("+sec.n+")",song:id,sec:secI,bpm:work(s)});
 if($("#rw"))recordWidget($("#rw"),{title:"Playing "+s.t,song:id,sec:secI,bpm:work(s)})}
let pI=0,pPlan=null,pDay=null;
function buildPlan(){const st=curStage();const pairs=[...st.pairs].sort((a,b)=>best(a)-best(b)).slice(0,2);const so=song(st.songs[0]);const q=S.quiet;
 return [{t:"Warm-up: the pendulum",d:"Loosen the strumming arm: the hand never stops, down on the numbers and up on the '&'."+(q?" Strings muted.":""),k:"att",cfg:{key:"pr:pend",title:"Warm-up pendulum",pat:"pend",bpm:70,chord:"Em",muted:q,useLevel:true,cons:70}},
  ...pairs.map(p=>({t:`Changes: ${p[0]} ⇄ ${p[1]}`,d:"One minute. This is the fastest way to make songs flow.",k:"drill",pair:p})),
  {t:`Song: ${so.t}`,d:"At your working tempo. Keep going through mistakes, like a real performance.",k:"att",cfg:{key:"song:"+so.id+":0",title:"Daily practice: "+so.t,song:so.id,sec:0,bpm:work(so)}},
  {t:`Level-up try: ${so.t} +5`,d:"One try at 5 BPM faster. If you pass, it becomes your new working tempo.",k:"att",cfg:{key:"song:"+so.id+":0",title:"Level-up try: "+so.t,song:so.id,sec:0,bpm:work(so)+5}}]}
function practice(){nav("practice");if(!pPlan||pDay!==today()){pPlan=buildPlan();pI=0;pDay=today();pPlan.res={}}const st=curStage();
 if(pI>=pPlan.length){const done=Object.values(pPlan.res).filter(x=>x==="pass").length;S.practice=Object.assign(S.practice||{},{[today()]:{passed:done,of:pPlan.length}});S.days=Object.assign(S.days||{},{[today()]:1});save();speak("Practice done. See you tomorrow.");
  view.innerHTML=`<h1>Practice done ✓</h1><div class="card hero"><p class="body">You passed <b>${done} of ${pPlan.length}</b> blocks today.${streak()>1?` That's a <b>${streak()}-day streak</b> 🔥.`:""}</p>
  <ul class="tips">${pPlan.map((b,i)=>`<li>${pPlan.res[i]==="pass"?"✓":"○"} ${esc(b.t)}</li>`).join("")}</ul>
  <p class="body">Tomorrow the session adapts: your weakest chord changes come first, and the song starts at your new working tempo.</p><div class="row"><a href="#home"><button class="pri">Back to today's plan</button></a><button id="again">Run it again</button></div></div>`;
  $("#again").onclick=()=>{pPlan=null;practice()};return}
 const b=pPlan[pI];
 view.innerHTML=`<h1>Daily practice</h1><p class="mute" style="margin:4px 0 10px">Built from where you are: <b>${esc(st.n)}</b>. Block ${pI+1} of ${pPlan.length}.</p>
 <div class="steps">${pPlan.map((x,i)=>`<i class="${pPlan.res[i]==="pass"?"p":i<pI?"d":i===pI?"c":""}"></i>`).join("")}</div>
 <div class="card"><h2>${esc(b.t)}</h2><p class="body" style="margin:4px 0 12px">${esc(b.d)}</p><div id="pw"></div></div><div class="row" style="justify-content:space-between;margin-top:12px" id="pnav"></div>`;
 const go=()=>{stopAll();pI++;practice();scrollTo(0,0)};const navR=()=>{const ok=pPlan.res[pI]==="pass";$("#pnav").innerHTML=`<span></span><button id="pn" class="${ok?"pri":"ghost"}">${ok?"Next block →":"Skip this block →"}</button>`;$("#pn").onclick=go};
 const onPass=()=>{pPlan.res[pI]="pass";navR()};navR();
 if(b.k==="att")attemptWidget($("#pw"),Object.assign({},b.cfg,{onPass,onNext:go,nextLabel:"Next block →"}));else drillWidget($("#pw"),b.pair,{onPass,onNext:go,nextLabel:"Next block →"})}
function tools(){nav("tools");const all=Object.keys(CH);
 view.innerHTML=`<h1>Tools</h1>
 <div class="card" style="margin-top:12px"><h2>Tuner</h2><div id="tw" style="margin-top:8px"></div></div>
 <div class="card" style="margin-top:12px"><h2>Mic check</h2><div id="mcw" style="margin-top:8px"></div>
 <details style="margin-top:12px"><summary class="small" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Timing calibration</summary><p class="mute small">Current audio delay: <b data-lat></b>. Grading uses steadiness, so a small error here can't fail you. It only affects the "ahead/behind" note.</p>
 <div class="row"><button data-cs>Calibrate with speaker</button><button data-ch>Calibrate with headphones</button><button data-m="-10">−10 ms</button><button data-m="10">+10 ms</button></div><p class="small" data-cm></p></details></div>
 <div class="card" style="margin-top:12px"><h2>Metronome and strum grid</h2><div class="sec-tabs" style="margin:8px 0">${Object.keys(PAT).map(k=>`<button data-p="${k}">${esc(PAT[k].n)}</button>`).join("")}</div><div id="mw"></div></div>
 <div class="card" style="margin-top:12px"><h2>Coach's voice</h2><button data-sp class="${S.speak===false?"":"on"}">Spoken feedback: ${S.speak===false?"off":"on"}</button></div>
 ${sb?`<div class="card" style="margin-top:12px"><h2>Your account</h2><div data-acct></div></div>`:""}
 <div class="card" style="margin-top:12px"><h2>Chord book</h2><p class="mute small">Tap a chord to hear it.</p><div class="chords">${all.map(n=>`<button data-c="${esc(n)}">${chordSVG(n,90)}<span>${esc(n)}</span></button>`).join("")}</div></div>`;
 let p="folk";const mk=()=>playerWidget($("#mw"),{pat:p,bpm:70,chord:"Em"});mk();
 document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{stopAll();p=b.dataset.p;mk();hook()});document.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>E.strum(CH,b.dataset.c,0));
 const stopT=tunerWidget($("#tw")),stopM=micCheckWidget($("#mcw"));const hook=()=>{const prev=activeStop;activeStop=()=>{stopT();stopM();prev&&prev()}};hook();
 const latShow=()=>{$("[data-lat]").textContent=S.lat!=null?Math.round(S.lat*1000)+" ms":"not measured yet"};latShow();
 $("[data-cs]").onclick=async()=>{const cm=$("[data-cm]");if(!micCapable()){cm.textContent="No microphone here.";return}try{await L.ensure()}catch(e){cm.textContent="Microphone blocked.";return}cm.textContent="Listening to test clicks: stay quiet…";const r=await L.calibrate();S.lat=r.lat;L.lat=r.lat;save();latShow();cm.textContent=r.ok?"Calibrated.":"Couldn't hear the clicks through the speaker. Use the headphone option."};
 $("[data-ch]").onclick=async()=>{const cm=$("[data-cm]");if(!(await micReady()))return;cm.textContent="Put your headphones on. After the 4 count-in clicks, strum once (muted is fine) exactly on each of the next 8 clicks.";stopAll();const got=[];const un=L.on_("onset",o=>got.push(o.t));
  player.start({pattern:"D-D-D-D-",bpm:80,guitar:false,click:true,countIn:true,onCell:e=>{if(e.bar>=2){player.stop();un();const beats=player.slots.filter(s=>s.bar>=0&&s.bar<2&&s.cell%2===0);const offs=[];beats.forEach(b=>{let bd=9;got.forEach(t=>{const d=t-b.t;if(Math.abs(d)<Math.abs(bd))bd=d});if(Math.abs(bd)<0.3)offs.push(bd)});
   if(offs.length>=5){S.lat=median(offs);L.lat=S.lat;save();latShow();cm.textContent=`Calibrated from ${offs.length} strums.`}else cm.textContent=`I only heard ${offs.length} of 8 strums. Strum a bit louder and try again.`}}})};
 document.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{S.lat=Math.max(0,(S.lat||0.03)+ +b.dataset.m/1000);if(L)L.lat=S.lat;save();latShow()});
 $("[data-sp]").onclick=e=>{S.speak=S.speak===false;save();e.target.textContent="Spoken feedback: "+(S.speak===false?"off":"on");e.target.classList.toggle("on",S.speak!==false);if(S.speak!==false)speak("Spoken feedback is on.")};
 renderAcct()}
function renderAcct(){const el=$("[data-acct]");if(!el)return;
 if(sbUser){el.innerHTML=`<p>Logged in as <b>${esc(sbUser.email)}</b>. The tutor and progress sync are on.</p><button data-so>Log out</button>`;el.querySelector("[data-so]").onclick=async()=>{await sb.auth.signOut();sbUser=null;renderAcct()};return}
 el.innerHTML=`<p class="mute small">Log in to use the AI tutor and sync progress between your devices. You'll get a login link by email.</p><div class="row"><input type="email" data-em placeholder="you@example.com" autocomplete="email" style="min-height:44px;padding:0 10px;border-radius:10px;border:1.5px solid var(--line);background:var(--bg);flex:1;min-width:200px"><button class="pri" data-sl>Email me a link</button></div><p class="small" data-msg></p>`;
 el.querySelector("[data-sl]").onclick=async()=>{const em=el.querySelector("[data-em]").value.trim(),m=el.querySelector("[data-msg]");if(!/^\S+@\S+\.\S+$/.test(em)){m.textContent="Enter your email address first.";return}m.textContent="Sending…";
  const {error}=await sb.auth.signInWithOtp({email:em,options:{emailRedirectTo:CFG.site,shouldCreateUser:false}});if(error){m.textContent="Couldn't send the email: "+error.message;return}m.innerHTML=`Check your email. Open the link on this device, <b>or</b> type the 6-digit code here (use the code if you added Guitar lab to your home screen):<div class="row" style="margin-top:8px"><input data-code inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="123456" class="num" style="width:140px"><button data-vc>Log in</button></div><span data-ve></span>`;
  m.querySelector("[data-vc]").onclick=async()=>{const code=m.querySelector("[data-code]").value.trim(),ve=m.querySelector("[data-ve]");if(!/^\d{6,8}$/.test(code)){ve.textContent="Enter the code from the email.";return}
   const {error:e2}=await sb.auth.verifyOtp({email:em,token:code,type:"email"});ve.textContent=e2?"That code didn't work: "+e2.message:"Logged in."}}}
function route(){stopAll();const h=location.hash.slice(1);
 if(h.startsWith("lesson-"))lesson(h.slice(7));else if(h.startsWith("song-"))songView(h.slice(5));else if(h==="songs")songs();else if(h==="practice")practice();else if(h==="tools")tools();else home()}
const lb=$("#live");if(lb)lb.onclick=async()=>{if(L&&L.on){L.stop();micBtn();return}await micReady()};micBtn();
const qb=$("#quiet");const qset=()=>{qb.textContent="Quiet mode: "+(S.quiet?"on":"off");qb.classList.toggle("on",S.quiet);qb.setAttribute("aria-pressed",String(S.quiet))};
qb.onclick=()=>{S.quiet=!S.quiet;save();qset();pPlan=null;route()};qset();
addEventListener("hashchange",()=>{curL=null;route();scrollTo(0,0)});route();
(async()=>{try{if(!(window.claude&&claude.use)){if(!CFG.supabaseUrl)return;await new Promise((res,rej)=>{const sc=document.createElement("script");sc.src="supabase.js";sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)});
  sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,detectSessionInUrl:true,flowType:"implicit"}});
  const pull=async()=>{const j=await hostedCall({action:"get"});if(j&&j._ok&&j.s&&typeof j.s==="object"){S=Object.assign(S,j.s);["steps","att","days","practice"].forEach(k=>S[k]=S[k]||{});try{localStorage.setItem("guitarlab2",JSON.stringify(S))}catch(e){}qset();if(!player.on)route()}else if(j&&j._ok)hostedPush()};
  sb.auth.onAuthStateChange((ev,ses)=>{const was=sbUser;sbUser=ses?ses.user:null;if(ev==="SIGNED_IN"&&!was){setTimeout(pull,0);if(/access_token/.test(location.hash))history.replaceState(null,"",location.pathname+"#home")}renderAcct()});
  const {data}=await sb.auth.getSession();sbUser=data.session?data.session.user:null;if(sbUser)pull();if(location.hash==="#tools")route();return}const [db,u,sm]=await Promise.all([claude.use("db"),claude.use("user"),claude.use("sample")]);
 if(sm){samp=sm;try{sampImg=!!((await sm.limits()).images)}catch(e){}}
 const id=u&&await u.id();if(db&&id){ref=db.doc("data/users/"+id+"/guitar2");const snap=await Promise.race([ref.get(),new Promise((_,r)=>setTimeout(()=>r(0),10000))]);const d=snap&&snap.exists&&snap.data();
  if(d&&d.s&&typeof d.s==="object"){const keepL=curL,keepI=stepI;S=Object.assign(S,JSON.parse(JSON.stringify(d.s)));["steps","att","days","practice"].forEach(k=>S[k]=S[k]||{});qset();if(!player.on){curL=keepL;stepI=keepI;const sc=scrollY;route();scrollTo(0,sc)}}else push()}}catch(e){}})();
}
