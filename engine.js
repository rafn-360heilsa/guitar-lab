/* Guitar lab engine: synthesized guitar, play-along scheduler, recording analysis. */
(function(root){
const OPEN=[82.407,110,146.832,195.998,246.942,329.628];
function chordFreqs(CH,name,capo){const f=CH[name];if(!f)return[];return f.map((s,i)=>s[0]<0?null:OPEN[i]*Math.pow(2,(s[0]+(capo||0))/12))}
function pitchClasses(CH,name,capo){const f=CH[name];const set=new Set();if(!f)return set;f.forEach((s,i)=>{if(s[0]<0)return;const midi=Math.round(12*Math.log2(OPEN[i]/440)+69)+s[0]+(capo||0);set.add(((midi%12)+12)%12)});return set}

/* ---------- FFT (in place, radix 2) ---------- */
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const ur=re[i+k],ui=im[i+k],vr=re[i+k+len/2]*cr-im[i+k+len/2]*ci,vi=re[i+k+len/2]*ci+im[i+k+len/2]*cr;re[i+k]=ur+vr;im[i+k]=ui+vi;re[i+k+len/2]=ur-vr;im[i+k+len/2]=ui-vi;const nr=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=nr}}}}
const hannCache={};function hann(n){return hannCache[n]||(hannCache[n]=Float32Array.from({length:n},(_,i)=>0.5-0.5*Math.cos(2*Math.PI*i/(n-1))))}
function spectrum(x,start,n){const re=new Float32Array(n),im=new Float32Array(n),w=hann(n);for(let i=0;i<n;i++){const v=x[start+i];re[i]=(v===undefined?0:v)*w[i]}fft(re,im);const m=new Float32Array(n/2);for(let i=0;i<n/2;i++)m[i]=Math.hypot(re[i],im[i]);return m}

/* ---------- Analysis core (pure, testable) ---------- */
function onsets(x,sr){const N=1024,H=256,frames=Math.floor((x.length-N)/H);if(frames<4)return[];const flux=new Float32Array(frames);let prev=null;
for(let f=0;f<frames;f++){const m=spectrum(x,f*H,N);const lo=Math.floor(60*N/sr),hi=Math.floor(6000*N/sr);let s=0;if(prev)for(let k=lo;k<hi;k++){const d=Math.log1p(m[k]*10)-Math.log1p(prev[k]*10);if(d>0)s+=d}flux[f]=s;prev=m}
const sorted=Array.from(flux).sort((a,b)=>a-b),p95=sorted[Math.floor(sorted.length*0.95)]||1;for(let i=0;i<frames;i++)flux[i]/=p95||1;
const out=[],W=12,minGap=Math.round(0.07*sr/H);let last=-1e9;
for(let i=1;i<frames-1;i++){const v=flux[i];if(v<0.12)continue;let ok=true;for(let j=Math.max(0,i-3);j<=Math.min(frames-1,i+3);j++)if(flux[j]>v){ok=false;break}if(!ok)continue;
const win=[];for(let j=Math.max(0,i-W);j<=Math.min(frames-1,i+W);j++)win.push(flux[j]);win.sort((a,b)=>a-b);const med=win[win.length>>1];if(v<med+0.1)continue;
if(i-last<minGap)continue;last=i;out.push({t:(i*H+N/2)/sr,s:v})}return out}

function fitGrid(ts,bpm,per){let best={R:-1};const lo=bpm*0.75,hi=bpm*1.3;for(let b=lo;b<=hi;b+=0.25){const P=60/b/per;let c=0,s=0;for(const t of ts){const a=2*Math.PI*t/P;c+=Math.cos(a);s+=Math.sin(a)}const R=Math.hypot(c,s)/ts.length;if(R>best.R)best={R,bpm:b,P,phi:Math.atan2(s,c)}}
const off=best.phi/(2*Math.PI)*best.P;best.devs=ts.map(t=>{let d=(t-off)%best.P;if(d>best.P/2)d-=best.P;if(d<-best.P/2)d+=best.P;return d});best.off=off;return best}

function chroma(x,sr,start,len){const n=8192;const m=spectrum(x,start,n);const c=new Float32Array(12);const L=Math.min(len,n);
for(let k=1;k<n/2;k++){const f=k*sr/n;if(f<75||f>1100)continue;const pc=((Math.round(12*Math.log2(f/440)+69)%12)+12)%12;c[pc]+=m[k]*m[k]}let t=0;for(let i=0;i<12;i++)t+=c[i];if(t>0)for(let i=0;i<12;i++)c[i]/=t;return c}

