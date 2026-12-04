/* Live listening: mic capture, real-time strum onsets, chord recognition, tuner. Works on a normal https page (not inside sandboxed frames). */
(function(root){
const E=root.GLE;const L={on:false,lat:0.03,listeners:{onset:[],chord:[],pitch:[],level:[]}};
const CLICK_LO=1750,CLICK_HI=2050;
let noise=[];let ctx,src,node,stream,sr,buf,bufLen,writeAbs=0,procAbs=0,prev=null,fluxHist=[],lastOn=-1,chordT=0,pitchT=0,cands=null,capo=0,hold=[];
const N=1024,H=256;
function emit(k,v){L.listeners[k].forEach(f=>{try{f(v)}catch(e){}})}
L.on_=(k,f)=>{L.listeners[k].push(f);return()=>{L.listeners[k]=L.listeners[k].filter(g=>g!==f)}};
L.supported=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&root.isSecureContext);
L.setChords=(names,c)=>{capo=c||0;cands=names&&names.length?names.map(n=>({n,T:E.pitchClasses(root.GL.CH,n,capo)})):null};
L.start=async()=>{if(L.on)return true;ctx=E.ac();sr=ctx.sampleRate;bufLen=sr*4;buf=new Float32Array(bufLen);
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
 src=ctx.createMediaStreamSource(stream);
 const code=`class T extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.i=0;this.f=0}process(inp){const c=inp[0]&&inp[0][0];if(c){if(this.i===0)this.f=currentFrame;this.b.set(c,this.i);this.i+=c.length;if(this.i>=1024){this.port.postMessage({f:this.f,d:this.b.slice(0)});this.i=0}}return true}}registerProcessor("gl-tap",T)`;
 try{await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:"application/javascript"})));node=new AudioWorkletNode(ctx,"gl-tap");node.port.onmessage=e=>push(e.data.d,e.data.f)}
 catch(e){node=ctx.createScriptProcessor(1024,1,1);node.onaudioprocess=ev=>push(ev.inputBuffer.getChannelData(0).slice(0),Math.round(ev.playbackTime*sr)-1024)}
 const mute=ctx.createGain();mute.gain.value=0;src.connect(node);node.connect(mute).connect(ctx.destination);
 writeAbs=0;procAbs=0;prev=null;fluxHist=[];L.on=true;L.t0=null;return true};
L.stop=()=>{if(!L.on)return;L.on=false;try{src.disconnect();node.disconnect()}catch(e){}stream&&stream.getTracks().forEach(t=>t.stop())};
let frameOffset=null;
function push(d,f){if(frameOffset===null){frameOffset=f-0;writeAbs=f;procAbs=f}
 if(f!==writeAbs){writeAbs=f;if(procAbs<f-bufLen/2)procAbs=f}
 for(let i=0;i<d.length;i++)buf[(writeAbs+i)%bufLen]=d[i];writeAbs+=d.length;
 let lvl=0;for(let i=0;i<d.length;i++)lvl=Math.max(lvl,Math.abs(d[i]));emit("level",lvl);
 while(writeAbs-procAbs>=N){step(procAbs);procAbs+=H}
 const now=writeAbs/sr;if(now-chordT>0.1&&cands){chordT=now;chordFrame()}if(now-pitchT>0.09&&L.listeners.pitch.length){pitchT=now;pitchFrame()}}
function slice(start,n){const x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=buf[((start+i)%bufLen+bufLen)%bufLen];return x}
function step(a){const x=slice(a,N);const re=new Float32Array(N),im=new Float32Array(N);for(let i=0;i<N;i++)re[i]=x[i]*(0.5-0.5*Math.cos(2*Math.PI*i/(N-1)));fftIn(re,im);
 const lo=Math.floor(60*N/sr),hi=Math.floor(7000*N/sr),c1=Math.floor(CLICK_LO*N/sr),c2=Math.ceil(CLICK_HI*N/sr);const m=new Float32Array(hi);for(let k=lo;k<hi;k++)m[k]=Math.log1p(10*Math.hypot(re[k],im[k]));
 let s=0;if(prev)for(let k=lo;k<hi;k++){if(k>=c1&&k<=c2)continue;const dd=m[k]-prev[k];if(dd>0)s+=dd}prev=m;
 fluxHist.push({t:(a+N/2)/sr,s});if(fluxHist.length>60)fluxHist.shift();noise.push(s);if(noise.length>600)noise.shift();const n=fluxHist.length;if(n<12)return;
 const i=n-4,v=fluxHist[i].s;for(let j=i-3;j<=i+3;j++)if(j!==i&&fluxHist[j].s>v)return;
 const w=fluxHist.slice(Math.max(0,n-50),n).map(o=>o.s).sort((p,q)=>p-q);const med=w[w.length>>1],p90=w[Math.floor(w.length*0.9)];
 const ns=noise.slice().sort((p,q)=>p-q),nf=ns[Math.floor(ns.length*0.2)]||0;const thr=Math.max(med+0.35*(p90-med),nf*2.2+(L.floor||1.5));if(v<thr)return;const t=fluxHist[i].t;if(t-lastOn<0.07)return;lastOn=t;L.count=(L.count||0)+1;emit("onset",{t,s:v,thr})}
