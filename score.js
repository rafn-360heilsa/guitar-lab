/* Scoring strums against the beat: shared by the app (app.js) and the offline tests (test/song.js), so what is tested is what runs.
   listener(): maps what the mic hears onto the nearest expected slot. grade(): the verdict for a stretch of slots. onTime(): % of
   expected strums that were heard and sat within the tolerance of his own pulse. */
(function(root){
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[s.length>>1]:0};
const cellLab=(pat,c)=>pat.length===6?String(c+1):["1","the “&” after 1","2","the “&” after 2","3","the “&” after 3","4","the “&” after 4"][c];
/* how far from his own pulse a strum may land and still be on time: one rule, used by the score AND the live lane colours */
const tolOf=(dt,max)=>Math.min(max||0.05,dt*0.35);
function grade(slots,hits,extras,dt,consMin,pats,tolMax){const exp=slots.filter(s=>s.sym!=="-"),air=slots.filter(s=>s.sym==="-");const got=exp.filter(s=>hits.has(s.t)),devs=got.map(s=>hits.get(s.t));
 const med=median(devs),tol=tolOf(dt,tolMax),ex=new Set(extras);const hit=exp.length?Math.round(100*devs.length/exp.length):0,cons=devs.length?Math.round(100*devs.filter(d=>Math.abs(d-med)<=tol).length/devs.length):0;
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
/* Maps what the mic hears onto the nearest expected slot. Quiet attacks (below the strum gate) only count
   when they land on an expected strum in time with the strums already heard, so soft up-strums aren't lost.
   slots(): the scheduled slots; lat(): the delay to take off; slotOk(slot): which slots are listened to. */
/* clickSlot(slot): the slots where the metronome clicks. A phone's speaker sits centimetres from its mic, and a loud click can look like
   a strum (tested: nobody playing, loud click: the old app scored ~45% "on time"). The count-in bar is clicks with no playing, so what the
   mic hears there IS the click: later attacks at click times that are no louder than that (under 1.8x) are taken as the click, not a strum. */
function listener(slots,lat,slotOk,onHit,onExtra,clickSlot){const hits=new Map(),extras=[],clickLev=[];
 const nearAll=t=>{let b=null,bd=9;for(const s of slots()){const d=t-s.t;if(Math.abs(d)<Math.abs(bd)){bd=d;b=s}}return b?[b,bd]:null};
 const isClick=o=>{if(!clickSlot)return false;const m=nearAll(o.t-lat());if(!m)return false;const [b,bd]=m;if(!clickSlot(b)||Math.abs(bd)>0.06)return false;
  if(b.bar<0){clickLev.push(o.lev||0);return true}if(!clickLev.length)return false;const cl=clickLev.slice().sort((x,y)=>x-y)[clickLev.length>>1];return(o.lev||0)<1.8*cl};
 const near=o=>{const t=o.t-lat();let b=null,bd=9;for(const s of slots()){if(!slotOk(s))continue;const d=t-s.t;if(Math.abs(d)<Math.abs(bd)){bd=d;b=s}}return!b||Math.abs(bd)>b.dt*0.5?null:[b,bd]};
 /* first come takes the slot, except that a real strum (a clear attack) replaces a soft guess made just before it */
 const src=new Map(),take=(b,bd,k)=>{k=k||"strong";if(!hits.has(b.t)||(k==="strong"&&src.get(b.t)!=="strong")){const fresh=!hits.has(b.t);hits.set(b.t,bd);src.set(b.t,k);if(fresh)onHit&&onHit(b,bd)}};
 const onset=o=>{if(isClick(o))return;const m=near(o);if(!m)return;const [b,bd]=m;if(b.sym==="-"){if(!extras.includes(b.t)){extras.push(b.t);onExtra&&onExtra(b)}}else take(b,bd,"strong")};
 /* A flux event (soft new sound inside a ringing chord, see live.js) only ever fills an expected UP-strum, and only once real strums
    have been heard: the metronome click sits on the beats (down-strum slots), so a click, a word or a bump can never be counted as playing.
    Tested: click alone, talking and taps alone give no strums (test/real.js, test/song.js). */
 let pend=[];const weak=o=>{if(!o.flux&&isClick(o))return;const m=near(o);if(!m)return;const [b,bd]=m;if(b.sym==="-"||hits.has(b.t))return;if(o.flux&&(b.sym!=="U"||hits.size<3))return;
  if(hits.size>=3){if(Math.abs(bd-median([...hits.values()]))<=(o.flux?Math.min(0.12,b.dt*0.45):0.06))take(b,bd,o.flux?"flux":"weak");return}
  /* quiet attacks alone never start the count on a click beat: a click is perfectly regular, which is exactly what this path looks for */
  if(clickSlot&&clickSlot(b))return;pend.push([b,bd]);if(pend.length>8)pend.shift();const md=median(pend.map(x=>x[1])),okp=pend.filter(x=>Math.abs(x[1]-md)<=0.04);if(okp.length>=5){okp.forEach(x=>take(x[0],x[1],"weak"));pend=[]}};
 return{hits,extras,onset,weak,src,clickLev}}
/* on time = heard, and within the tolerance of his own pulse */
function onTime(r){if(!r.heard||!r.slots)return 0;const exp=r.slots.filter(y=>y.sym!=="-");if(!exp.length)return 0;let n=0;exp.forEach(y=>{if(r.hits.has(y.t)&&Math.abs(r.hits.get(y.t)-r.med)<=r.tol)n++});return Math.round(100*n/exp.length)}
/* offline: run a whole take. on/weak: detector events {t}. Returns the grade, onTime and a per-slot state (on/off/miss). */
function run(slots,on,weak,lat,o){const L=listener(()=>slots,()=>lat,s=>s.bar>=0,null,null,o.clickSlot);[...on.map(e=>[e,0]),...weak.map(e=>[e,1])].sort((a,b)=>a[0].t-b[0].t).forEach(([e,w])=>w?L.weak(e):L.onset(e));
 slots=slots.filter(s=>s.bar>=0);const r=grade(slots,L.hits,L.extras,slots[0].dt,o.consMin||75,o.pats,o.tolMax);r.src=L.src;r.onTime=onTime(r);r.state=new Map();slots.forEach(s=>{if(s.sym==="-")return;r.state.set(s.t,!r.hits.has(s.t)?"miss":Math.abs(r.hits.get(s.t)-r.med)<=r.tol?"on":"off")});return r}
/* offline: the same judgement made from what was really played (played: {ideal, t, air}) */
function truth(slots,played,tol){const k=s=>s.bar+":"+s.cell,by=new Map();played.forEach(p=>{if(!p.air)by.set(k(p),p.t-p.ideal)});const exp=slots.filter(s=>s.sym!=="-"),devs=exp.filter(s=>by.has(k(s))).map(s=>by.get(k(s))),med=median(devs),state=new Map();let n=0;
 exp.forEach(s=>{const d=by.get(k(s));const st=d==null?"miss":Math.abs(d-med)<=tol?"on":"off";if(st==="on")n++;state.set(s.t,st)});return{state,onTime:Math.round(100*n/exp.length),med}}
root.GLSC={median,cellLab,tolOf,grade,listener,onTime,run,truth};
})(typeof window!=="undefined"?window:globalThis);
