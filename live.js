/* Live listening: mic capture, real-time strum onsets, chord recognition, tuner. Works on a normal https page (not inside sandboxed frames). */
(function(root){
const E=root.GLE;const L={on:false,lat:0.03,listeners:{onset:[],chord:[],pitch:[],level:[]}};
const CLICK_LO=1750,CLICK_HI=2050;
let noise=[];let ctx,src,node,stream,sr,buf,bufLen,writeAbs=0,procAbs=0,prev=null,fluxHist=[],lastOn=-1,chordT=0,pitchT=0,cands=null,capo=0,hold=[];
const N=1024,H=256;
function emit(k,v){(L.listeners[k]||[]).forEach(f=>{try{f(v)}catch(e){}})}
L.on_=(k,f)=>{(L.listeners[k]=L.listeners[k]||[]).push(f);return()=>{L.listeners[k]=L.listeners[k].filter(g=>g!==f)}};
L.supported=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&root.isSecureContext);
L.setChords=(names,c)=>{capo=c||0;cands=names&&names.length?names.map(n=>({n,T:E.pitchClasses(root.GL.CH,n,capo)})):null};
/* Keeping the mic alive on iPhone.
   iOS mutes or ends the mic and suspends audio when the screen locks or the app goes to the background, and nothing tells the page.
   On a home-screen app every getUserMedia call can bring up the permission prompt again, so the mic is opened ONCE and reused:
   - suspended/"interrupted" audio, a stalled or silent graph: resume the AudioContext and rebuild the nodes on the SAME stream;
   - a muted track: wait, iOS unmutes it when the app is back in front;
   - only a track that iOS has really ended needs getUserMedia again, and that only happens from a tap on the red bar.
   L.health: ok | stalled (repairing) | paused (muted by iOS) | needtap | silent | off. */
let lastSound=0,startedMs=0,lastData=0,wd=0,modCtx=null,busy=null,repairs=0,mutedSince=0,mod=false;L.health="off";
const nowMs=()=>(root.performance&&performance.now())||Date.now();
function setHealth(h){if(h!==L.health){L.health=h;emit("health",h)}}
const track=()=>stream&&stream.getAudioTracks()[0];
const trackEnded=()=>{const t=track();return !t||t.readyState!=="live"};
L.info=()=>({health:L.health,ctx:ctx?ctx.state:"none",sr:sr||0,track:track()?(track().readyState+(track().muted?"/muted":"")):"none",age:L.on?Math.round(nowMs()-lastData):-1,repairs});
L._track=track;
function check(){if(!L.wanted){setHealth("off");return}const vis=!(root.document&&document.hidden);
 if(!stream||trackEnded()){setHealth("needtap");return}
 if(ctx&&ctx.state!=="running"){try{ctx.resume().catch(()=>{})}catch(e){}}
 const t=track(),n=nowMs();if(t.muted){if(!mutedSince)mutedSince=n;setHealth(n-mutedSince>8000&&vis?"needtap":"paused");return}mutedSince=0;
 const stalled=(ctx&&ctx.state!=="running")||n-lastData>2000,silent=!stalled&&n-startedMs>3000&&n-lastSound>3000;
 if(!stalled&&!silent){if(n-lastSound<500)repairs=0;setHealth("ok");return}
 if(!vis)return;
 /* rebuild the audio nodes on the same stream: no permission prompt. Two tries, then ask for a tap. */
 if(repairs<2&&!busy&&n-startedMs>2000){repairs++;setHealth("stalled");rebuild().catch(()=>{});return}
 setHealth(repairs>=2?(silent?"silent":"needtap"):"stalled")}
function unhook(){try{src&&src.disconnect()}catch(e){}try{node&&node.disconnect()}catch(e){}if(node&&node.port)node.port.onmessage=null;if(node)node.onaudioprocess=null;src=node=null}
const code=`class T extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.i=0;this.f=0}process(inp){const c=inp[0]&&inp[0][0];if(c){if(this.i===0)this.f=currentFrame;this.b.set(c,this.i);this.i+=c.length;if(this.i>=1024){this.port.postMessage({f:this.f,d:this.b.slice(0)});this.i=0}}return true}}registerProcessor("gl-tap",T)`;
/* connect the (already open) stream to the analysis code */
async function hook(){ctx=E.ac();if(ctx.state!=="running"){try{await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,800))])}catch(e){}}
 sr=ctx.sampleRate;if(!buf||bufLen!==sr*4){bufLen=sr*4;buf=new Float32Array(bufLen)}
 unhook();src=ctx.createMediaStreamSource(stream);
 /* the worklet module can only be added once per AudioContext (a second registerProcessor with the same name fails) */
 if(modCtx!==ctx&&ctx.audioWorklet){try{await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:"application/javascript"})));modCtx=ctx}catch(e){}}
 if(modCtx===ctx){node=new AudioWorkletNode(ctx,"gl-tap");node.port.onmessage=e=>push(e.data.d,e.data.f)}
 else{node=ctx.createScriptProcessor(1024,1,1);node.onaudioprocess=ev=>push(ev.inputBuffer.getChannelData(0).slice(0),Math.round(ev.playbackTime*sr)-1024)}
 const mute=ctx.createGain();mute.gain.value=0;src.connect(node);node.connect(mute).connect(ctx.destination);
 writeAbs=0;procAbs=0;prev=null;fluxHist=[];det=null;frameOffset=null;L.t0=null;lastData=lastSound=startedMs=nowMs();L.on=true}
