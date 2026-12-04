{
const {CH,TIPS,PAT,SONGS,LESSONS,STAGES,UNITS}=window.GL;const E=window.GLE;
const $=s=>document.querySelector(s),view=$("#view");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const GOAL=30;

/* ---------- state + sync ---------- */
let S={done:{},logs:[],songs:{},recs:[],quiet:false};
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


/* ---------- live listening ---------- */
const L=window.GLL,CFG=window.GLCONFIG||{};
function toast(html){let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";t.className="card";t.style.cssText="margin:0 0 14px;border-color:var(--hot)";view.before(t)}t.innerHTML=html+` <button class="small" style="min-height:36px;margin-left:6px" onclick="this.parentNode.remove()">OK</button>`}
async function liveOn(){if(!L||!L.supported()){toast(`Live listening needs the hosted version of Guitar lab${CFG.site?`: <a href="${CFG.site}" target="_blank" rel="noopener">open it here</a>`:""}.`);return false}
 try{await L.start()}catch(e){toast(`The microphone is blocked here.${CFG.site&&!location.href.startsWith(CFG.site)?` Open the live version: <a href="${CFG.site}" target="_blank" rel="noopener">${esc(CFG.site)}</a>.`:" Allow microphone access in your browser settings and try again."}`);return false}
 if(S.lat==null){toast("Calibrating… stay quiet for 5 seconds with the sound on.");const r=await L.calibrate();S.lat=r.lat;save();toast(r.ok?`Calibrated: your device's audio delay is ${Math.round(r.lat*1000)} ms. Live listening is on.`:`Couldn't hear the test clicks (headphones?), so I'm using an estimate of ${Math.round(r.lat*1000)} ms. Live listening is on.`)}
 else L.lat=S.lat;return true}
function livePanel(el,player,opt){
 el.innerHTML=`<div class="live card" style="margin-top:12px;padding:12px;border-color:var(--ok)"><div class="row" style="justify-content:space-between"><b>🎙 Listening</b><span class="chip" data-tr>Play along…</span></div>
 <svg data-g viewBox="0 0 300 44" width="100%" height="44" aria-label="Timing of your last strums"><rect x="0" y="8" width="300" height="28" rx="6" fill="var(--line)" opacity=".5"/><rect x="122" y="8" width="56" height="28" fill="var(--ok)" opacity=".3"/><line x1="150" x2="150" y1="4" y2="40" stroke="currentColor"/><text x="4" y="42" font-size="9" fill="currentColor" opacity=".6">early</text><text x="270" y="42" font-size="9" fill="currentColor" opacity=".6">late</text><g data-d></g></svg>
 <div class="small">On time <b data-on>–</b> · Strums <b data-n>0</b> · Extra <b data-x>0</b> · Missed <b data-m>0</b></div>
 ${opt.chords?`<div class="row small" style="margin-top:6px"><span>Hearing</span><b data-ch style="min-width:70px">–</b><div class="meter" style="flex:1;min-width:80px"><i data-cl style="width:0;background:var(--ok)"></i></div></div>`:""}</div>`;
 const q=k=>el.querySelector(k);let devs=[],hit=new Set(),extra=0,missed=0,ema=0,cur=null;const cells=opt.cells;
 const flash=(c,cl)=>{const x=cells[c];if(!x)return;x.classList.add(cl);setTimeout(()=>x.classList.remove(cl),260)};
 const draw=()=>{q("[data-d]").innerHTML=devs.slice(-14).map((d,i,a)=>`<circle cx="${150+Math.max(-1,Math.min(1,d/0.15))*140}" cy="22" r="${i===a.length-1?7:4}" fill="${Math.abs(d)<=0.03?"var(--ok)":"var(--hot)"}" opacity="${0.35+0.65*(i+1)/a.length}"/>`).join("");
  q("[data-on]").textContent=devs.length?Math.round(100*devs.filter(d=>Math.abs(d)<=0.03).length/devs.length)+"%":"–";q("[data-n]").textContent=devs.length;q("[data-x]").textContent=extra;q("[data-m]").textContent=missed;
  q("[data-tr]").textContent=devs.length<4?"Play along…":ema<-0.015?"Rushing: relax, wait for the click":ema>0.015?"Dragging: lead the beat a little":"Locked in"};
 const u1=L.on_("onset",o=>{if(!player.on)return;const t=o.t-L.lat;let b=null,bd=9;for(const s of player.slots){if(s.bar<0)continue;const d=t-s.t;if(Math.abs(d)<Math.abs(bd)){bd=d;b=s}}if(!b||Math.abs(bd)>player.dt*0.5)return;
  if(b.sym==="-"){extra++;flash(b.cell,"bad")}else if(!hit.has(b.t)){hit.add(b.t);devs.push(bd);ema=ema*0.8+bd*0.2;flash(b.cell,Math.abs(bd)<=0.03?"good":"meh")}draw()});
 const u2=opt.chords?L.on_("chord",c=>{const ch=q("[data-ch]"),cl=q("[data-cl]");if(!c||!c.n){ch.textContent="–";cl.style.width="0";return}ch.textContent=c.n+(cur?(c.n===cur?" ✓":" ✗"):"");ch.className=cur?(c.n===cur?"ok":"bad"):"";cl.style.width=Math.round(Math.min(1,c.clarity)*100)+"%"}):null;
 return{onCell(e){if(e.chord)cur=e.chord;const now=e.t;for(const s of player.slots){if(s.bar<0||s.ck||s.t>now-0.3)continue;s.ck=1;if(s.sym!=="-"&&!hit.has(s.t))missed++}draw()},destroy(){u1();u2&&u2()}}}

/* ---------- player widget ---------- */
const player=new E.Player(CH);let activeStop=null;
function stopAll(){player.stop();if(activeStop){activeStop();activeStop=null}}
function playerWidget(el,cfg){
 const so=cfg.song?song(cfg.song):null;const sec=so?so.secs[cfg.sec||0]:null;let bpm=cfg.bpm||(so?work(so):80);const pat=cfg.pat||(so?so.pat:"pend");
 const muted=cfg.muted||(S.quiet&&cfg.allowMute);let guitar=true,clk=true;
 el.innerHTML=`${so?`<div class="now-next"><div><div class="mute small">Now</div><div class="cname" data-now>${esc(sec.bars[0][0])}</div></div><div data-nd>${chordSVG(sec.bars[0][0],96)}</div><div class="nx"><div class="mute small">Next</div><div data-xd>${chordSVG(sec.bars[1%sec.bars.length][0],58)}</div></div><div class="big-count" data-cnt></div></div>
 <div class="chart" style="margin:12px 0">${sec.bars.map((b,i)=>`<div class="bar" data-b="${i}">${b.map(esc).join(" <span class='mute'>/</span> ")}</div>`).join("")}</div>`:(cfg.chord?`<div class="row"><b>${esc(cfg.chord)}</b>${muted?'<span class="chip">muted</span>':""}<span class="big-count" data-cnt style="font-size:40px;min-height:40px"></span></div>`:`<span class="big-count" data-cnt style="font-size:40px;min-height:40px"></span>`)}
 ${grid(pat)}<p class="mute small" style="margin:6px 0 10px">Say it: <i>${esc(PAT[pat].say)}</i>. Dashed boxes are air swings: your hand still moves.</p>
 <div class="row" style="justify-content:space-between"><div class="row"><button data-d="-5" aria-label="5 BPM slower">−5</button><span class="bpm" data-bpm>${bpm}</span><button data-d="5" aria-label="5 BPM faster">+5</button><span class="mute small">BPM</span></div>
 <button class="pri" data-play style="min-width:110px">▶ Play</button></div>
 <div class="row" style="margin-top:8px"><button data-g class="on">Guide guitar</button><button data-k class="on">Click</button></div><div data-live></div>`;
 const cells=[...el.querySelectorAll(".cell")];let lit=null,lastBar=-2,panel=null;
 const reset=()=>{if(panel){panel.destroy();panel=null}el.querySelector("[data-play]").textContent="▶ Play";cells.forEach(c=>c.classList.remove("lit"));el.querySelectorAll(".bar.now").forEach(b=>b.classList.remove("now"));const ct=el.querySelector("[data-cnt]");if(ct)ct.textContent=""};
 const onCell=e=>{panel&&panel.onCell(e);if(lit)lit.classList.remove("lit");lit=cells[e.cell];lit&&lit.classList.add("lit");const ct=el.querySelector("[data-cnt]");
  if(e.bar<0){ct&&(ct.textContent=e.cell%(pat==="six"?3:2)===0?String(Math.floor(e.cell/(pat==="six"?3:2))+1):ct.textContent)}else if(ct&&ct.textContent)ct.textContent="";
  if(sec&&e.bar!==lastBar&&e.bar>=0){lastBar=e.bar;const bi=e.bar%sec.bars.length;el.querySelectorAll(".bar").forEach(b=>b.classList.toggle("now",+b.dataset.b===bi));
   const nb=sec.bars[(bi+1)%sec.bars.length];el.querySelector("[data-xd]").innerHTML=chordSVG(nb[0],58)}
  if(sec&&e.chord&&el.querySelector("[data-now]").textContent!==e.chord){el.querySelector("[data-now]").textContent=e.chord;el.querySelector("[data-nd]").innerHTML=chordSVG(e.chord,96)}};
 const start=()=>{stopAll();activeStop=reset;el.querySelector("[data-play]").textContent="■ Stop";lastBar=-2;const live=S.live&&L&&L.on;
  if(live&&guitar&&!S.guideOk){guitar=false;el.querySelector("[data-g]").classList.remove("on");toast("Guide guitar is off while listening, so I only hear you. Turn it back on if you're wearing headphones.");S.guideOk=1;save()}
  const chs=muted?null:sec?[...new Set(sec.bars.flat())]:(cfg.chord?[cfg.chord]:null);if(live){L.setChords(chs,so?so.capo:0);panel=livePanel(el.querySelector("[data-live]"),player,{cells,chords:chs})}
  player.start({pattern:PAT[pat].c,bpm,bars:sec?sec.bars:null,chord:cfg.chord,capo:so?so.capo:0,muted,guitar,click:clk,countIn:true,onCell,liveClick:live})};
 el.querySelector("[data-play]").onclick=()=>player.on&&activeStop===reset?stopAll():start();
 el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{bpm=Math.max(40,Math.min(200,bpm+ +b.dataset.d));el.querySelector("[data-bpm]").textContent=bpm;if(player.on&&activeStop===reset)start();cfg.onBpm&&cfg.onBpm(bpm)});
 el.querySelector("[data-g]").onclick=e=>{guitar=!guitar;e.target.classList.toggle("on",guitar);if(player.on&&activeStop===reset)start()};
 el.querySelector("[data-k]").onclick=e=>{clk=!clk;e.target.classList.toggle("on",clk);if(player.on&&activeStop===reset)start()};
 return {get bpm(){return bpm}}}

/* ---------- drill widget ---------- */
function drillWidget(el,pair){let left=60,iv=null;
 el.innerHTML=`<div class="dia">${chordSVG(pair[0],92)}<b style="font-size:28px">⇄</b>${chordSVG(pair[1],92)}<div><div class="timer" data-t>1:00</div><div class="mute small">Best: <b data-best>${best(pair)}</b> / ${GOAL}</div></div></div>
 <div class="row" style="margin-top:10px"><button class="pri" data-go>Start 1 minute</button><button data-hear>Hear the change</button></div>
 <div class="row" style="margin-top:10px"><label>Clean changes <input class="num" type="number" inputmode="numeric" min="1" max="200" data-n></label><button data-log>Save</button><span class="small" data-msg></span></div>`;
 const t=el.querySelector("[data-t]");
 let un=null,count=0;const cnt=document.createElement("div");cnt.className="small";el.querySelector("[data-go]").after(cnt);
 el.querySelector("[data-go]").onclick=e=>{clearInterval(iv);un&&un();un=null;left=60;t.textContent="1:00";E.ac();e.target.textContent="Restart";count=0;cnt.textContent="";
  if(S.live&&L&&L.on){L.setChords(pair,0);let hist=[],stable=null;cnt.innerHTML='🎙 Counting your changes: <b data-lc style="font-size:22px">0</b>';
   un=L.on_("chord",c=>{if(!c||!c.n||c.score<0.72){hist=[];return}hist.push(c.n);if(hist.length>3)hist.shift();if(hist.length===3&&hist.every(h=>h===c.n)&&c.n!==stable){if(stable&&pair.includes(c.n)&&pair.includes(stable)){count++;const lc=el.querySelector("[data-lc]");lc&&(lc.textContent=count)}stable=c.n}})}
  iv=setInterval(()=>{left--;t.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");if(left<=0){clearInterval(iv);un&&un();un=null;E.tone(880);t.textContent="Time!";const inp=el.querySelector("[data-n]");if(count)inp.value=count;inp.focus()}},1000)};
 el.querySelector("[data-hear]").onclick=()=>{E.strum(CH,pair[0],0);setTimeout(()=>E.strum(CH,pair[1],0),900)};
 el.querySelector("[data-log]").onclick=()=>{const n=Math.round(+el.querySelector("[data-n]").value),m=el.querySelector("[data-msg]");if(!(n>0&&n<=200)){m.textContent="Enter how many clean changes you made";return}
  const prev=best(pair);S.logs.push({p:pair[0]+"|"+pair[1],n,d:today()});if(S.logs.length>3000)S.logs=S.logs.slice(-3000);save();el.querySelector("[data-best]").textContent=best(pair);
  m.textContent=n>=GOAL?"Pair cleared. Excellent.":n>prev?"New best! "+(GOAL-n)+" to go.":"Saved. Keep the changes clean rather than fast."}}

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

/* ---------- views ---------- */
function nav(n){document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("cur",a.dataset.n===n))}
function home(){nav("home");const nx=nextLesson();const done=LESSONS.filter(l=>S.done[l.id]).length;
 view.innerHTML=`<div class="card hero"><span class="mute small">${esc(UNITS[nx.unit])} · ${nx.mins} min</span><h1>${S.done[nx.id]?"Review: ":""}${esc(nx.t)}</h1><p style="margin:0">${esc(nx.goal)}</p><div class="meter"><i style="width:${Math.round(done/LESSONS.length*100)}%"></i></div><span class="mute small">${done} of ${LESSONS.length} lessons done</span><div class="row"><a href="#lesson-${nx.id}"><button class="pri">${done?"Continue":"Start your first lesson"}</button></a><a href="#practice"><button>Daily practice</button></a></div></div>
 ${UNITS.map((u,ui)=>{const ls=LESSONS.filter(l=>l.unit===ui);if(!ls.length)return"";return `<section class="unit"><h2>${ui===0?"Warm-up: ":"Unit "+ui+": "}${esc(u)}</h2>${ui===0?'<p class="mute small" style="margin:4px 0 0">A quick refresher. Lesson 3 on the strumming hand matters most for you.</p>':""}<div class="ls">${ls.map(l=>`<a class="li ${S.done[l.id]?"done":""} ${l.id===nx.id?"next":""}" href="#lesson-${l.id}"><span class="ck">${S.done[l.id]?"✓":""}</span><span><b>${esc(l.t)}</b><br><span class="mute small">${esc(l.goal)}</span></span><span class="mute small">${l.mins}′</span></a>`).join("")}</div></section>`}).join("")}`}
let stepI=0,curL=null;
function lesson(id){nav("home");const l=LESSONS.find(x=>x.id===id);if(!l)return home();if(curL!==id){curL=id;stepI=0}const n=l.steps.length;const fin=stepI>=n;
 view.innerHTML=`<a href="#home" class="small mute">← All lessons</a><div style="margin-top:8px"><span class="mute small">${esc(UNITS[l.unit])}</span><h1>${esc(l.t)}</h1></div>
 <div class="steps">${l.steps.map((_,i)=>`<i class="${i<stepI?"d":i===stepI?"c":""}"></i>`).join("")}<i class="${fin?"c":""}"></i></div><div class="card" id="stp"></div>
 <div class="row" style="justify-content:space-between;margin-top:12px"><button id="bk" ${stepI===0?"disabled":""}>← Back</button>${fin?"":`<button class="pri" id="nx">${stepI===n-1?"Finish":"Next →"}</button>`}</div><div class="card tutor" id="ask" style="margin-top:16px"></div>`;
 const box=$("#stp");if(fin)renderFinish(box,l);else renderStep(box,l.steps[stepI],l);
 $("#bk").onclick=()=>{stopAll();stepI--;lesson(id);scrollTo(0,0)};if($("#nx"))$("#nx").onclick=()=>{stopAll();stepI++;lesson(id);scrollTo(0,0)};
 askBox($("#ask"),l.t+(fin?"":" — step: "+(l.steps[stepI].title||l.steps[stepI].chord||"")))}
function renderStep(box,s,l){const T=s.title||(s.chord?"Learn "+s.chord:"");let h=`<div class="step"><h2>${esc(T)}</h2>`;
 if(s.type==="text"){h+=`<p class="body">${s.body}</p>${s.visual?VIS[s.visual]:""}`}
 else if(s.type==="anatomy"){h+=`<div class="dia">${chordSVG("Em",170)}<ul class="tips"><li>Thick lines on top = the <b>nut</b></li><li>Left line = <b>thick low E</b> string</li><li><b>Brown dot + number</b> = which finger, where</li><li><b>○</b> = play open &nbsp; <b>×</b> = skip</li></ul></div><p class="body">${s.body}</p>`}
 else if(s.type==="quiz"){h+=`<p class="body">${esc(s.q)}</p><div class="dia">${chordSVG(s.chord,130)}<div class="opts">${s.opts.map((o,i)=>`<button data-o="${i}">${esc(o)}</button>`).join("")}</div></div><p data-r></p>`}
 else if(s.type==="tones"){h+=`<p class="body">${s.body}</p><div class="row">${["E","A","D","G","B","E"].map((n,i)=>`<button data-t="${i}" style="min-width:56px">${n}${i===0?"₂":i===5?"₄":""}</button>`).join("")}</div>`}
 else if(s.type==="chord"){const tp=TIPS[s.chord]||[];h+=`<div class="dia">${chordSVG(s.chord,170)}<div><div class="cname">${esc(s.chord)}</div><div class="row" style="margin-top:10px"><button data-h>▶ Hear it</button><button data-p>▶ Pluck test</button></div></div></div><ul class="tips">${tp.map(t=>`<li>${esc(t)}</li>`).join("")}</ul><p class="body mute small">Pluck test: place the chord and pick each string from low to high. Fix any dead or buzzing string before you strum.</p>`}
 else if(s.type==="move"){h+=`<div class="dia">${chordSVG(s.from,130)}<b style="font-size:34px">→</b>${chordSVG(s.to,130)}</div><p class="body">${s.body}</p><div class="row"><button data-mv>▶ Hear the change</button></div>`}
 else if(s.type==="pattern"||s.type==="play"){h+=`${s.body?`<p class="body">${s.body}</p>`:""}<div data-w></div>`}
 else if(s.type==="drill"){h+=`<p class="body">${s.body}</p><div data-w></div>`}
 else if(s.type==="check"){h+=`<p class="body">${s.body}</p><details><summary class="small" style="cursor:pointer;min-height:44px;display:flex;align-items:center">Need the click or guide first?</summary><div data-w></div></details><div data-r></div>`}
 box.innerHTML=h+`</div>`;
 if(s.type==="quiz")box.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const ok=+b.dataset.o===s.a;box.querySelector("[data-r]").innerHTML=`<span class="${ok?"ok":"bad"}"><b>${ok?"Correct.":"Not quite."}</b></span> ${esc(s.why)}`});
 if(s.type==="tones")box.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>E.tone(E.OPEN[+b.dataset.t]));
 if(s.type==="chord"){box.querySelector("[data-h]").onclick=()=>E.strum(CH,s.chord,0);box.querySelector("[data-p]").onclick=()=>{E.ac();E.chordFreqs(CH,s.chord,0).filter(Boolean).forEach((f,i)=>setTimeout(()=>E.tone(f),i*450))}}
 if(s.type==="move")box.querySelector("[data-mv]").onclick=()=>{[0,1,2,3].forEach(i=>setTimeout(()=>E.strum(CH,i%2?s.to:s.from,0),i*1000))};
 if(s.type==="pattern")playerWidget(box.querySelector("[data-w]"),{pat:s.pat,bpm:s.bpm,chord:s.chord,allowMute:true});
 if(s.type==="play"){const so=song(s.song);playerWidget(box.querySelector("[data-w]"),{song:s.song,sec:s.sec,bpm:s.bpm||work(so)})}
 if(s.type==="drill")drillWidget(box.querySelector("[data-w]"),s.pair);
 if(s.type==="check"){const so=s.song?song(s.song):null;const bpm=s.bpm||(so?work(so):80);
  playerWidget(box.querySelector("[data-w]"),s.song?{song:s.song,sec:s.sec,bpm}:{pat:s.pat,bpm,chord:s.chords?s.chords[0]:null,muted:s.muted});
  recordWidget(box.querySelector("[data-r]"),{title:l.t,lesson:l.id,song:s.song,sec:s.sec,pat:s.pat,bpm,chords:s.chords,muted:s.muted})}}