function analyzeSamples(x,sr,o){
 const per=o.cells===6?3:2,cells=o.cells||8;const raw=onsets(x,sr);const res={duration:x.length/sr,strums:raw.length,ok:true};
 if(raw.length<8){res.ok=false;res.msg="I could only hear "+raw.length+" strums. Record at least 15 seconds, phone close to the guitar.";return res}
 const ts=raw.map(r=>r.t);const g=fitGrid(ts,o.bpm,per);res.tempo=+g.bpm.toFixed(1);res.target=o.bpm;res.lock=+g.R.toFixed(2);
 const absd=g.devs.map(Math.abs);res.meanDevMs=Math.round(absd.reduce((a,b)=>a+b,0)/absd.length*1000);
 const sd=g.devs.slice().sort((a,b)=>Math.abs(a)-Math.abs(b));res.p90Ms=Math.round(Math.abs(sd[Math.floor(sd.length*0.9)])*1000);
 res.onGrid=Math.round(100*absd.filter(d=>d<0.035).length/absd.length);
 res.devs=ts.map((t,i)=>[+t.toFixed(3),Math.round(g.devs[i]*1000)]);
 const half=ts[Math.floor(ts.length/2)];const a=ts.filter(t=>t<half),b=ts.filter(t=>t>=half);
 if(a.length>6&&b.length>6){res.tempoStart=+fitGrid(a,g.bpm,per).bpm.toFixed(1);res.tempoEnd=+fitGrid(b,g.bpm,per).bpm.toFixed(1)}
 /* pattern positions */
 const P=g.P,t0=g.off;const idx=ts.map(t=>Math.round((t-t0)/P));const hist=new Array(cells).fill(0);idx.forEach(k=>hist[((k%cells)+cells)%cells]++);
 const span=(idx[idx.length-1]-idx[0])/cells;const bars=Math.max(1,span);const exp=[...o.pattern].map(c=>c!=="-");
 const firstPos=((idx[0]%cells)+cells)%cells;let bestRot=0,bestScore=-1e9;for(let r=0;r<cells;r++){let sc=r===firstPos?0.25:0;for(let c=0;c<cells;c++){const h=hist[(c+r)%cells]/bars;sc+=exp[c]?h:-h}if(sc>bestScore){bestScore=sc;bestRot=r}}
 res.cellRate=exp.map((e,c)=>({cell:c,expected:e,rate:+Math.min(1,hist[(c+bestRot)%cells]/bars).toFixed(2)}));res.bars=+bars.toFixed(1);
 res.missed=res.cellRate.filter(c=>c.expected&&c.rate<0.6).map(c=>c.cell);res.extra=res.cellRate.filter(c=>!c.expected&&c.rate>0.4).map(c=>c.cell);
 /* chords */
 if(o.chords&&o.chords.length&&!o.muted&&o.templates){const names=Object.keys(o.templates);const segs=[];
  for(let i=0;i<ts.length;i++){const s=Math.floor((ts[i]+0.03)*sr),e=i+1<ts.length?Math.floor(ts[i+1]*sr):s+8192;if(e-s<1500)continue;const c=chroma(x,sr,s,e-s);
   let best=null,bs=-1,on=0;names.forEach(nm=>{const T=o.templates[nm];let dot=0,tn=0,cn=0;for(let p=0;p<12;p++){dot+=c[p]*(T.has(p)?1:0);cn+=c[p]*c[p]}tn=T.size;const cos=dot/Math.sqrt(cn*tn||1);if(cos>bs){bs=cos;best=nm}});
   const ab=Math.floor((idx[i]-bestRot)/cells);segs.push({t:ts[i],ab,cell:idx[i]-bestRot-ab*cells,det:best,c})}
  const seq=o.chords;const loop=seq.length;let bestMatch=-1,bestShift=0,detail=null;const ab0=segs.length?segs[0].ab:0;
  for(let sh=0;sh<loop;sh++){let m=0,n=0;const per_={};segs.forEach(s=>{const bar=s.ab-ab0;const within=s.cell/cells;const chs=seq[((bar+sh)%loop+loop)%loop];const exp=chs[Math.min(chs.length-1,Math.floor(within*chs.length))];n++;if(s.det===exp)m++;
    const T=o.templates[exp];if(T){let e=0;for(let p=0;p<12;p++)if(T.has(p))e+=s.c[p];(per_[exp]=per_[exp]||[]).push(e)}});
   const rate=n?m/n:0;if(rate>bestMatch){bestMatch=rate;bestShift=sh;detail=per_}}
  res.chordMatch=Math.round(bestMatch*100);res.clarity={};for(const k in detail){const v=detail[k];res.clarity[k]=Math.round(100*v.reduce((a,b)=>a+b,0)/v.length)}}
 return res}

