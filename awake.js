/* Keep the screen on while the app is open, so the phone does not fall asleep mid-practice.
   Two ways, used together on iPhone and iPad:
   - the Screen Wake Lock API (works in iPhone home-screen apps from iOS 18.4; before that
     WebKit bug 254545 made it a silent no-op there),
   - a tiny muted looping video, which keeps the screen on in any iOS version.
   iOS can drop either one without telling us (app switch, mic or audio changes), so every tap
   and a timer check that they are really still running and take them again if not.
   The lock is let go after IDLE_MS with no touch, unless the mic is listening.
   GLAwake.status() gives a short plain-language line for the settings screen. */
(function(root){
const IDLE_MS=20*60*1000;
const src=(document.currentScript&&document.currentScript.src)||"awake.js";
const VIDEO=new URL("awake.mp4",src).href;
const UA=navigator.userAgent;
const IOS=/iPhone|iPad|iPod/.test(UA)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const verM=/OS (\d+)_(\d+)/.exec(UA);
const IOS_VER=verM?+verM[1]+(+verM[2])/100:null;
const STANDALONE=navigator.standalone===true||!!(root.matchMedia&&matchMedia("(display-mode: standalone)").matches);
const HAS_API="wakeLock" in navigator;
// Where the API can't be trusted on its own, the video runs too.
const API_WORKS=HAS_API&&!(IOS&&STANDALONE&&IOS_VER!=null&&IOS_VER<18.04);
const USE_VIDEO=IOS||!API_WORKS;

const A={err:null};
let lock=null,video=null,last=Date.now(),busy=false,lastRetry=0;

const lockOn=()=>!!(lock&&!lock.released);
const videoOn=()=>!!(video&&!video.paused&&!video.ended);
function on(){return (API_WORKS&&lockOn())||(USE_VIDEO&&videoOn())}
function micOn(){return !!(root.GLL&&root.GLL.on)}
function wanted(){return document.visibilityState==="visible"&&(Date.now()-last<IDLE_MS||micOn())}

async function hold(){
 if(busy||!wanted())return;busy=true;
 try{
  if(HAS_API&&!lockOn()){
   try{lock=await navigator.wakeLock.request("screen");A.err=null}
   catch(e){lock=null;A.err=(e&&e.name)||"error"}
  }
  /* On iPhone a playing video fights the mic for the audio session: iOS pauses it whenever the mic or the app's
     sounds start, and restarting it can interrupt the mic and make sounds stutter. So when a real wake lock is held,
     the video stays off; it is only the fallback when there is no working lock. */
  if(API_WORKS&&lockOn()&&videoOn()){try{video.pause()}catch(e){}}
  else if(!(API_WORKS&&lockOn())&&(USE_VIDEO||!lockOn())){
   try{await playVideo()}catch(e){A.err=A.err||((e&&e.name)||"video")}
  }
 }finally{busy=false}
}
async function playVideo(){
 if(!video){
  video=document.createElement("video");
  video.setAttribute("playsinline","");video.setAttribute("webkit-playsinline","");
  video.setAttribute("muted","");video.muted=true;video.loop=true;video.preload="auto";
  video.setAttribute("aria-hidden","true");video.disableRemotePlayback=true;
  video.style.cssText="position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1";
  video.src=VIDEO;document.body.appendChild(video);
  // iOS pauses inline video when the audio setup changes (mic on/off); start it again.
  video.addEventListener("pause",()=>{if(API_WORKS&&lockOn())return;const n=Date.now();if(wanted()&&!(API_WORKS&&lockOn())&&n-lastRetry>5000){lastRetry=n;setTimeout(hold,300)}});
 }
 if(video.paused)await video.play();
}
function letGo(){
 if(lock){try{lock.release()}catch(e){}lock=null}
 if(video&&!video.paused)video.pause();
}
function touched(){last=Date.now();if(!on()||(HAS_API&&!lockOn())||(USE_VIDEO&&!videoOn()&&!(API_WORKS&&lockOn())))hold()}

["pointerdown","touchstart","touchend","keydown","click"].forEach(t=>document.addEventListener(t,touched,{capture:true,passive:true}));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){last=Date.now();hold()}else if(video&&!video.paused)video.pause()});
root.addEventListener("pageshow",()=>{last=Date.now();hold()});
setInterval(()=>{if(!wanted()){if(on())letGo()}else hold()},10000);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>hold());else hold();

A.hold=hold;A.release=letGo;
Object.defineProperty(A,"held",{get:on});
Object.defineProperty(A,"how",{get:()=>[lockOn()&&"wake lock",videoOn()&&"video"].filter(Boolean).join(" + ")||"none"});
A.status=()=>{
 const where=(IOS?(IOS_VER!=null&&IOS_VER<18.04?`iOS ${verM[1]}.${verM[2]}`:"iPhone"):"this browser")+(STANDALONE?", home-screen app":", browser tab");
 if(on())return `Kept on (${A.how}). ${where}.`;
 if(!wanted())return `Off after 20 minutes without a tap. Tap anywhere to keep it on again. ${where}.`;
 return `Not kept on yet${A.err?` (${A.err})`:""}. Tap anywhere to try again. ${where}.`;
};
root.GLAwake=A;
})(window);