function rebuild(){if(busy)return busy;busy=(async()=>{try{if(trackEnded())throw new Error("ended");await hook();return true}finally{busy=null}})();return busy}
async function openMic(){stream&&stream.getTracks().forEach(t=>{t.onended=t.onmute=t.onunmute=null;t.stop()});stream=null;
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
 stream.getAudioTracks().forEach(t=>{t.onended=check;t.onmute=check;t.onunmute=()=>{mutedSince=0;repairs=0;rebuild().catch(()=>{})}})}
L.start=async()=>{if(L.on&&!trackEnded())return true;E.ac();if(trackEnded())await openMic();await hook();L.wanted=true;repairs=0;mutedSince=0;clearInterval(wd);wd=setInterval(check,700);setHealth("ok");return true};
L.stop=()=>{L.wanted=false;clearInterval(wd);wd=0;unhook();L.on=false;stream&&stream.getTracks().forEach(t=>{t.onended=t.onmute=t.onunmute=null;t.stop()});stream=null;setHealth("off")};
/* Called from a tap (red bar, Start buttons): reuse the open mic when it is still alive, open it again only when iOS ended it. */
L.restart=()=>{if(busy)return busy;busy=(async()=>{try{const c=E.ac();if(c.state!=="running"){try{c.resume()}catch(e){}}const wasSilent=L.health==="silent";repairs=0;mutedSince=0;
 if(trackEnded()||wasSilent)await openMic();await hook();L.wanted=true;if(!wd)wd=setInterval(check,700);setHealth("ok");return true}catch(e){setHealth("needtap");throw e}finally{busy=null}})();return busy};
if(root.document&&document.addEventListener){
 const back=()=>{if(document.hidden||!L.wanted)return;repairs=0;try{E.ac()}catch(e){}check()};
 document.addEventListener("visibilitychange",back);root.addEventListener&&root.addEventListener("pageshow",back);
 /* a tap is what iOS needs to let audio run again: resume and rebuild, never a new permission prompt unless iOS ended the mic and the tap was on the red bar */
 document.addEventListener("pointerdown",e=>{if(!L.wanted||L.health==="ok"||(e.target&&e.target.id==="micwarn"))return;try{E.ac()}catch(x){}if(!trackEnded()){repairs=0;rebuild().catch(()=>{})}},true)}
let frameOffset=null;
function push(d,f){const tn=nowMs();lastData=tn;for(let i=0;i<d.length;i+=16)if(d[i]!==0){lastSound=tn;break}if(frameOffset===null){frameOffset=f-0;writeAbs=f;procAbs=f}
 if(f!==writeAbs){writeAbs=f;if(procAbs<f-bufLen/2)procAbs=f}
 for(let i=0;i<d.length;i++)buf[(writeAbs+i)%bufLen]=d[i];writeAbs+=d.length;
  while(writeAbs-procAbs>=N){step(procAbs);procAbs+=H}
 const now=writeAbs/sr;if(now-chordT>0.1&&cands){chordT=now;chordFrame()}if(now-pitchT>0.03&&L.listeners.pitch.length){pitchT=now;pitchFrame()}}
function slice(start,n){const x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=buf[((start+i)%bufLen+bufLen)%bufLen];return x}
/* Strum detector: pure, so it can be tested offline. Feed frames of N samples every H samples.
   A strum is a broadband attack: energy must jump in several frequency bands at once, loud enough to pass the gate.
   The metronome click lives in one narrow band (CLICK_LO..CLICK_HI), which is left out. */
const EDGES=[80,250,600,1400,2400,4000,8000];
function Det(sr){this.sr=sr;this.h=[];this.lev=[];this.amb=0.002;this.k=0;this.last=-1;this.strum=0;this.cal=false;
 this.win=Float32Array.from({length:N},(_,i)=>0.5-0.5*Math.cos(2*Math.PI*i/(N-1)));
 this.bins=[];for(let i=0;i<EDGES.length-1;i++){let lo=Math.max(2,Math.round(EDGES[i]*N/sr)),hi=Math.round(EDGES[i+1]*N/sr);this.bins.push([lo,hi])}
 this.c1=Math.floor((CLICK_LO-250)*N/sr);this.c2=Math.ceil((CLICK_HI+250)*N/sr);
 /* the click's band (and, if clickH is set, its overtones) is left out of the flux. Tested: leaving out the overtones too cost more soft up-strums than it saved */
 this.cm=new Uint8Array(N/2);for(let h=1;h<=(this.clickH||1);h++){const a=Math.floor((h*CLICK_LO-250)*N/sr),b=Math.ceil((h*CLICK_HI+250)*N/sr);for(let k=Math.max(0,a);k<=Math.min(N/2-1,b);k++)this.cm[k]=1}}
