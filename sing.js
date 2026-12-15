/* Singing: the first part of the voice coach (15 Dec 2026).
   Rafn is a beginner singer as well as a guitarist and wants a singing coach in the same app.
   This file has the Sing tab: a pitch mirror (what note he is singing, how far off, and a trace of the last few seconds)
   and a range finder (his lowest and highest comfortable notes, saved so later lessons can pick keys and exercises that fit).
   Listening comes from live.js ("vpitch", the voice reader). The pure parts (note names, held notes, range, voice type) run in node for tests. */
(function(root){
const NN=["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
const midiOf=f=>69+12*Math.log2(f/440);
const nameOf=m=>{const r=Math.round(m);return NN[((r%12)+12)%12]+(Math.floor(r/12)-1)};
const centsOf=m=>Math.round((m-Math.round(m))*100);
/* Held note: is the voice sitting on one note right now? Looks at the last `hold` seconds of readings ([{t,m}], oldest first):
   no gap over 0.15 s, and every reading within ±0.6 semitone of their middle. A slide passes through notes without holding them,
   so only notes he could actually sit on count. Returns the note (median, in MIDI) or null. Cheap: called on every reading. */
function heldAt(rd,hold){hold=hold||0.5;const n=rd.length;if(!n)return null;const end=rd[n-1].t,w=[];
 for(let i=n-1;i>=0;i--){if(i<n-1&&rd[i+1].t-rd[i].t>0.15)return null;w.push(rd[i].m);if(end-rd[i].t>=hold){const s=w.sort((a,b)=>a-b),md=s[s.length>>1];return s[s.length-1]-md<=0.6&&md-s[0]<=0.6?md:null}}
 return null}
/* Typical comfortable ranges (choir rules of thumb, in MIDI numbers). A beginner's range grows with practice, so this is a starting point only.
   The low note weighs more than the high one: a beginner's top notes are the part that grows most with training. */
const TYPES=[["bass",40,64],["baritone",45,69],["tenor",48,72],["alto",53,77],["mezzo-soprano",57,81],["soprano",60,84]];
function voiceType(lo,hi){let best=null,bs=-1e9;TYPES.forEach(([n,a,b])=>{const ov=Math.min(hi,b)-Math.max(lo,a),miss=Math.max(0,a-lo)+Math.max(0,hi-b);const sc=ov-miss-0.3*Math.abs(a-lo)-0.1*Math.abs(b-hi);if(sc>bs){bs=sc;best={n,lo:a,hi:b}}});return best}
const pure={midiOf,nameOf,centsOf,heldAt,voiceType,TYPES};

let A=null;const S_=()=>A.S();
/* readings: keep only confident ones, and smooth with a median of the last three, so a single stray frame never shows */
function reader(on){let h=[],last=0;return p=>{const now=performance.now()/1000;if(!p||p.conf<0.85){if(now-last>0.25){h=[];on(null)}return}last=now;h.push(midiOf(p.f));if(h.length>3)h.shift();const s=[...h].sort((a,b)=>a-b);on({m:s[s.length>>1],t:p.t||now,rms:p.rms})}}

/* the trace: last 6 seconds, one row per semitone, the view follows the voice smoothly */
function trace(cv){const ctx=cv.getContext("2d"),pts=[];let mid=null,raf=0,alive=true;/* the colour tokens are light-dark() pairs, which a canvas can't read: let the page resolve each one */
 const col=k=>{const d=document.createElement("i");d.style.color=`var(${k})`;cv.after(d);const c=getComputedStyle(d).color;d.remove();return c||"#888"};
 const C={line:col("--s3"),mute:col("--mute"),ok:col("--ok"),amb:col("--amb"),hot:col("--hot")};
 function draw(){if(!alive)return;const dpr=devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;if(cv.width!==W*dpr){cv.width=W*dpr;cv.height=H*dpr}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  const now=performance.now()/1000;while(pts.length&&now-pts[0].w>6)pts.shift();const rec=pts.filter(p=>p.m!=null&&now-p.w<2);
  if(rec.length){const s=rec.map(p=>p.m).sort((a,b)=>a-b),tg=s[s.length>>1];mid=mid==null?tg:mid+(tg-mid)*0.08}const c=mid==null?57:mid,span=14,y=m=>H/2-(m-c)*H/span;
  ctx.font="600 11px system-ui";ctx.textBaseline="middle";for(let m=Math.floor(c-span/2);m<=c+span/2;m++){const yy=y(m),nat=NN[((m%12)+12)%12].length===1;ctx.strokeStyle=C.line;ctx.globalAlpha=nat?0.9:0.35;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(34,yy);ctx.lineTo(W,yy);ctx.stroke();if(nat&&yy>8&&yy<H-8){ctx.globalAlpha=1;ctx.fillStyle=C.mute;ctx.fillText(nameOf(m),4,yy)}}
  ctx.globalAlpha=1;let prev=null;pts.forEach(p=>{if(p.m==null){prev=null;return}const x=W-(now-p.w)/6*(W-34),yy=y(p.m),off=Math.abs(p.m-Math.round(p.m))*100;ctx.strokeStyle=off<=15?C.ok:off<=35?C.amb:C.hot;ctx.lineWidth=4;ctx.lineCap="round";
   if(prev&&p.w-prev.w<0.15){ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(x,yy);ctx.stroke()}else{ctx.beginPath();ctx.arc(x,yy,2,0,7);ctx.stroke()}prev={x,y:yy,w:p.w}});
  raf=requestAnimationFrame(draw)}
 draw();return{add:m=>pts.push({m,w:performance.now()/1000}),stop:()=>{alive=false;cancelAnimationFrame(raf)}}}

const noteHTML=`<div class="tface"><div class="tnote" data-n>–</div><div class="tcents"><b data-c>&nbsp;</b><small data-cu></small></div></div>`;
function showNote(el,r){const n=el.querySelector("[data-n]"),c=el.querySelector("[data-c]"),u=el.querySelector("[data-cu]"),box=el.querySelector(".tuner");
 if(!r){box.classList.remove("live","tin");n.textContent="–";c.innerHTML="&nbsp;";u.textContent="";return}const ct=centsOf(r.m);box.classList.add("live");box.classList.toggle("tin",Math.abs(ct)<=15);
 n.textContent=nameOf(r.m);c.textContent=(ct>0?"+":"")+ct;u.textContent=Math.abs(ct)<=15?"in tune":ct>0?"cents sharp":"cents flat"}

function rangeCard(){const v=S_().voice;if(!v||v.lo==null)return`<div class="card" style="margin:14px 0"><h3>Your range</h3><p class="small mute" style="margin-top:4px">Not measured yet. It takes about a minute and lets the lessons pick notes that suit your voice.</p><button data-rf style="margin-top:12px;width:100%">${A.IC("mic")} Find my range</button></div>`;
 const t=voiceType(v.lo,v.hi),st=v.hi-v.lo;return`<div class="card" style="margin:14px 0"><div class="row sp"><h3>Your range</h3><span class="small mute">${A.esc(v.d||"")}</span></div>
 <p style="font:800 34px/1.1 var(--hd);margin:8px 0 2px">${nameOf(v.lo)} – ${nameOf(v.hi)}</p><p class="small mute">${st} semitones, about ${(st/12).toFixed(1)} octaves. Closest to a typical <b>${t.n}</b> range (${nameOf(t.lo)} – ${nameOf(t.hi)}). Ranges grow with practice, so this will change.</p>
 <button data-rf style="margin-top:12px;width:100%">Measure again</button></div>`}

function singView(el){const L=A.L;let rd=null,tr=null,un=null,on=false;
 el.innerHTML=`<h1>Sing</h1><p class="line">Sing any note on “ah” and watch where it lands. Green is in tune.</p>
 <div class="tuner">${noteHTML}</div><canvas data-tr style="display:block;width:100%;height:210px;border-radius:var(--r3);background:var(--s1);margin-top:8px"></canvas>
 <p class="small mute" data-ms style="text-align:center;margin-top:6px;min-height:1.4em">${A.micCapable()?"Tap Start and sing.":"The mic isn't available here, so the pitch mirror can't listen."}</p>
 <div data-rc>${rangeCard()}</div>
 <p class="small mute">Coming next: daily warm-ups, pitch matching and singing over your songs.</p>`;
 const wire=()=>{const b=el.querySelector("[data-rf]");if(b)b.onclick=()=>{halt();A.solo(x=>rangeFinder(x,()=>A.back("sing")))}};wire();
 const halt=()=>{on=false;un&&un();un=null;tr&&tr.stop();tr=null;const m=el.querySelector("[data-ms]");if(m)m.textContent="Tap Start and sing.";if(el.querySelector(".tuner"))showNote(el,null)};
 async function start(){A.stopAll();if(!(await A.micReady({noSetup:true})))return;on=true;tr=trace(el.querySelector("[data-tr]"));el.querySelector("[data-ms]").textContent="Listening…";
  rd=reader(r=>{showNote(el,r);tr&&tr.add(r?r.m:null)});un=L.on_("vpitch",rd);A.setStop(halt);A.setCTA("Stop",()=>{A.stopAll();idle()},{cls:"stop"})}
 const idle=()=>A.setCTA("Start",start);if(A.micCapable())idle()}

/* Range finder. Three screens, nothing listens until he taps (same rule as the sound check: he goes at his own pace).
   Each step listens for 10 seconds and keeps the lowest (or highest) note he HELD for half a second (heldAt). */
function rangeFinder(el,done){const L=A.L;let lo=null,hi=null;
 const STEPS={lo:{k:"Step 1 of 2",t:"Your lowest note",p:"Sing “ah” at a comfortable middle note, then slide down slowly. Stop at the lowest note that still sounds clear, and <b>hold it</b> for a moment. No growling or forcing."},
  hi:{k:"Step 2 of 2",t:"Your highest note",p:"Now start in the middle again and slide <b>up</b> slowly. Stop at the highest note you can sing without straining, squeaking or flipping into a whisper, and hold it."}};
 function step(which){const s=STEPS[which];el.innerHTML=`<p class="kick">${s.k}</p><h1>${s.t}</h1><p class="line">${s.p}</p><div class="tuner">${noteHTML}</div>
  <div class="timer" data-tm style="font-size:44px;margin-top:6px">&nbsp;</div><p class="small mute" data-got style="text-align:center;min-height:1.4em">&nbsp;</p>`;
  A.setCTA("I'm ready",()=>listen(which),{sec:"Cancel",secFn:()=>{A.stopAll();done()}})}
 async function listen(which){A.stopAll();if(!(await A.micReady({noSetup:true}))){step(which);return}const pts=[],T=10,t0=performance.now();let un=null,iv=0,best=null;
  const got=el.querySelector("[data-got]"),tm=el.querySelector("[data-tm]");
  const rd=reader(r=>{showNote(el,r);if(!r)return;pts.push({t:performance.now()/1000,m:r.m});if(pts.length>60)pts.shift();const b=heldAt(pts,0.5);if(b!=null&&(best==null||(which==="lo"?b<best:b>best))){best=b;got.textContent=`Held: ${nameOf(b)}`}});
  const fin=()=>{clearInterval(iv);un&&un();un=null;A.setStop(null);showNote(el,null);result(which,best)};
  un=L.on_("vpitch",rd);A.setStop(()=>{clearInterval(iv);un&&un();un=null});tm.textContent=T;
  iv=setInterval(()=>{const left=Math.max(0,T-Math.floor((performance.now()-t0)/1000));tm.textContent=left;if(left<=0)fin()},200);
  A.setCTA("Done",fin,{cls:"stop"})}
 function result(which,m){if(m==null){el.querySelector("[data-tm]").innerHTML="&nbsp;";el.querySelector("[data-got]").textContent="I didn't catch a held note. Sing a bit louder or closer to the phone, and hold the note for a second.";
   A.setCTA("Try again",()=>listen(which),{sec:"Cancel",secFn:()=>{A.stopAll();done()}});return}
  const r=Math.round(m);if(which==="lo")lo=r;else hi=r;A.speak(nameOf(r).replace("♯"," sharp").replace(/\d/,""));
  el.querySelector("[data-tm]").textContent=nameOf(r);el.querySelector("[data-got]").textContent=which==="lo"?"Your lowest comfortable note.":"Your highest comfortable note.";
  A.setCTA(which==="lo"?"Next: highest note":"See my range",()=>which==="lo"?step("hi"):final(),{alt:[["Again",()=>listen(which)]]})}
 function final(){if(hi<=lo){el.innerHTML=`<h1>Let's try that again</h1><p class="line">The high note came out lower than the low one, so something got mixed up. It's easiest in a quiet room with the phone about an arm's length away.</p>`;A.setCTA("Start over",()=>step("lo"),{sec:"Cancel",secFn:done});return}
  const S=S_(),prev=S.voice&&S.voice.lo!=null?S.voice:null;S.voice=Object.assign({},S.voice,{lo,hi,d:A.today(),hist:[...((S.voice&&S.voice.hist)||[]),{d:A.today(),lo,hi}].slice(-30)});A.save();
  const t=voiceType(lo,hi),grew=prev?(hi-lo)-(prev.hi-prev.lo):0;
  el.innerHTML=`<div class="verdict pass"><div class="big">Your range</div><div class="num" style="font-size:56px">${nameOf(lo)} – ${nameOf(hi)}</div></div>
  <p class="line" style="text-align:center">${hi-lo} semitones, about ${((hi-lo)/12).toFixed(1)} octaves.${prev?` ${grew>0?`That's ${grew} more than last time.`:grew<0?"A little less than last time, which is normal on a tired day.":"The same as last time."}`:""}</p>
  <div class="tip"><b>What it means</b><p>Your comfortable range is closest to a typical <b>${t.n}</b> (${nameOf(t.lo)} – ${nameOf(t.hi)}). Songs and exercises will be pitched to fit inside it. Most beginners gain several notes within a few months of regular practice.</p></div>`;
  A.speak("Saved.");A.setCTA("Done",done,{cls:"go"})}
 step("lo")}

root.GLV=Object.assign({},pure,{init:a=>{A=a},singView,rangeFinder});
})(typeof window!=="undefined"?window:globalThis);