/* ---------- Browser audio ---------- */
let ctx=null,master=null;const cache=new Map();
function ac(){if(!ctx){const C=root.AudioContext||root.webkitAudioContext;ctx=new C();master=ctx.createGain();master.gain.value=0.9;master.connect(ctx.destination)}if(ctx.state!=="running"&&ctx.state!=="closed"){try{ctx.resume()}catch(e){}}return ctx}
function pluckBuf(freq){const key=Math.round(freq*4);if(cache.has(key))return cache.get(key);const sr=ctx.sampleRate,len=Math.floor(sr*2.2),p=Math.max(2,Math.round(sr/freq)),buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);
 let prev=0;for(let i=0;i<p;i++){const r=Math.random()*2-1;d[i]=(r+prev)*0.5;prev=r}const g=Math.pow(0.001,1/(freq*1.9));for(let i=p;i<len;i++)d[i]=g*0.5*(d[i-p]+d[i-p-1>=0?i-p-1:0]);
 const fade=Math.floor(len*0.15);for(let i=0;i<fade;i++)d[len-1-i]*=i/fade;cache.set(key,buf);return buf}
function note(t,freq,vel){const s=ctx.createBufferSource();s.buffer=pluckBuf(freq);const g=ctx.createGain();g.gain.value=vel;s.connect(g).connect(master);s.start(t);return s}
let voices=[];
function strum(t,CH,chord,dir,capo,vel){const fs=chordFreqs(CH,chord,capo);let list=fs.map((f,i)=>[f,i]).filter(a=>a[0]);if(dir==="U")list=list.reverse().slice(0,4);
 voices.forEach(v=>{try{v.stop(t+0.01)}catch(e){}});voices=[];list.forEach(([f],j)=>voices.push(note(t+j*(dir==="U"?0.008:0.012),f,(vel||0.22)*(dir==="U"?0.7:1))))}
function mutedStrum(t,dir){const len=Math.floor(ctx.sampleRate*0.05),b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);const s=ctx.createBufferSource();s.buffer=b;const f=ctx.createBiquadFilter();f.type="bandpass";f.frequency.value=dir==="U"?2500:1600;const g=ctx.createGain();g.gain.value=dir==="U"?0.35:0.5;s.connect(f).connect(g).connect(master);s.start(t)}
function click(t,level,live){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=live?1900:level===2?1600:level===1?1100:800;const v=level===2?0.35:level===1?0.22:0.05;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t+0.055);o.connect(g).connect(master);o.start(t);o.stop(t+0.07)}
/* A small band under the song: kick on 1 and 3, snare on 2 and 4, soft hats, and a bass note on the chord's root. */
const ROOT={C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11};
let noiseBuf=null;function noise(){if(!noiseBuf){const n=Math.floor(ctx.sampleRate*0.3);noiseBuf=ctx.createBuffer(1,n,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}return noiseBuf}
function drum(t,kind,v){if(kind==="k"){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(45,t+0.12);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.25);o.connect(g).connect(master);o.start(t);o.stop(t+0.3);return}
 const s=ctx.createBufferSource();s.buffer=noise();const f=ctx.createBiquadFilter(),g=ctx.createGain();f.type=kind==="s"?"bandpass":"highpass";f.frequency.value=kind==="s"?1800:7000;const len=kind==="s"?0.16:0.04;
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+len);s.connect(f).connect(g).connect(master);s.start(t);s.stop(t+len+0.02)}
function bass(t,freq,dur,v){const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type="triangle";o.frequency.value=freq;f.type="lowpass";f.frequency.value=600;
 g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.01);g.gain.setValueAtTime(v*0.8,t+dur*0.7);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(f).connect(g).connect(master);o.start(t);o.stop(t+dur+0.02)}