Det.prototype.gate=function(){if(this.soft&&!this.cal)return Math.max(0.01,Math.min(this.amb*4,0.05),this.strum*0.1);return this.cal?Math.max(0.006,this.amb*3):Math.max(0.02,Math.min(this.amb*4,0.05),this.strum*0.3)};
Det.prototype.push=function(x,t){const re=new Float32Array(N),im=new Float32Array(N),w=this.win;for(let i=0;i<N;i++)re[i]=x[i]*w[i];fftIn(re,im);
 /* log-spectral flux with a frequency max-filter on the reference (SuperFlux, Böck & Widmer 2013): how much new sound appeared
    in the last ~10 ms, bin by bin, ignoring the click's band. Ringing strings only fade, so they add next to nothing. */
 /* Measured against the loudness of his recent playing (a slowly falling peak), so a phone near or far gives the same numbers. */
 const k0=this.k0||(this.k0=Math.max(2,Math.round(80*N/this.sr))),k1=this.k1||(this.k1=Math.min(N/2-2,Math.round(8000*N/this.sr))),lm=new Float32Array(k1+2),sc0=(this.fluxG||30)*4/N/Math.max(this.refL||0,this.amb*3,1e-4);
 for(let k=k0-1;k<=k1+1;k++)lm[k]=Math.log10(1+sc0*Math.sqrt(re[k]*re[k]+im[k]*im[k]));
 const L2=this.lms&&this.lms.length>=2?this.lms[this.lms.length-2]:null;let sf=0;if(L2)for(let k=k0;k<=k1;k++){if(this.cm[k])continue;const r=Math.max(L2[k-1],L2[k],L2[k+1]),d=lm[k]-r;if(d>0)sf+=d}
 (this.lms=this.lms||[]).push(lm);if(this.lms.length>3)this.lms.shift();
 const B=this.bins.length,e=new Float32Array(B);let tot=0,ck=0;
 for(let b=0;b<B;b++){const [lo,hi]=this.bins[b];let s=0;for(let k=lo;k<hi;k++){const p=re[k]*re[k]+im[k]*im[k];if(k>=this.c1&&k<=this.c2){ck+=p;continue}s+=p}e[b]=s;tot+=s}
 const sc=(N/4)*(N/4),lev=Math.sqrt(tot/sc),g=this.gate();if(!this.ab)this.ab=Float32Array.from(e);const ab=this.ab,K=this.epsK||3;for(let b=0;b<B;b++)ab[b]=Math.min(e[b],ab[b]*1.00003+1e-12);
 let str=0,nb=0,hf=0,top=0,all=0,low=0;const n0=this.h.length;if(n0>=4){const r1=this.h[n0-3].e,r2=this.h[n0-4].e;for(let b=0;b<B;b++){const eps=K*ab[b]+2.5e-7*sc,d=Math.min(18,10*Math.log10((e[b]+eps)/(Math.max(r1[b],r2[b])+eps)));if(d>0){all+=d;if(b>=B-3){hf+=d;if(b>=B-2)top=Math.max(top,d)}else{str+=0.3*d;low+=d}if(d>=3)nb++}}str+=hf}
 this.refL=Math.max(lev,(this.refL||0)*0.99815);
 this.h.push({t,e,lev,str,nb,hf,top,all,sf,low});if(this.h.length>80)this.h.shift();this.lev.push(lev);if(this.lev.length>2200)this.lev.shift();
 if(++this.k%40===0){const q=Float32Array.from(this.lev).sort();this.amb=Math.max(0.0005,q[Math.floor(q.length*0.1)])}
 this.cur=lev;const n=this.h.length;if(n<16)return null;const i=n-5,c=this.h[i],v=c.str;
 /* A soft strum inside a ringing chord (an up-strum right after a down) may not lift whole frequency bands enough to count as a
    strum on its own. It still shows as a clear peak of new sound (flux) over what has been coming in for the last ~0.3 s.
    Such peaks go out as "weak": the caller only counts them where a strum is expected, never on an air swing. */
 const fx=()=>{let pk=true;for(let j=i-3;j<=i+3;j++)if(j!==i&&(j<i?this.h[j].sf>c.sf:this.h[j].sf>=c.sf)){pk=false;break}if(!pk)return null;
  const bg=[];for(let j=Math.max(0,i-60);j<i-8;j++)bg.push(this.h[j].sf);bg.sort((a,b)=>a-b);const fl=c.sf-(bg[bg.length>>1]||0);if(fl<(this.fluxMin||1)||c.t-this.last<0.08||c.t-(this.lastF||-9)<0.08)return null;
  let tt=c.t;for(let j=i-1;j>=i-3;j--){if(this.h[j].sf>=c.sf*0.5)tt=this.h[j].t;else break}this.lastF=c.t;return{t:tt+(this.fluxOff||0),s:0,lev:c.lev,hf:c.hf,weak:true,flux:fl}};
 if(!((c.hf>=(this.thr||7)&&c.top>=(this.topMin||4))||(c.nb>=4&&c.all>=18)))return fx();
 /* low: how much rose under 1.4 kHz (where the strings' own notes are). Passed on for callers; requiring it here was tested and cost
    real strums, and the phone's click is handled by score.js, which learns the click from the count-in bar. */
 let lowMx=0;for(let j=i-1;j<=i+1;j++)lowMx=Math.max(lowMx,this.h[j].low);if(this.lowMin&&lowMx<this.lowMin)return fx();
 for(let j=i-4;j<=i+4;j++)if(j!==i&&this.h[j].str>v)return fx();
 let pk=0;for(let j=i-1;j<n;j++)pk=Math.max(pk,this.h[j].lev);const weak=pk<g;if(weak&&pk<Math.max(0.004,this.amb*1.5))return fx();
 let tt=c.t;for(let j=i-1;j>=i-4;j--){if(this.h[j].str>=v*0.5)tt=this.h[j].t;else break}
 if(tt-this.last<0.08)return null;this.last=tt;return{t:tt,s:v,lev:pk,hf:c.hf,low:lowMx,weak};};
