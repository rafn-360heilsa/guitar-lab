// Singing-voice pitch test: synthetic sung vowels (glottal pulses through vowel formants, with vibrato, jitter and breath noise),
// from a low bass E2 to a high soprano C6, in clean / phone-like (no low end) / quiet conditions.
// Run: node test/voice.js   Passes when no condition has wrong-octave readings above 1% or a median error above 10 cents.
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");
const pick=window.GLL.voicePick,sr=48000;let seed=7;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function rnd(){let u=0;while(!u)u=rand();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rand())}
function reson(x,fc,bw){const r=Math.exp(-Math.PI*bw/sr),c=2*r*Math.cos(2*Math.PI*fc/sr),d=-r*r,g=1-r;const y=new Float32Array(x.length);let y1=0,y2=0;for(let i=0;i<x.length;i++){const v=g*x[i]+c*y1+d*y2;y2=y1;y1=v;y[i]=v}return y}
function hpf(x,fc){const y=new Float32Array(x.length),rc=1/(2*Math.PI*fc),a=rc/(rc+1/sr);let py=0,px=0,py2=0,px2=0;for(let i=0;i<x.length;i++){const v=a*(py+x[i]-px);px=x[i];py=v;const w=a*(py2+v-px2);px2=v;py2=w;y[i]=w}return y}
const VOW={ah:[[730,90],[1090,110],[2440,170]],ee:[[270,60],[2290,100],[3010,150]],oo:[[300,70],[870,90],[2240,150]]};
/* f0 track: steady note with 5.5 Hz vibrato of +-vib cents, small jitter; returns samples and the true f0 per sample */
function sing(f0,vow,secs,vib){const n=Math.round(sr*secs),src=new Float32Array(n),fz=new Float32Array(n);let ph=0;
 for(let i=0;i<n;i++){const t=i/sr,f=f0*Math.pow(2,(vib*Math.sin(2*Math.PI*5.5*t)+rnd()*2)/1200);fz[i]=f;ph+=f/sr;
  /* band-limited glottal source: harmonics falling 12 dB per octave */
  let v=0;for(let h=1;h*f<sr/2.2&&h<60;h++)v+=Math.sin(2*Math.PI*h*ph)/(h*h);src[i]=v+rnd()*0.01}
 let y=new Float32Array(n);for(const [fc,bw] of VOW[vow]){const r=reson(src,fc,bw);for(let i=0;i<n;i++)y[i]+=r[i]}
 /* soft start and end */const ramp=Math.round(sr*0.08);for(let i=0;i<ramp;i++){y[i]*=i/ramp;y[n-1-i]*=i/ramp}
 let pk=0;for(const v of y)pk=Math.max(pk,Math.abs(v));for(let i=0;i<n;i++)y[i]/=pk;return{y,fz}}
const conds={clean:x=>x.map(v=>v*0.3+rnd()*0.001),phone:x=>hpf(x,180).map(v=>v*0.3+rnd()*0.003),quiet:x=>hpf(x,180).map(v=>v*0.03+rnd()*0.002)};
const NOTES={E2:82.41,A2:110,D3:146.83,A3:220,E4:329.63,A4:440,E5:659.26,C6:1046.5};
let bad=false;
for(const cn of Object.keys(conds)){let line="== "+cn+"\n";let worst=0,oct=0,tot=0,got=0;
 for(const [nm,f0] of Object.entries(NOTES))for(const vow of Object.keys(VOW)){const {y,fz}=sing(f0,vow,1.6,30),x=conds[cn](y);const errs=[];let o=0,nf=0;
  for(let end=4096;end<=x.length-2400;end+=1440){/* skip the soft start */if(end<sr*0.25)continue;const fr=new Float32Array(2048);let e=0;for(let i=0;i<2048;i++){fr[i]=(x[end-4096+2*i]+x[end-4096+2*i+1])/2;e+=fr[i]*fr[i]}
   if(Math.sqrt(e/2048)<0.0015)continue;nf++;const p=pick(fr,sr/2);if(!p||p.conf<0.85)continue;
   /* the true pitch: average f0 over the analysed window */let s=0;for(let i=end-4096;i<end;i++)s+=fz[i];const tf=s/4096,c=1200*Math.log2(p.f/tf);if(Math.abs(c)>300){o++;continue}errs.push(Math.abs(c))}
  errs.sort((a,b)=>a-b);const md=errs.length?errs[errs.length>>1]:NaN;worst=Math.max(worst,isNaN(md)?999:md);oct+=o;tot+=nf;got+=errs.length;
  line+=`${nm.padEnd(3)} ${vow} med ${md.toFixed(1).padStart(5)}c read ${String(Math.round(100*errs.length/Math.max(1,nf))).padStart(3)}% wrong-octave ${o}\n`}
 const ok=worst<=10&&oct<=tot*0.01;if(!ok)bad=true;
 console.log(line+`${cn}: worst median ${worst.toFixed(1)} cents, wrong-octave ${oct}/${tot}, read ${Math.round(100*got/tot)}% ${ok?"PASS":"FAIL"}`)}