function renderFinish(box,l){const i=LESSONS.indexOf(l),nx=LESSONS[i+1];
 box.innerHTML=`<div class="step"><h2>How did that feel?</h2><p class="body">Be honest. It decides what comes next.</p><div class="feel"><button data-f="easy">Easy</button><button data-f="ok">OK</button><button data-f="hard">Hard</button></div><p data-m></p></div>`;
 box.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{const f=b.dataset.f;S.done[l.id]={d:today(),feel:f};save();
  box.querySelector("[data-m]").innerHTML=(f==="hard"?`That's useful to know. Do this lesson again tomorrow before moving on. Repetition is where the skill sets. ${l.song?`Meanwhile, practise along on the <a href="#song-${l.song}">song page</a> at a slower tempo.`:""}`:f==="ok"?"Good. Move on, and spend a few minutes on this again in tomorrow's daily practice.":"Great, you're ready to move on.")+(nx?`<div class="row" style="margin-top:10px"><a href="#lesson-${nx.id}"><button class="pri">Next: ${esc(nx.t)} →</button></a></div>`:"")})}
function songs(){nav("songs");view.innerHTML=`<h1>Your songs</h1><p class="mute">Open a song to see its chart and play along with the guide guitar. Tempos are approximate.</p><div class="songs">${SONGS.map(s=>{const w=work(s);return `<a href="#song-${s.id}" class="card"><span class="mute small">Unit ${s.st}</span><h3>${esc(s.t)}</h3><span class="mute small">${esc(s.a)}${s.capo?" · capo "+s.capo:""}</span><div class="row" style="margin:8px 0">${[...new Set(s.secs.flatMap(x=>x.bars.flat()))].map(c=>`<span class="chip">${esc(c)}</span>`).join("")}</div><div class="meter"><i style="width:${Math.min(100,w/s.bpm*100)}%"></i></div><span class="small">Working ${w} of ≈${s.bpm} BPM</span></a>`}).join("")}</div>`}
let secI=0,curS=null;
function songView(id){nav("songs");const s=song(id);if(!s)return songs();if(curS!==id){curS=id;secI=0}const w=work(s),sec=s.secs[secI];
 view.innerHTML=`<a href="#songs" class="small mute">← All songs</a><h1 style="margin-top:8px">${esc(s.t)}</h1><p class="mute" style="margin:4px 0 12px">${esc(s.a)}${s.capo?` · <b>capo ${s.capo}</b> (or play without it, just lower in pitch)`:""} · ${esc(PAT[s.pat].n)} strum${s.note?" · "+esc(s.note):""}</p>
 ${s.secs.length>1?`<div class="sec-tabs">${s.secs.map((x,i)=>`<button data-s="${i}" class="${i===secI?"on":""}">${esc(x.n)}</button>`).join("")}</div>`:""}
 <div class="card" style="margin-top:10px"><h3>${esc(sec.n)}</h3>${sec.note?`<p class="mute small" style="margin:2px 0 8px">${esc(sec.note)}</p>`:""}<div id="pw"></div></div>
 <div class="card" style="margin-top:14px"><h3>Tempo ladder</h3><p class="small mute" style="margin:2px 0 8px">Working tempo <b>${w}</b> of ≈${s.bpm}. Clean run: +5. Two messy runs: −5.</p><div class="meter"><i style="width:${Math.min(100,w/s.bpm*100)}%"></i></div><div class="row" style="margin-top:10px"><button class="pri" id="up">Clean run +5</button><button id="dn">−5</button></div></div>
 <div class="card" style="margin-top:14px"><h3>Record and get feedback</h3><div id="rw" style="margin-top:8px"></div></div>
 <p class="small mute">Listen to the original: <a href="https://open.spotify.com/search/${encodeURIComponent(s.t+" "+s.a)}" target="_blank" rel="noopener">Spotify</a> · <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.t+" "+s.a)}" target="_blank" rel="noopener">YouTube</a></p>`;
 document.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{stopAll();secI=+b.dataset.s;songView(id)});
 playerWidget($("#pw"),{song:id,sec:secI,bpm:w});recordWidget($("#rw"),{title:"Playing "+s.t,song:id,sec:secI,bpm:w});
 $("#up").onclick=()=>{S.songs[id]={bpm:Math.min(s.bpm,w+5)};save();stopAll();songView(id)};$("#dn").onclick=()=>{S.songs[id]={bpm:Math.max(40,w-5)};save();stopAll();songView(id)}}