let det=null;
L.gate=()=>det?det.gate():0.012;L.ambient=()=>det?det.amb:0;L.Det=Det;
function step(a){if(!det||det.sr!==sr)det=new Det(sr);det.strum=L.strum||0;det.cal=!!L.cal;det.soft=!!L.soft;const o=det.push(slice(a,N),(a+N/2)/sr);emit("level",{lev:det.cur,gate:det.gate()});if(o){if(o.weak)emit("weak",o);else{L.count=(L.count||0)+1;emit("onset",o)}}}
function fftIn(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const h=i+k+len/2,vr=re[h]*cr-im[h]*ci,vi=re[h]*ci+im[h]*cr;re[h]=re[i+k]-vr;im[h]=im[i+k]-vi;re[i+k]+=vr;im[i+k]+=vi;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
function chordFrame(){const n=8192;const x=slice(writeAbs-n,n);let e=0;for(let i=0;i<n;i++)e+=x[i]*x[i];if(e/n<1e-6){emit("chord",{n:null,t:(writeAbs-n/2)/sr});return}
 const re=new Float32Array(n),im=new Float32Array(n);for(let i=0;i<n;i++)re[i]=x[i]*(0.5-0.5*Math.cos(2*Math.PI*i/(n-1)));fftIn(re,im);const c=new Float32Array(12);
 for(let k=1;k<n/2;k++){const f=k*sr/n;if(f<75||f>1100)continue;const pc=((Math.round(12*Math.log2(f/440)+69)%12)+12)%12;c[pc]+=re[k]*re[k]+im[k]*im[k]}let t=0;for(const v of c)t+=v;if(t>0)for(let i=0;i<12;i++)c[i]/=t;
 let best=null,bs=-1,cl=0;const all=[];cands.forEach(({n:nm,T})=>{let dot=0,cn=0,en=0;for(let p=0;p<12;p++){if(T.has(p)){dot+=c[p];en+=c[p]}cn+=c[p]*c[p]}const cos=dot/Math.sqrt(cn*T.size||1);all.push([nm,cos]);if(cos>bs){bs=cos;best=nm;cl=en}});
 /* t: the middle of the analysed audio, on the same clock as onsets; all: every candidate's score, so a caller can weigh them */
 emit("chord",{n:best,score:bs,clarity:cl,t:(writeAbs-n/2)/sr,all})}
/* Pitch of a short mono frame (YIN-style difference function, then a multi-period refinement so the reading is good to about a cent).
   Picks the shortest period that is as good as the best one, which avoids both octave-down and octave-up slips. */
function pitchOf(x,fs,fmin,fmax){fmin=fmin||62;fmax=fmax||420;const n=x.length;let m0=0;for(let i=0;i<n;i++)m0+=x[i];m0/=n;
 const maxLag=Math.min(Math.ceil(fs/fmin),(n>>1)-2),minLag=Math.max(2,Math.floor(fs/fmax)),W=n-maxLag-2;const d=new Float32Array(maxLag+3);
 for(let tau=1;tau<=maxLag+2;tau++){let s=0;for(let i=0;i<W;i++){const v=x[i]-x[i+tau];s+=v*v}d[tau]=s}
 let run=0;const cm=new Float32Array(maxLag+3);cm[0]=1;for(let tau=1;tau<=maxLag+2;tau++){run+=d[tau];cm[tau]=run>0?d[tau]*tau/run:1}
 let gm=9;for(let k=minLag;k<=maxLag;k++)if(cm[k]<gm)gm=cm[k];if(gm>0.3)return null;
 let tau=-1;for(let k=minLag;k<=maxLag;k++)if(cm[k]<=gm+0.02&&cm[k]<=cm[k-1]&&cm[k]<=cm[k+1]){tau=k;break}if(tau<0)return null;
 const par=(a,b,c)=>{const den=a-2*b+c,sh=den?0.5*(a-c)/den:0;return Math.abs(sh)<1?sh:0};let T=tau+par(cm[tau-1],cm[tau],cm[tau+1]);
 /* refine on the longest multiple of the period that still leaves half the frame to compare */
 const mult=Math.floor((n*0.5)/T);if(mult>=2){const L0=Math.round(mult*T),W2=n-L0-3;if(W2>n*0.3){const dd=[];for(let q=-2;q<=2;q++){const lag=L0+q;let s=0;for(let i=0;i<W2;i++){const v=x[i]-x[i+lag];s+=v*v}dd.push(s)}
   let bi=1;for(let q=1;q<=3;q++)if(dd[q]<dd[bi])bi=q;if(dd[bi]<=dd[bi-1]&&dd[bi]<=dd[bi+1]){const T2=(L0+bi-2+par(dd[bi-1],dd[bi],dd[bi+1]))/mult;if(Math.abs(T2/T-1)<0.01)T=T2}}}
 return{f:fs/T,conf:1-cm[tau]}}
L.pitchOf=pitchOf;
function pitchFrame(){const dec=Math.max(1,Math.round(sr/24000)),fs=sr/dec,n=4096;if(writeAbs<n*dec)return;const raw=slice(writeAbs-n*dec,n*dec);const x=new Float32Array(n);let e=0;
 for(let i=0;i<n;i++){let v=0;for(let j=0;j<dec;j++)v+=raw[i*dec+j];x[i]=v/dec;e+=x[i]*x[i]}
 const rms=Math.sqrt(e/n);if(rms<0.0012){emit("pitch",null);return}const p=pitchPick(x,fs);emit("pitch",p?{f:p.f,conf:p.conf,rms}:null)}
/* The three thin strings are read from the most recent half of the frame, so the needle reacts faster; the thick ones need the full frame. */
function biquad(x,fs,type,fc,Q){const w=2*Math.PI*fc/fs,cs=Math.cos(w),al=Math.sin(w)/(2*Q),a0=1+al;let b0,b1,b2;if(type==="lp"){b0=(1-cs)/2;b1=1-cs;b2=b0}else{b0=(1+cs)/2;b1=-(1+cs);b2=b0}
 const B0=b0/a0,B1=b1/a0,B2=b2/a0,A1=-2*cs/a0,A2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=B0*v+B1*x1+B2*x2-A1*y1-A2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}}
