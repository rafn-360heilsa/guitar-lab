// Tuner accuracy test on real recorded acoustic-guitar notes, detuned by resampling, in clean / phone-like / quiet conditions.
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");const fs=require("fs");
const pitchOf=window.GLL.pitchPick,sr=48000,CONF=+(process.env.CONF||0.93);
function rnd(){let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*Math.random())}
const NOM={E2:82.407,A2:110,D3:146.832,G3:195.998,B3:246.942,E4:329.628};
function load(n){const b=fs.readFileSync("/tmp/gs/"+n+".f32");const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));let i0=0;while(Math.abs(x[i0])<pk*0.05)i0++;return Float32Array.from(x.subarray(Math.max(0,i0-480),i0+sr*4),v=>v/pk)}
function resample(x,r){const n=Math.floor(x.length/r),y=new Float32Array(n);for(let i=0;i<n;i++){const p=i*r,k=Math.floor(p),f=p-k;y[i]=x[k]*(1-f)+(x[k+1]||0)*f}return y}
function hpf(x,fc){const y=new Float32Array(x.length),rc=1/(2*Math.PI*fc),a=rc/(rc+1/sr);let py=0,px=0,py2=0,px2=0;for(let i=0;i<x.length;i++){const v=a*(py+x[i]-px);px=x[i];py=v;const w=a*(py2+v-px2);px2=v;py2=w;y[i]=w}return y}
function frames(x,cb){const dec=2,n=4096,f=sr/dec;for(let end=n*dec;end<=x.length;end+=Math.round(sr*0.033)){const fr=new Float32Array(n);let e=0;for(let i=0;i<n;i++){fr[i]=(x[end-n*dec+i*dec]+x[end-n*dec+i*dec+1])/2;e+=fr[i]*fr[i]}const rms=Math.sqrt(e/n);cb(end/sr,rms<0.0012?null:pitchOf(fr,f))}}
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:NaN};
const conds={clean:x=>x.map(v=>v*0.3+rnd()*0.001),phone:x=>hpf(x,160).map(v=>v*0.3+rnd()*0.003),quiet:x=>hpf(x,160).map(v=>v*0.03+rnd()*0.002)};
const ref={};let worst=0,oct=0,tot=0,miss=0;
for(const cn of Object.keys(conds)){console.log("== "+cn);for(const n of Object.keys(NOM)){const base=load(n);let line=n.padEnd(3);
 for(const det of [0,-35,-8,5,20]){const x=conds[cn](resample(base,Math.pow(2,det/1200)));const cs=[];let first=null,nf=0,nb=0,pre=0;
  frames(x,(t,p)=>{nf++;if(!p||p.conf<CONF)return;const c=1200*Math.log2(p.f/NOM[n]);if(Math.abs(c)>150){nb++;if(process.env.V)console.log(n,det,t.toFixed(2),c.toFixed(0),p.conf.toFixed(2));return}if(first===null)first=t;cs.push(c)});
  const m=med(cs);if(cn==="clean"&&det===0)ref[n]=m;const err=m-(ref[n]+det),sp=cs.length?Math.max(...cs.map(c=>Math.abs(c-m))):NaN,p90=cs.length?[...cs.map(c=>Math.abs(c-m))].sort((a,b)=>a-b)[Math.floor(cs.length*0.9)]:NaN;
  tot+=nf;oct+=nb;miss+=nf-nb-cs.length;worst=Math.max(worst,Math.abs(err));
  line+=` | ${String(det).padStart(3)}c: ${m.toFixed(1).padStart(6)} err ${err.toFixed(1).padStart(5)} p90 ${p90.toFixed(1).padStart(4)} got ${String(Math.round(100*cs.length/nf)).padStart(3)}% oct ${nb} t0 ${first===null?"-":first.toFixed(2)}`}
 console.log(line)}}
console.log("worst median error",worst.toFixed(2),"cents | wrong-octave frames",oct,"of",tot,"| unread frames",miss);