function practice(){nav("practice");const st=curStage();const pairs=[...st.pairs].sort((a,b)=>best(a)-best(b)).slice(0,2);const so=song(st.songs[0]);const q=S.quiet;
 view.innerHTML=`<h1>Daily practice</h1><p class="mute">About 15 minutes, built from where you are: <b>${esc(st.n)}</b>.${q?" Quiet mode: mute strings with your fretting hand for the warm-up and strum softly with your thumb.":""}</p>
 <div class="card"><span class="mute small">1 · 2 min</span><h2>Warm-up: the pendulum</h2><p class="body">Hand never stops: down on numbers, up on the '&'.${q?" Strings muted.":""}</p><div id="w1"></div></div>
 ${pairs.map((p,i)=>`<div class="card" style="margin-top:12px"><span class="mute small">${i+2} · 1 min</span><h2>Changes: ${esc(p[0])} ⇄ ${esc(p[1])}</h2><div id="d${i}" style="margin-top:8px"></div></div>`).join("")}
 <div class="card" style="margin-top:12px"><span class="mute small">${pairs.length+2} · 8 min</span><h2>Play: ${esc(so.t)}</h2><p class="body">At your working tempo. Run it start to finish without stopping, even if you miss chords.</p><div id="w2"></div></div>
 <div class="card" style="margin-top:12px"><span class="mute small">${pairs.length+3} · 2 min</span><h2>Record one take</h2><div id="w3" style="margin-top:8px"></div></div>`;
 playerWidget($("#w1"),{pat:"pend",bpm:70,chord:"Em",muted:q});pairs.forEach((p,i)=>drillWidget($("#d"+i),p));playerWidget($("#w2"),{song:so.id,sec:0,bpm:work(so)});recordWidget($("#w3"),{title:"Daily practice: "+so.t,song:so.id,sec:0,bpm:work(so)})}