/* Room hiss sits mostly above the notes and handling rumble below them: keep 60 Hz to 1.4 kHz before measuring the period. */
function pitchPick(x0,fs){const x=Float32Array.from(x0);biquad(x,fs,"hp",60,0.707);biquad(x,fs,"lp",1400,0.54);biquad(x,fs,"lp",1400,1.31);
 const h=x.subarray(x.length>>1),q=pitchOf(h,fs,150,420);if(q&&q.conf>=0.93&&q.f>165)return q;return pitchOf(x,fs)}
L.pitchPick=pitchPick;
/* Latency calibration: play noise ticks through the speaker and time their return through the mic */
L.calibrate=async()=>{await L.start();L.cal=true;try{const c=E.ac(),times=[],got=[];const off=L.on_("onset",o=>got.push(o.t));
 for(let i=0;i<8;i++){const t=c.currentTime+0.6+i*0.45;times.push(t);const len=Math.floor(c.sampleRate*0.02),b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);for(let k=0;k<len;k++)d[k]=(Math.random()*2-1)*(1-k/len);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(t)}
 await new Promise(r=>setTimeout(r,(0.6+8*0.45+0.4)*1000));off();const lags=[];times.forEach(t=>{const m=got.filter(g=>g>t-0.02&&g<t+0.4).sort((a,b)=>a-b)[0];if(m!=null)lags.push(m-t)});
 lags.sort((a,b)=>a-b);if(lags.length>=6&&lags[lags.length-2]-lags[1]<0.02){L.lat=lags[lags.length>>1];return{ok:true,lat:L.lat}}L.lat=(c.outputLatency||0.02)+(c.baseLatency||0.01)+0.012;return{ok:false,lat:L.lat}}finally{L.cal=false}};
/* Energy near the first harmonics of f0 in the most recent audio, plus the total: used to check single strings inside a held chord. */
L.probe=(f0s,o)=>{o=o||{};const dec=Math.max(1,Math.round(sr/12000)),n=o.n||4096,fs=sr/dec;if(!L.on||writeAbs<n*dec)return null;const raw=slice(writeAbs-n*dec,n*dec),re=new Float32Array(n),im=new Float32Array(n);
 for(let i=0;i<n;i++){let v=0;for(let j=0;j<dec;j++)v+=raw[i*dec+j];re[i]=v/dec*(0.5-0.5*Math.cos(2*Math.PI*i/(n-1)))}fftIn(re,im);
 const P=k=>re[k]*re[k]+im[k]*im[k],hz=fs/n;let tot=0;const lo=Math.floor(70/hz),hi=Math.min(n/2-2,Math.floor(3500/hz));for(let k=lo;k<hi;k++)tot+=P(k);
 /* eh: energy at each of the first four harmonics of every f0 (so a caller can tell which note gained energy, even while other strings ring) */
 const eh=f0s.map(f0=>{const a=[0,0,0,0];for(let h=1;h<=4;h++){const f=f0*h,k=Math.round(f/hz),w=o.tol?Math.max(1,Math.round(f*o.tol/hz)):Math.max(1,Math.ceil(f*0.015/hz));if(k+w<hi)for(let q=k-w;q<=k+w;q++)a[h-1]+=P(q)}return a});
 return{tot,e:eh.map(a=>a[0]+a[1]+a[2]+a[3]),eh,t:writeAbs/sr}};
/* ---------- single plucked notes (used by the kids' games) ----------
   "Which of the notes I expect was just plucked?" A candidate has to pass three checks, so that talking, bumps and
   background noise are not taken for a note:
   1. its harmonics gained energy at the moment of the attack (works while other strings ring);
   2. about a third of a second later those harmonics are still there (a knock or a consonant is gone by then);
   3. they are thin, steady spectral lines (a string holds its pitch; a voice wobbles and noise is spread out). */
function specOf(raw,srIn,n){const dec=Math.max(1,Math.round(srIn/12000)),fs=srIn/dec,re=new Float32Array(n),im=new Float32Array(n),o=raw.length-n*dec;
 for(let i=0;i<n;i++){let v=0;for(let j=0;j<dec;j++)v+=raw[o+i*dec+j];re[i]=v/dec*(0.5-0.5*Math.cos(2*Math.PI*i/(n-1)))}fftIn(re,im);
 const P=new Float32Array(n>>1);for(let k=0;k<P.length;k++)P[k]=re[k]*re[k]+im[k]*im[k];return{P,hz:fs/n,dec}}
