/* Gítarævintýrið: spoken prompts for a child who can't read yet.
   The iPhone has no Icelandic voice, so a parent records each short prompt once on the "Fyrir foreldra" page
   (kept on this phone only, in IndexedDB). The app plays the recording at the right moment; if nothing is recorded
   it plays a small sound instead, so every screen still gives an audio cue. Loaded before app.js. */
(function(root){
const KEYS=[
 ["hae","Hæ! Spilum á gítar!"],
 ["plokka","Plokkaðu strenginn sem lýsir."],
 ["hlusta","Hlustaðu."],
 ["nuthu","Nú þú!"],
 ["flott","Flott!"],
 ["aftur","Úps! Reyndu aftur."],
 ["ytta","Ýttu á myndina."],
 ["takt","Plokkaðu þegar steinninn lýsir."],
 ["stilla","Stillum gítarinn. Plokkaðu strenginn."],
 ["upp","Snúðu skrúfunni. Plokki á að fara upp."],
 ["nidur","Snúðu skrúfunni. Plokki á að fara niður."],
 ["hinn","Hinn veginn!"],
 ["stopp","Stopp! Snúðu hinn veginn."],
 ["stilltur","Jei! Strengurinn er stilltur!"],
 ["buid","Vel gert! Þú kláraðir!"]];
const DB="gkvoice",ST="clips";let dbp=null;
const db=()=>dbp||(dbp=new Promise((res,rej)=>{try{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
const tx=(mode,f)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction(ST,mode),s=t.objectStore(ST);const r=f(s);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}));
const blobs={},bufs={};let ready=null;
function load(){return ready||(ready=tx("readonly",s=>s.getAllKeys()).then(ks=>Promise.all((ks||[]).map(k=>tx("readonly",s=>s.get(k)).then(b=>{if(b)blobs[k]=b})))).catch(()=>{}))}
load();
const has=k=>!!blobs[k];
let ctxf=null,deaf=null,last={},playing=null;
/* app.js hands over its AudioContext and its "ignore the app's own sound" helper */
function hook(getCtx,deafFn){ctxf=getCtx;deaf=deafFn}
async function decode(k){if(bufs[k])return bufs[k];const b=blobs[k];if(!b||!ctxf)return null;const ab=await b.arrayBuffer();bufs[k]=await new Promise((res,rej)=>ctxf().decodeAudioData(ab,res,rej));return bufs[k]}
/* play prompt k; fb() is the stand-in sound when nothing is recorded. gap: don't repeat the same prompt within this many seconds */
/* feedback prompts are not instructions: tapping Plokki replays the last instruction, never a "flott" */
const FEED=new Set(["flott","aftur","hinn","stilltur","buid","hae"]);let curK=null;
const setCur=k=>{curK=k};
async function replay(fb){if(!curK){fb&&fb();return false}return say(curK,fb)}
async function say(k,fb,gap){if(!FEED.has(k))curK=k;const now=Date.now()/1000;if(gap!=null&&last[k]&&now-last[k]<gap)return false;last[k]=now;
 if(!has(k)){fb&&fb();return false}
 try{const buf=await decode(k);if(!buf){fb&&fb();return false}const c=ctxf();if(playing)try{playing.stop()}catch(e){}
  const s=c.createBufferSource(),g=c.createGain();g.gain.value=1;s.buffer=buf;s.connect(g).connect(c.destination);s.start();playing=s;deaf&&deaf(buf.duration);return buf.duration}
 catch(e){fb&&fb();return false}}
async function save(k,blob){blobs[k]=blob;delete bufs[k];await tx("readwrite",s=>s.put(blob,k))}
async function del(k){delete blobs[k];delete bufs[k];await tx("readwrite",s=>s.delete(k))}

/* Recording, from a parent's tap only. iOS shares one microphone: the app's listener notices the pause and picks the mic back up. */
let rec=null;
async function startRec(){const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 const types=["audio/mp4","audio/webm;codecs=opus","audio/webm",""],type=types.find(t=>!t||(window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t)));
 const mr=new MediaRecorder(st,type?{mimeType:type}:undefined),parts=[];mr.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};mr.start();
 rec={mr,st,parts,type:mr.mimeType||type||"audio/mp4"};return true}
function stopRec(){return new Promise(res=>{if(!rec){res(null);return}const r=rec;rec=null;r.mr.onstop=()=>{r.st.getTracks().forEach(t=>t.stop());res(new Blob(r.parts,{type:r.type}))};try{r.mr.stop()}catch(e){r.st.getTracks().forEach(t=>t.stop());res(null)}})}
const canRec=()=>!!(window.MediaRecorder&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);

root.GKV={KEYS,has,say,replay,setCur,hook,save,del,load,startRec,stopRec,canRec};
})(window);
