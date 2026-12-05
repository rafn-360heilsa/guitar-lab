/* Keep the screen on while the app is open, so the phone does not fall asleep mid-practice.
   Uses the Screen Wake Lock API. iPhone home-screen apps before iOS 18.4 had a WebKit bug
   (webkit.org/b/254545) where the lock was accepted but did nothing, so there (and wherever the
   API is missing or refused) a tiny muted looping video keeps the screen on instead.
   The lock is let go after IDLE_MS with no touch, unless the mic is listening. */
(function(root){
const IDLE_MS=20*60*1000;
const src=(document.currentScript&&document.currentScript.src)||"awake.js";
const VIDEO=new URL("awake.mp4",src).href;
const A={held:false,how:"none"};
let lock=null,video=null,last=Date.now(),busy=false;

function oldIOSHomeScreen(){
 const m=/OS (\d+)_(\d+)/.exec(navigator.userAgent);
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 const standalone=navigator.standalone===true||(root.matchMedia&&matchMedia("(display-mode: standalone)").matches);
 if(!ios||!standalone||!m)return false;
 const v=+m[1]+(+m[2])/100;return v<18.04;
}
function useVideo(){return !("wakeLock" in navigator)||oldIOSHomeScreen()}
function micOn(){return !!(root.GLL&&root.GLL.on)}
function wanted(){return document.visibilityState==="visible"&&(Date.now()-last<IDLE_MS||micOn())}

async function hold(){
 if(busy||!wanted())return;busy=true;
 try{
  if(!useVideo()&&A.how!=="video"){
   if(!lock||lock.released){
    lock=await navigator.wakeLock.request("screen");
    lock.addEventListener("release",()=>{A.held=false;lock=null});
   }
   A.held=true;A.how="wakelock";
  }else await playVideo();
 }catch(e){
  A.held=false;
  // Not allowed yet (e.g. before the first tap): the next touch tries again. Anything else: use the video.
  if(e&&e.name==="NotAllowedError"&&A.how!=="video")return;
  try{await playVideo()}catch(e2){A.held=false}
 }finally{busy=false}
}
async function playVideo(){
 if(!video){
  video=document.createElement("video");
  video.setAttribute("playsinline","");video.setAttribute("muted","");video.muted=true;video.loop=true;
  video.setAttribute("aria-hidden","true");video.setAttribute("title","");
  video.style.cssText="position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1";
  video.src=VIDEO;document.body.appendChild(video);
 }
 if(video.paused)await video.play();
 A.held=true;A.how="video";
}
function letGo(){
 if(lock){try{lock.release()}catch(e){}lock=null}
 if(video&&!video.paused)video.pause();
 A.held=false;
}
function touched(){last=Date.now();if(!A.held)hold()}

["pointerdown","touchend","keydown","click"].forEach(t=>document.addEventListener(t,touched,{capture:true,passive:true}));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){last=Date.now();hold()}else if(video&&!video.paused)video.pause()});
root.addEventListener("pageshow",()=>hold());
setInterval(()=>{if(!wanted()){if(A.held)letGo()}else if(!A.held)hold()},30000);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>hold());else hold();

A.hold=hold;A.release=letGo;
root.GLAwake=A;
})(window);