function PluckDet(cands,o){this.c=cands;this.o=Object.assign({minGain:1.5,gainShare:0.06,sustain:0.12,peaky:0.8,explain:0.66},o||{});this.H=[];this.q=[];this.last=-9;this.hit=[-9,-1,0];this.ref=0;this.refT=0;this.rq=[];
 /* A thick string through a phone mic (and on a small guitar) has almost no fundamental: its sound sits in harmonics 2 to 10.
    So low notes are followed over more harmonics (up to about 1700 Hz, at least 4, at most 10). */
 this.nh=cands.map(f=>Math.max(4,Math.min(10,Math.floor(1700/f))));
 /* "own" harmonics: the ones that are not also a harmonic of a higher candidate (string 6's 3rd and 4th harmonics are the open strings 2 and 1).
    Only they can tell a low string from the higher string sounding inside it. */
 this.own=cands.map((f,i)=>{const m=[];for(let h=1;h<=this.nh[i];h++){m.push(!cands.some(g=>{if(g<f*1.4)return false;const r=f*h/g;return r>0.97&&Math.abs(r/Math.round(r)-1)<0.02}))}return m})}
/* t: time of the attack on the audio clock */
PluckDet.prototype.trigger=function(t){if(t-this.last<0.16)return;
 /* a real attack replaces a guess made from the growing sound just before it */
 if(this.fb!=null&&t-this.fb<0.2){const k=this.q.indexOf(this.fb);if(k>=0)this.q.splice(k,1)}this.fb=null;this.last=t;this.q.push(t);this.q.sort((a,b)=>a-b)};
PluckDet.prototype.feat=function(sp){const {P,hz}=sp,hi=Math.min(P.length-3,Math.floor(3500/hz)),lo=Math.floor(70/hz);let tot=0;for(let k=lo;k<hi;k++)tot+=P[k];
 const eh=this.c.map((f0,ci)=>{const nh=this.nh[ci],a=new Array(nh).fill(0);for(let h=1;h<=nh;h++){const f=f0*h,k=Math.round(f/hz),w=Math.max(1,Math.round(f*0.02/hz));if(k+w<hi)for(let q=k-w;q<=k+w;q++)a[h-1]+=P[q]}return a});return{tot,eh,P,lo,hi}};
/* Call about every 40 ms with the audio-clock time of the newest sample. spec(n,tEnd) returns specOf() of the n-point frame ending at tEnd.
   Every measurement is taken at a fixed offset from the attack, so a busy phone that calls this late still gets the same answer. Returns a list of confirmed notes (usually none or one). */
PluckDet.prototype.tick=function(t,spec){const H=this.H,ft=this.feat(spec(2048,t)),es=ft.eh.map(a=>{let v=0;for(const x of a)v+=x;return v});H.push({t,tot:ft.tot,es});if(H.length>12)H.shift();
 /* A soft pluck while other strings ring may not look like an attack to the strum detector. So also start a check when the whole sound,
    or any one candidate's set of harmonics, has clearly grown over the last tenth of a second. */
 const old=H[H.length-4],prev=H[H.length-2],since=Math.max(this.last,this.fbT||-9);if(old&&t-old.t<0.3&&t-since>0.2){
  /* The same note played again only climbs back from where it had faded to, so compare with its lowest point over the last quarter second.
     "Still climbing right now" keeps one attack from being found twice: once the listening window is wholly inside the note it stops growing. */
  const i0=H.length-4,lowE=es.map((_,i)=>{let m=H[i0].es[i];for(let k=i0-1;k>=Math.max(0,i0-3);k--)if(t-H[k].t<0.3)m=Math.min(m,H[k].es[i]);return m});
  if((ft.tot>old.tot*1.8&&ft.tot>prev.tot*1.1)||es.some((v,i)=>v>lowE[i]*1.35+0.04*ft.tot&&v-lowE[i]>=this.o.minGain&&v>prev.es[i]*1.1)){this.fb=t-0.07;this.fbT=t;this.q.push(this.fb);this.q.sort((a,b)=>a-b)}}
 const out=[],take=r=>{if(!r)return;const h=this.hit,dt=r.t0-h[0];/* the same note again right away and much weaker is the first pluck still settling, not a new one */if(r.i===h[1]&&(dt<0.2||(dt<1&&r.g<0.2*h[2])))return;
  /* ringing strings beat against each other and make tiny swells: a "pluck" far weaker (under a quarter as loud) than the plucks just before it is one of those */
  const ref=this.ref*Math.exp(-(r.t0-this.refT)/4);if(r.g<0.05*ref)return;this.ref=Math.max(ref,r.g);this.refT=r.t0;this.hit=[r.t0,r.i,r.g];out.push(r)};
 while(this.q.length&&t>=this.q[0]+0.35){const nx=this.q[1];if(nx!=null&&nx<this.q[0]+0.36&&t<nx+0.12)break;const t0=this.q.shift(),r=this.judge(t0,spec,0,this.q[0]);if(!r&&this.swell)this.rq.push([t0,0.07]);else take(r)}
 while(this.rq.length&&t>=this.rq[0][0]+0.35+this.rq[0][1]){const [t0,sh]=this.rq.shift(),r=this.judge(t0,spec,sh);if(!r&&this.swell&&sh<0.1)this.rq.push([t0,0.15]);else take(r)}return out};