function tools(){nav("tools");const all=Object.keys(CH);
 view.innerHTML=`<h1>Tools</h1><div class="card" style="margin-top:12px"><h2>Metronome and strum grid</h2><div class="sec-tabs" style="margin:8px 0">${Object.keys(PAT).map(k=>`<button data-p="${k}">${esc(PAT[k].n)}</button>`).join("")}</div><div id="mw"></div></div>
 <div class="card" style="margin-top:12px"><h2>Tuning notes</h2><p class="mute small">Tap to hear each open string.</p><div class="row">${["E","A","D","G","B","E"].map((n,i)=>`<button data-t="${i}" style="min-width:56px">${n}</button>`).join("")}</div></div>
 <div class="card" style="margin-top:12px"><h2>Tuner</h2><p class="mute small" data-tn>Uses your microphone. Pluck one string at a time.</p><div class="row"><button data-tun class="pri">🎙 Start tuner</button></div><div data-tw style="margin-top:10px"></div></div>
 <div class="card" style="margin-top:12px"><h2>Live listening</h2><p class="mute small">Your device's audio delay: <b>${S.lat!=null?Math.round(S.lat*1000)+" ms":"not measured yet"}</b>. Recalibrate if timing feedback looks shifted, e.g. after switching to headphones.</p><button data-cal>Recalibrate</button></div>${sb?`<div class="card" style="margin-top:12px"><h2>Your account</h2><div data-acct></div></div>`:""}
 <div class="card" style="margin-top:12px"><h2>Chord book</h2><p class="mute small">Tap a chord to hear it.</p><div class="chords">${all.map(n=>`<button data-c="${esc(n)}">${chordSVG(n,90)}<span>${esc(n)}</span></button>`).join("")}</div></div>`;
 let p="folk";const mk=()=>playerWidget($("#mw"),{pat:p,bpm:70,chord:"Em",allowMute:true});mk();
 document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{stopAll();p=b.dataset.p;mk()});document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>E.tone(E.OPEN[+b.dataset.t]));
 document.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>E.strum(CH,b.dataset.c,0));
 const tb=$("[data-tun]");let tu=null;tb.onclick=async()=>{if(tu){tu();tu=null;tb.textContent="🎙 Start tuner";return}if(!(await liveOn()))return;S.live=true;save();lset();tb.textContent="Stop tuner";const w=$("[data-tw]");
  tu=L.on_("pitch",p=>{if(!p){return}let bi=0,bc=1e9;E.OPEN.forEach((f,i)=>{const c=1200*Math.log2(p.f/f);if(Math.abs(c)<Math.abs(bc)){bc=c;bi=i}});const nm=["E low","A","D","G","B","E high"][bi];const ok=Math.abs(bc)<5;
   w.innerHTML=`<div class="row" style="gap:16px"><b style="font:700 48px/1 'Barlow Condensed'" class="${ok?"ok":""}">${nm}</b><span>${bc>0?"+":""}${Math.round(bc)} cents · ${ok?"in tune ✓":bc>0?"too high: loosen":"too low: tighten"}</span></div><svg viewBox="0 0 300 30" width="100%" height="30"><rect x="0" y="10" width="300" height="10" rx="5" fill="var(--line)"/><rect x="142" y="6" width="16" height="18" rx="3" fill="var(--ok)" opacity=".35"/><circle cx="${150+Math.max(-1,Math.min(1,bc/50))*140}" cy="15" r="8" fill="${ok?"var(--ok)":"var(--hot)"}"/></svg>`})};
 $("[data-cal]").onclick=async()=>{S.lat=null;await liveOn()};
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
const lb=$("#live");const lset=()=>{if(!lb)return;lb.textContent="🎙 Listen: "+(S.live&&L&&L.on?"on":"off");lb.classList.toggle("on",!!(S.live&&L&&L.on))};
if(lb)lb.onclick=async()=>{if(S.live&&L&&L.on){L.stop();S.live=false;save();lset();route();return}if(await liveOn()){S.live=true;save();lset();route()}};
const qb=$("#quiet");const qset=()=>{qb.textContent="Quiet mode: "+(S.quiet?"on":"off");qb.classList.toggle("on",S.quiet);qb.setAttribute("aria-pressed",String(S.quiet))};
qb.onclick=()=>{S.quiet=!S.quiet;save();qset();route()};qset();
addEventListener("hashchange",()=>{curL=null;route();scrollTo(0,0)});route();
(async()=>{try{if(!(window.claude&&claude.use)){if(!CFG.supabaseUrl)return;await new Promise((res,rej)=>{const sc=document.createElement("script");sc.src="supabase.js";sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)});
  sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,detectSessionInUrl:true,flowType:"implicit"}});
  const pull=async()=>{const j=await hostedCall({action:"get"});if(j&&j._ok&&j.s&&typeof j.s==="object"){S=Object.assign(S,j.s);try{localStorage.setItem("guitarlab2",JSON.stringify(S))}catch(e){}qset();if(!player.on)route()}else if(j&&j._ok)hostedPush()};
  sb.auth.onAuthStateChange((ev,ses)=>{const was=sbUser;sbUser=ses?ses.user:null;if(ev==="SIGNED_IN"&&!was){setTimeout(pull,0);if(/access_token/.test(location.hash))history.replaceState(null,"",location.pathname+"#home")}renderAcct()});
  const {data}=await sb.auth.getSession();sbUser=data.session?data.session.user:null;if(sbUser)pull();if(location.hash==="#tools")route();return}const [db,u,sm]=await Promise.all([claude.use("db"),claude.use("user"),claude.use("sample")]);
 if(sm){samp=sm;try{sampImg=!!((await sm.limits()).images)}catch(e){}}
 const id=u&&await u.id();if(db&&id){ref=db.doc("data/users/"+id+"/guitar2");const snap=await Promise.race([ref.get(),new Promise((_,r)=>setTimeout(()=>r(0),10000))]);const d=snap&&snap.exists&&snap.data();
  if(d&&d.s&&typeof d.s==="object"){const keepL=curL,keepI=stepI;S=Object.assign(S,JSON.parse(JSON.stringify(d.s)));qset();if(!player.on){curL=keepL;stepI=keepI;const sc=scrollY;route();scrollTo(0,sc)}}else push()}}catch(e){}})();
}