function fftIn(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const h=i+k+len/2,vr=re[h]*cr-im[h]*ci,vi=re[h]*ci+im[h]*cr;re[h]=re[i+k]-vr;im[h]=im[i+k]-vi;re[i+k]+=vr;im[i+k]+=vi;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
function chordFrame(){const n=8192;const x=slice(writeAbs-n,n);let e=0;for(let i=0;i<n;i++)e+=x[i]*x[i];if(e/n<1e-6){emit("chord",{n:null});return}
 const re=new Float32Array(n),im=new Float32Array(n);for(let i=0;i<n;i++)re[i]=x[i]*(0.5-0.5*Math.cos(2*Math.PI*i/(n-1)));fftIn(re,im);const c=new Float32Array(12);
 for(let k=1;k<n/2;k++){const f=k*sr/n;if(f<75||f>1100)continue;const pc=((Math.round(12*Math.log2(f/440)+69)%12)+12)%12;c[pc]+=re[k]*re[k]+im[k]*im[k]}let t=0;for(const v of c)t+=v;if(t>0)for(let i=0;i<12;i++)c[i]/=t;
 let best=null,bs=-1,cl=0;cands.forEach(({n:nm,T})=>{let dot=0,cn=0,en=0;for(let p=0;p<12;p++){if(T.has(p)){dot+=c[p];en+=c[p]}cn+=c[p]*c[p]}const cos=dot/Math.sqrt(cn*T.size||1);if(cos>bs){bs=cos;best=nm;cl=en}});
 emit("chord",{n:best,score:bs,clarity:cl})}
function pitchFrame(){const n=4096;const x=slice(writeAbs-n,n);let e=0;for(let i=0;i<n;i++)e+=x[i]*x[i];if(e/n<2e-5){emit("pitch",null);return}
 const minLag=Math.floor(sr/450),maxLag=Math.floor(sr/65),W=n-maxLag;const d=new Float32Array(maxLag+1);
 for(let tau=minLag-1;tau<=maxLag;tau++){let s=0;for(let i=0;i<W;i+=2){const v=x[i]-x[i+tau];s+=v*v}d[tau]=s}
 let run=0,cm=new Float32Array(maxLag+1);for(let tau=1;tau<=maxLag;tau++){run+=d[tau]||0;cm[tau]=tau>=minLag&&run>0?d[tau]*tau/run:1}
 let tau=-1;for(let k=minLag;k<maxLag;k++)if(cm[k]<0.15&&cm[k]<cm[k+1]){tau=k;break}if(tau<0){emit("pitch",null);return}
 const a=cm[tau-1],b=cm[tau],c=cm[tau+1],sh=(a-c)/(2*(a-2*b+c)||1);emit("pitch",{f:sr/(tau+(isFinite(sh)?sh:0))})}
/* Latency calibration: play noise ticks through the speaker and time their return through the mic */
L.calibrate=async()=>{await L.start();const c=E.ac(),times=[],got=[];const off=L.on_("onset",o=>got.push(o.t));
 for(let i=0;i<8;i++){const t=c.currentTime+0.6+i*0.45;times.push(t);const len=Math.floor(c.sampleRate*0.02),b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);for(let k=0;k<len;k++)d[k]=(Math.random()*2-1)*(1-k/len);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(t)}
 await new Promise(r=>setTimeout(r,(0.6+8*0.45+0.4)*1000));off();const lags=[];times.forEach(t=>{const m=got.filter(g=>g>t-0.02&&g<t+0.4).sort((a,b)=>a-b)[0];if(m!=null)lags.push(m-t)});
 if(lags.length>=5){lags.sort((a,b)=>a-b);L.lat=lags[lags.length>>1];return{ok:true,lat:L.lat}}L.lat=(c.outputLatency||0.02)+(c.baseLatency||0.01)+0.012;return{ok:false,lat:L.lat}};
L.ensure=async()=>{if(L.on)return true;await L.start();return true};
root.GLL=L;
})(window);