PluckDet.prototype.judge=function(t0,spec,sh,next){const o=this.o,pd={t0};this.lastInfo=null;this.swell=false;sh=sh||0;
 /* In a quick run of notes the next pluck lands inside the "is it still there" window. Then that look is taken just before the next pluck,
    and only asks that the note is still sounding (the next pluck makes the sound grow, which is not a swell). */
 const tot1=tE=>{const sp=spec(1024,tE),P=sp.P,hi=Math.min(P.length-3,Math.floor(3500/sp.hz));let v=0;for(let k=Math.floor(70/sp.hz);k<hi;k++)v+=P[k];return v};
 const crowd=next!=null&&next>=t0+0.22&&next<t0+sh+0.36&&tot1(next+0.11)>=1.4*tot1(next-0.02),t2=crowd?next-0.02:t0+sh+0.34;
 const pre=this.feat(spec(2048,pd.t0-0.04)),p1=this.feat(spec(2048,pd.t0+sh+0.17)),p2=this.feat(spec(2048,t2));
 /* To play a string again the thumb first lands on it and stops it. So also look at the last instant before the attack (a short look,
    scaled up to the long one): where the note had already been stopped, the fresh pluck counts in full even if it is softer than before. */
 const preS=this.feat(spec(512,pd.t0-0.012)),preL=pre.eh.map((a,i)=>{let l=0,sh=0;a.forEach((v,h)=>{l+=v;sh+=16*preS.eh[i][h]});
  /* only when the note had clearly been stopped (under half of what was ringing); small wobbles of ringing strings are left alone */
  return sh<0.5*l?a.map((v,h)=>Math.min(v,16*preS.eh[i][h])):a});
 /* 1. which candidate gained energy at the attack? */
 const OWN=[],GA=[],sum=a=>{let t=0;for(const v of a)t+=v;return t},G=this.c.map((_,i)=>{let g=0,own=0,low=0,nUp=0;const ds=p1.eh[i].map((v,h)=>{const d=Math.max(0,v-preL[i][h]);g+=d;if(this.own[i][h])own+=d;if(h<2)low+=d;return d});OWN.push(own);
  /* how many of its harmonics grew clearly at once: a pluck lifts several together, two ringing strings beating lift one */
  ds.forEach((d,h)=>{if(d>0.3*preL[i][h]&&d>0.03*g)nUp++});
  /* the note must have gained real energy, some of it in harmonics that are its own */
  /* From string 3 upwards a phone hears the note's first two harmonics well, so they must be part of what appeared
     (otherwise a note that only shares one high harmonic with the played note, like E for a played B, could be picked). */
  const ok=g>=o.gainShare*p1.tot&&g>=o.minGain&&(g>=(o.regain||0.2)*sum(preL[i])||nUp>=3)&&(this.c[i]<150||low>=0.1*g);GA.push(ok?g:0);return ok&&own>=0.06*g?g:0});
 let best=-1;G.forEach((g,i)=>{if(g>0&&(best<0||g>G[best]))best=i});
 /* A thick string also lights up the open strings an octave or a twelfth above it. The lower note wins when its own harmonics sounded too.
    When a thick string is plucked again while it still rings, its slow low harmonics hardly grow, so there it wins when its whole set of
    harmonics gained clearly more than the higher note's, its own harmonics grew at least a little, and they are plainly there. */
 if(best>=0){const b0=best,Pb=sum(p1.eh[b0]);this.c.forEach((f,j)=>{if(j===b0||f>=this.c[best])return;const r=this.c[b0]/f;if(![2,3,4].some(m=>Math.abs(r/m-1)<0.02))return;
   let ownP=0;p1.eh[j].forEach((v,h)=>{if(this.own[j][h])ownP+=v});
   if((G[j]>0&&OWN[j]>=0.1*G[b0])||(GA[j]>=1.15*G[b0]&&OWN[j]>=0.015*GA[j]&&ownP>=0.15*Pb)){best=j;G[j]=GA[j]}})}
 if(best<0)return null;
 /* all the energy that appeared with this attack: one plucked note explains most of it, a band or a TV does not */
 let tg=0;for(let k=p1.lo;k<p1.hi;k++){const dl=p1.P[k]-pre.P[k];if(dl>0)tg+=dl}const ex=tg>0?G[best]/tg:0;
 /* 2. still there a moment later, and fading rather than swelling */
 const e1=p1.eh[best].reduce((a,b)=>a+b,0),e2=p2.eh[best].reduce((a,b)=>a+b,0),sus=e2/(e1||1);
 /* 3. thin steady lines */
 const hiS=spec(4096,t2),P=hiS.P,hz=hiS.hz,f0=this.c[best];let line=0,nb=0,nPk=0,top=0,nM=0;
 for(let h=1;h<=this.nh[best];h++){const f=f0*h,k=Math.round(f/hz),w=Math.max(1,Math.round(f*0.02/hz));if(k+w+9>=P.length)continue;nM++;let kp=k;for(let q=k-w;q<=k+w;q++)if(P[q]>P[kp])kp=q;
  let l=0,n=0;for(let q=kp-8;q<=kp+8;q++){n+=P[q];if(Math.abs(q-kp)<=1)l+=P[q]}line+=l;nb+=n;top=Math.max(top,l);if(n>0&&l/n>=o.peaky)nPk++}
 const pk=nb>0?line/nb:0,pure=line>0&&top/line>=0.85&&pk>=0.92,info={i:best,g:G[best],sus,pk,nPk,ex,t0:pd.t0};this.lastInfo=info;
 /* A thick string hardly fades in the first third of a second (sus near 1), so very clean steady lines may hold level; anything that swells is not a pluck. */
 /* Another string still ringing can sit right beside one of this note's harmonics and blur that one line.
    So the lines count as thin either all together (pk) or when most of them are thin one by one. */
 const most=nPk>=Math.max(3,Math.ceil(0.6*nM)),susMax=(pk>=0.92&&nPk>=3)||most?0.98:0.9,rest=ex>=o.explain&&sus>=o.sustain&&(pk>=o.peaky||most)&&(nPk>=2||pure),still=crowd||(sus<=susMax&&p2.tot<=1.15*p1.tot);
 if(rest&&!still)this.swell=true;
 return rest&&still?info:null};