/* ---------- range finder: a slide down to a held low note, a slide up to a held high note ----------
   The held notes must be found; notes the slide only passes through must not count. Runs sing.js's own heldAt. */
require("../sing.js");const V=window.GLV;
function slide(from,to,slideS,holdS){const n=Math.round(sr*(slideS+holdS)),fz=new Float32Array(n);for(let i=0;i<n;i++){const t=i/sr,k=Math.min(1,t/slideS);fz[i]=from*Math.pow(to/from,k)}
 const src=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const f=fz[i]*Math.pow(2,25*Math.sin(2*Math.PI*5.5*i/sr)/1200);ph+=f/sr;let v=0;for(let h=1;h*f<sr/2.2&&h<60;h++)v+=Math.sin(2*Math.PI*h*ph)/(h*h);src[i]=v}
 let y=new Float32Array(n);for(const [fc,bw] of VOW.ah){const r=reson(src,fc,bw);for(let i=0;i<n;i++)y[i]+=r[i]}let pk=0;for(const v of y)pk=Math.max(pk,Math.abs(v));return conds.phone(y.map(v=>v/pk))}
function rangeRun(x,low){const pts=[],h=[];let best=null;for(let end=4096;end<=x.length;end+=1440){const fr=new Float32Array(2048);for(let i=0;i<2048;i++)fr[i]=(x[end-4096+2*i]+x[end-4096+2*i+1])/2;const p=window.GLL.voicePick(fr,sr/2);if(!p||p.conf<0.85)continue;
  h.push(V.midiOf(p.f));if(h.length>3)h.shift();const s=[...h].sort((a,b)=>a-b);pts.push({t:end/sr,m:s[s.length>>1]});if(pts.length>60)pts.shift();const b=V.heldAt(pts,0.5);if(b!=null&&(best==null||(low?b<best:b>best)))best=b}return best}
const cases=[[220,98,2.5,1.2,true,"G2"],[196,73.4,2.5,1.0,true,"D2"],[220,523.3,2.5,1.2,false,"C5"],[330,880,2,1,false,"A5"],
[220,110,1.5,1.2,true,"A2"]];
let rbad=0;cases.forEach(([a,b,sl,hd,low,want])=>{const m=rangeRun(slide(a,b,sl,hd),low),got=m==null?"none":V.nameOf(m),ok=got===want;if(!ok)rbad++;console.log(`range ${low?"low ":"high"} slide ${a}->${b} Hz: found ${got}, want ${want} ${ok?"PASS":"FAIL"}`)});
/* a slide with no hold: nothing should count */
{const m=rangeRun(slide(330,110,3,0.05),true);const ok=m==null||V.midiOf(110)<m-1.5;if(!ok)rbad++;console.log(`slide without a hold: ${m==null?"none":V.nameOf(m)} ${ok?"PASS":"FAIL"}`)}
/* voice types */
[[45,64,"baritone"],[40,62,"bass"],[48,72,"tenor"],[60,84,"soprano"],[53,76,"alto"]].forEach(([lo,hi,w])=>{const t=V.voiceType(lo,hi).n;if(t!==w)rbad++;console.log(`voice type ${V.nameOf(lo)}-${V.nameOf(hi)}: ${t} ${t===w?"PASS":"FAIL want "+w}`)});
[[69,"A4"],[60,"C4"],[61,"C♯4"],[40,"E2"]].forEach(([m,w])=>{if(V.nameOf(m)!==w){rbad++;console.log("nameOf",m,V.nameOf(m),"FAIL")}});
if(rbad)bad=true;
process.exit(bad?1:0);