function rootFreq(chord,capo){const m=/^([A-G][#b]?)/.exec(chord||"");if(!m)return 0;const pc=(ROOT[m[1]]+(capo||0))%12;let f=65.406*Math.pow(2,pc/12);if(f<82)f*=2;return f}
function band(t,c,cells,chord,capo,lev,dt){const v=typeof lev==="number"?lev:1,six=cells===6,beat=six?(c%3===0):(c%2===0),bn=six?c/3:c/2;
 if(six){if(c===0)drum(t,"k",0.5*v);if(c===3)drum(t,"s",0.18*v)}else{if(c===0||c===4)drum(t,"k",0.5*v);if(c===2||c===6)drum(t,"s",0.2*v)}
 drum(t,"h",(beat?0.05:0.03)*v);const f=rootFreq(chord,capo);if(f&&(c===0||(!six&&c===4)||(six&&c===3)))bass(t,f,(six?3:4)*(dt||0.25)*0.9,0.32*v)}
function tone(freq){ac();note(ctx.currentTime+0.02,freq,0.5)}

/* Player: pattern + bars + clicks, with a visual callback per cell */
function Player(CH){this.CH=CH;this.on=false}
Player.prototype.start=function(o){ac();this.stop();Object.assign(this,{o,on:true,cell:0,bar:o.countIn?-1:0,q:[],slots:[]});const c=o.pattern.length,per=c===6?3:2;this.dt=60/o.bpm/per;this.per=per;this.cells=c;this.next=ctx.currentTime+0.1;this.t0=this.next;
 const tick=()=>{while(this.next<ctx.currentTime+0.15){this.sched(this.next);this.next+=this.dt;this.cell++;if(this.cell>=c){this.cell=0;this.bar++}}};this.iv=setInterval(tick,25);tick();
 const frame=()=>{if(!this.on)return;while(this.q.length&&this.q[0].t<=ctx.currentTime){const e=this.q.shift();o.onCell&&o.onCell(e)}requestAnimationFrame(frame)};requestAnimationFrame(frame)};
Player.prototype.sched=function(t){const o=this.o,c=this.cell,b=this.bar,pat=b>=0&&o.barPat?o.barPat(b):o.pattern,sym=pat[c];const beat=c%this.per===0;
 if((o.click!==false&&(!o.clickBar||b<0||o.clickBar(b)))||b<0)click(t,c===0?2:beat?1:0,o.liveClick);let chord=null;
 if(b>=0&&o.bars&&o.bars.length){const bb=o.bars[b%o.bars.length];chord=bb[Math.min(bb.length-1,Math.floor(c*bb.length/this.cells))]}else if(b>=0)chord=o.chord||null;
 if(b>=0&&o.band&&chord)band(t,c,this.cells,chord,o.capo||0,o.band,this.dt);
 if(b>=0&&sym!=="-"&&o.guitar!==false&&(!o.guitarBar||o.guitarBar(b))){if(o.muted||!chord)mutedStrum(t,sym);else strum(t,this.CH,chord,sym,o.capo||0)}
 const ev={t,cell:c,bar:b,chord,sym,dt:this.dt};this.q.push(ev);this.slots.push(ev);if(this.slots.length>1200)this.slots.shift()};
Player.prototype.stop=function(){this.on=false;clearInterval(this.iv);this.q=[];voices.forEach(v=>{try{v.stop()}catch(e){}});voices=[]};

/* Decode and analyze a recorded file */
async function decodeFile(file){const C=root.AudioContext||root.webkitAudioContext;const c=ctx||new C();const ab=await file.arrayBuffer();
 const buf=await new Promise((res,rej)=>{const p=c.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)});const sr0=buf.sampleRate,ch=buf.numberOfChannels,n=buf.length;
 const f=Math.max(1,Math.round(sr0/22050)),m=Math.floor(n/f),x=new Float32Array(m);const chans=[];for(let i=0;i<ch;i++)chans.push(buf.getChannelData(i));
 for(let i=0;i<m;i++){let s=0;for(let j=0;j<f;j++)for(let k=0;k<ch;k++)s+=chans[k][i*f+j];x[i]=s/(f*ch)}let pk=0;for(let i=0;i<m;i++)pk=Math.max(pk,Math.abs(x[i]));if(pk>0)for(let i=0;i<m;i++)x[i]/=pk;
 return {x:x.subarray(0,Math.min(m,Math.floor(sr0/f*90))),sr:sr0/f}}
async function grabFrames(file,n){if(!/^video/.test(file.type))return[];const url=URL.createObjectURL(file);const v=document.createElement("video");v.muted=true;v.playsInline=true;v.preload="auto";v.src=url;
 try{await new Promise((r,j)=>{v.onloadeddata=r;v.onerror=j;setTimeout(j,8000)});const out=[];const cv=document.createElement("canvas");const w=480,h=Math.round(480*(v.videoHeight||270)/(v.videoWidth||480));cv.width=w;cv.height=h;
  for(let i=1;i<=n;i++){v.currentTime=v.duration*i/(n+1);await new Promise(r=>{v.onseeked=r;setTimeout(r,3000)});cv.getContext("2d").drawImage(v,0,0,w,h);out.push(await new Promise(r=>cv.toBlob(r,"image/jpeg",0.75)))}return out.filter(Boolean)}catch(e){return[]}finally{URL.revokeObjectURL(url)}}

root.GLE={now:()=>ctx?ctx.currentTime:0,chordFreqs,pitchClasses,onsets,fitGrid,analyzeSamples,ac,Player,strum:(CH,chord,capo)=>{ac();strum(ctx.currentTime+0.03,CH,chord,"D",capo,0.28)},tone,decodeFile,grabFrames,OPEN};
})(typeof window!=="undefined"?window:globalThis);