/* ---------- one string at a time inside a held chord (the chord check in both apps) ----------
   want[i]: the note string i should sound with the chord held (Hz), null when the string is not played; open[i]: that open string's note.
   The player holds the chord and plucks the string asked for (ask). Each answer comes from PluckDet, the same tested single-note listener
   the kids' games use, listening only for the two notes that string can make: its chord note and its open note.
   (Listening for every note of the chord at once fails: in open chords most notes come twice, an octave apart, and through a phone the
   low copy's own harmonics are mostly gone, so the A string's C in a C chord is taken for the B string's C an octave up.)
   Answers: "ok" the asked string rang with its chord note, "open" it rang with its open note (the finger isn't pressing it down),
   "dead" something was plucked but no note rang on (a finger leaning on the string, or not pressed hard enough).
   An attack only counts as "dead" when its first moment sat on that string's notes (pitched): knocks, claps and voices are ignored.
   A string so muted that it makes no pitched sound at all can't be told from a knock, so the apps keep a "no sound" way out. */
function StringCheck(want,open,o){this.want=want;this.open=open;this.o=Object.assign({wait:1.1,ring:0.02,pitch:1.8},o||{});this.cur=-1;this.from=0;this.att=[];this.pd=null}
StringCheck.prototype.ask=function(s,t){const w=this.want[s],op=this.open[s];this.cur=s;this.from=t;this.att=[];this.held=[];this.kinds=["ok"];const c=[w];
 if(Math.abs(w/op-1)>0.01){c.push(op);this.kinds.push("open")}this.pd=new PluckDet(c)};
StringCheck.prototype.trigger=function(t){if(!this.pd)return;this.pd.trigger(t);const a=this.att;if(t>=this.from-0.05&&(!a.length||t-a[a.length-1]>0.3))a.push(t)};
StringCheck.prototype.tick=function(t,spec){if(!this.pd)return[];const out=[],pd=this.pd;this.held=this.held||[];
 pd.tick(t,spec).forEach(r=>{if(r.t0<this.from-0.1)return;this.att=this.att.filter(a=>Math.abs(a-r.t0)>0.3);this.held.push(r)});
 /* Does it ring on? PluckDet's own "still there" look is at a third of a second and counts the other strings of the chord ringing at the same
    pitches, so a string that a finger stops after a few hundredths of a second can pass it. So look again at 0.6 s: of what the note added
    at the attack (each harmonic over its level just before), how much is still there over that level. */
 this.held=this.held.filter(r=>{if(t<r.t0+0.62)return true;const pre=pd.feat(spec(2048,r.t0-0.04)).eh[r.i],a=pd.feat(spec(2048,r.t0+0.17)).eh[r.i],b=pd.feat(spec(2048,r.t0+0.6)).eh[r.i];
  let ga=0,gb=0;pre.forEach((v,h)=>{ga+=Math.max(0,a[h]-v);gb+=Math.max(0,b[h]-v)});r.ring=ga>0?gb/ga:0;
  out.push({kind:r.ring>=this.o.ring?this.kinds[r.i]:"dead",t0:r.t0,info:r});return false});
 /* an attack that no note came out of within about a second: the string was plucked but didn't ring */
 this.att=this.att.filter(a=>{if(t-a>this.o.wait){const p=this.pitched(a,spec);if(p>=this.o.pitch)out.push({kind:"dead",t0:a,pitch:p});return false}return true});return out};
/* How much of what appeared at an attack sits on the asked string's harmonics (chord note or open note), in the first 85 ms.
   A string a finger is lying on still sounds its note for a moment; a knock, a clap, a voice or a hiss spreads over everything. */
StringCheck.prototype.pitched=function(a,spec){const pd=this.pd,p0=spec(1024,a-0.012),p1=spec(1024,a+0.075),P0=p0.P,P1=p1.P,hz=p1.hz,lo=Math.floor(70/hz),hi=Math.min(P1.length-2,Math.floor(2000/hz));
 let tot=0;for(let k=lo;k<hi;k++)tot+=Math.max(0,P1[k]-P0[k]);if(tot<=0)return 0;const on=new Uint8Array(P1.length);
 pd.c.forEach(f0=>{for(let h=1;f0*h<2000;h++){const k=Math.round(f0*h/hz);for(let q=k-1;q<=k+1;q++)if(q>=lo&&q<hi)on[q]=1}});
 let g=0,nb=0;for(let k=lo;k<hi;k++)if(on[k]){g+=Math.max(0,P1[k]-P0[k]);nb++}
 /* scaled by the share of bins that were looked at, so 1 = what spread-out noise would give */return g/tot/Math.max(0.05,nb/(hi-lo))};
L.specOf=specOf;L.PluckDet=PluckDet;L.StringCheck=StringCheck;L.spec=(n,tEnd)=>{const dec=Math.max(1,Math.round(sr/12000)),end=tEnd==null?writeAbs:Math.min(writeAbs,Math.round(tEnd*sr));return specOf(slice(end-n*dec,n*dec),sr,n)};L.clock=()=>writeAbs/sr;
L._emit=emit;
L.ensure=async()=>{if(L.on&&L.health==="ok"&&!trackEnded())return true;if(L.on||stream)await L.restart();else await L.start();return true};
root.GLL=L;
})(window);
