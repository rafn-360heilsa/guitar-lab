// Chord check ("pluck one string at a time while holding the chord"), end to end on realistic audio, closed loop:
// a simulated player holds a chord and plucks whichever string the check asks for, a moment after it asks.
// Real recorded notes (FluidR3_GM, MIT: github.com/gleitz/midi-js-soundfonts) decoded with ffmpeg to 48 kHz mono f32:
//   steel  -> /tmp/gs/<note>.f32   (acoustic_guitar_steel-mp3)   for the grown-up app
//   nylon  -> /tmp/gsn/<note>.f32  (acoustic_guitar_nylon-mp3)   for the kids' app
//   notes: E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4 D4 E4 F4 G4 A4 Bb2 Db3 Eb3 Gb3 Ab3 Bb3 Db4 Eb4 Gb4 Ab4 (F#3 = Gb3)
// Faults, one string at a time: "thud" (finger lying on the string: a click and a note gone in ~25 ms), "choked" (rings ~0.1 s),
// "open" (the finger isn't pressing: the open string's note rings). Earlier strings keep ringing, as with a held chord.
// The room: reverb, pink noise; the phone: low end rolled off; optional TV-like babble.
// Compares the old check (app.js doctorBlock on L.probe, ported here as it was) with the new one (live.js StringCheck on PluckDet).
// Run: node test/chordcheck.js   (KIDS=1 kids' one-finger chords on nylon, V=1 every wrong verdict, ONLY=old|new, COND=<name>, CH=C,G)
//      NOISE=1: a knock / clap / hiss / talking burst just before every pluck of a clean chord (must not be called a dead string)
// Results 15 Dec 2026 (new): 2,751 good strings, 0 called bad; muted 460/462, unpressed 135/135; old: 38 good strings called bad (TV on)
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");const fs=require("fs");
const {Det,StringCheck,specOf}=window.GLL,sr=48000,N=1024,Hh=256,OPEN=[82.407,110,146.832,195.998,246.942,329.628];
const V=!!process.env.V,KIDS=!!process.env.KIDS;let seed=11;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function rnd(){let u=0;while(!u)u=rand();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rand())}
const NN=["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"],noteName=f=>{const m=Math.round(69+12*Math.log2(f/440));return NN[m%12]+(Math.floor(m/12)-1)};
const DIR=KIDS?"/tmp/gsn/":"/tmp/gs/",cache={};
function load(n){if(cache[n])return cache[n];const b=fs.readFileSync(DIR+n+".f32");const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));let i0=0;while(Math.abs(x[i0])<pk*0.03)i0++;return cache[n]=Float32Array.from(x.subarray(Math.max(0,i0-48),i0+sr*4),v=>v/pk)}
function hpf(x,fc,ord){let y=x;for(let o=0;o<ord;o++){const z=new Float32Array(y.length),rc=1/(2*Math.PI*fc),a=rc/(rc+1/sr);let py=0,px=0;for(let i=0;i<y.length;i++){py=a*(py+y[i]-px);px=y[i];z[i]=py}y=z}return y}
function lpf(x,fc){const z=new Float32Array(x.length),a=1-Math.exp(-2*Math.PI*fc/sr);let p=0;for(let i=0;i<x.length;i++){p+=a*(x[i]-p);z[i]=p}return z}
const thumb=x=>{const lo=lpf(x,900);return Float32Array.from(x,(v,i)=>0.75*lo[i]+0.25*v)};
/* chords: low E to high E as [fret] with -1 = not played (same shapes as data.js CH / the kids' one-finger chords) */
const GROWN={Em:[0,2,2,0,0,0],D:[-1,-1,0,2,3,2],A:[-1,0,2,2,2,0],G:[3,2,0,0,0,3],C:[-1,3,2,0,1,0],Am:[-1,0,2,2,1,0],E:[0,2,2,1,0,0],Dm:[-1,-1,0,2,3,1],G7:[3,2,0,0,0,1],A7:[-1,0,2,0,2,0],D7:[-1,-1,0,2,1,2],E7:[0,2,0,1,0,0],Em7:[0,2,2,0,3,3],Cadd9:[-1,3,2,0,3,3],"F (mini)":[-1,-1,3,2,1,1]};
const KIDCH={"small C":[-1,-1,-1,0,1,0],"small G7":[-1,-1,0,0,0,1]};
const CHORDS=Object.fromEntries(Object.entries(KIDS?KIDCH:GROWN).filter(([n])=>!process.env.CH||process.env.CH.split(',').includes(n)));
const CONDS=KIDS?{"small guitar + phone":{hp:250,ord:2,amp:0.15,noise:0.003,thumb:true},"quiet thumb":{hp:250,ord:2,amp:0.04,noise:0.002,thumb:true},"quiet thumb, TV on":{hp:250,ord:2,amp:0.05,noise:0.002,thumb:true,tv:0.04}}
 :{"phone":{hp:120,ord:2,amp:0.3,noise:0.002},"phone, soft plucks":{hp:150,ord:2,amp:0.06,noise:0.002},"phone, TV on":{hp:120,ord:2,amp:0.2,noise:0.002,tv:0.05}};
const fHz=(s,fr)=>OPEN[s]*Math.pow(2,fr/12);
function sound(f,c,kind){let s=load(noteName(f));const det=Math.pow(2,(rnd()*6)/1200);if(Math.abs(det-1)>1e-4){const n=Math.floor(s.length/det),y=new Float32Array(n);for(let i=0;i<n;i++){const p=i*det,k=Math.floor(p),q=p-k;y[i]=s[k]*(1-q)+(s[k+1]||0)*q}s=y}
 if(kind==="thud"||kind==="choked"){const tau=kind==="thud"?0.025:0.1,n=Math.round(sr*0.6),y=new Float32Array(n);for(let i=0;i<n&&i<s.length;i++)y[i]=s[i]*Math.exp(-i/sr/tau)*(kind==="thud"?0.6:0.9);
  /* the click of the pick or thumb hitting a string that can't ring */const cl=Math.round(sr*0.015);for(let i=0;i<cl;i++)y[i]+=rnd()*0.25*Math.exp(-i/(cl/4));s=lpf(y,3000)}
 if(c.thumb)s=thumb(s);if(c.hp)s=hpf(s,c.hp,c.ord);return s}
function babble(x,lev){for(let v=0;v<3;v++){let ph=0,f0=110+60*v,am=0,tg=0;for(let i=0;i<x.length;i++){if(i%4800===0){tg=rand()<0.6?1:0;f0=100+rand()*160}am+=(tg-am)*0.0005;ph+=2*Math.PI*f0*(1+0.02*Math.sin(i/1500))/sr;let s=0;for(let h=1;h<=10;h++)s+=Math.sin(h*ph)/h*(0.3+Math.exp(-Math.pow((f0*h-700)/400,2)));x[i]+=s*am*lev}}}
/* A take: the buffer grows as the player plucks; checks only ever read audio up to "now". */
function Take(c,secs){const x=new Float32Array(sr*secs);let b0=0,b1=0,b2=0;for(let i=0;i<x.length;i++){const w=rnd();b0=0.99765*b0+w*0.099;b1=0.963*b1+w*0.2965;b2=0.57*b2+w*1.0526;x[i]=c.noise*(b0+b1+b2+w*0.1848)*0.25}
 if(c.tv)babble(x,c.amp*c.tv);const last={};
 return{x,pluck(t,s,f,kind){const y=sound(f,c,kind),i0=Math.round(t*sr),a=c.amp*(0.7+0.6*rand());const pv=last[s];
   /* plucking a string again stops its old sound first */if(pv){const cut=i0-pv.i0-Math.round(sr*0.03);for(let i=Math.max(0,cut);i<pv.y.length&&pv.i0+i<x.length;i++){const g=i-cut<240?(i-cut)/240:1;x[pv.i0+i]-=pv.y[i]*pv.a*g}}
   last[s]={i0,y,a};/* small room: a short early reflection */for(let i=0;i<y.length&&i0+i<x.length;i++){x[i0+i]+=y[i]*a;const j=i0+i+Math.round(sr*0.011);if(j<x.length)x[j]+=y[i]*a*0.3}}}}
/* room sounds while the check waits: a knock, a clap, a hiss burst, a short talking-like burst (from test/nylon.js), scaled to the plucks */
const NOISES={knock:(x,i0,a)=>{for(let i=0;i<sr*0.08&&i0+i<x.length;i++)x[i0+i]+=rnd()*a*Math.exp(-i/(sr*0.012))*Math.sin(2*Math.PI*140*i/sr+1)},
 clap:(x,i0,a)=>{const len=sr*0.05;for(let i=0;i<len&&i0+i<x.length;i++)x[i0+i]+=rnd()*a*0.7*Math.exp(-i/(len*0.3))},
 hiss:(x,i0,a)=>{const len=sr*0.4;for(let i=0;i<len&&i0+i<x.length;i++)x[i0+i]+=rnd()*a*0.7*Math.exp(-i/(len*0.3))},
 talk:(x,i0,a)=>{const f0=100+rand()*140,len=sr*(0.12+rand()*0.25);let ph=0;for(let i=0;i<len&&i0+i<x.length;i++){const t=i/sr,f=f0*(1-0.25*t/(len/sr)+0.02*Math.sin(2*Math.PI*6*t));ph+=2*Math.PI*f/sr;let v=0;for(let h=1;h<=14;h++){const fr=f*h,fm=Math.exp(-Math.pow((fr-600)/300,2))+0.5*Math.exp(-Math.pow((fr-1500)/400,2))+0.05;v+=fm*Math.sin(h*ph)/h}x[i0+i]+=(v*a*0.33+rnd()*a*0.03)*Math.min(1,t/0.02)*Math.min(1,(len/sr-t)/0.05)}}};
/* the player: plucks what is asked 0.7 to 1.6 s later; a faulty string sounds faulty every time */
function session(algo,chord,fault,c,noise){const T=Take(c,40),want=chord.map((fr,s)=>fr>=0?fHz(s,fr):null),open=OPEN.slice(),idx=chord.map((f,s)=>f>=0?s:-1).filter(s=>s>=0);
 const d=new Det(sr);d.soft=true;d.cal=true;let cur=0,nextTick=0,plan=null,res=null;const spec=(n,tEnd)=>{const end=Math.min(cur,Math.round(tEnd*sr)),s0=end-n*4;if(s0>=0)return specOf(T.x.subarray(s0,end),sr,n);const z=new Float32Array(n*4);z.set(T.x.subarray(0,Math.max(0,end)),n*4-Math.max(0,end));return specOf(z,sr,n)};
 const pluckFor=s=>{const kind=fault&&fault.s===s?fault.kind:"ok",f=kind==="open"?open[s]:want[s];return[f,kind]};
 const ui={asked:-1,askT:0,ev:[],what:t0=>{let b=null;for(const e of ui.ev)if(e[0]<=t0+0.08&&(!b||e[0]>b[0]))b=e;return b?b[1]:'none'}};
 const A=algo==="new"?newCheck(want,open,idx,ui):oldCheck(want,open,chord,idx,ui,d);
 for(let a=0;a+N<=T.x.length;a+=Hh){cur=a+N;const t=cur/sr;const e=d.push(T.x.subarray(a,a+N),(a+N/2)/sr);if(e)A.onset(e,t);
  if(ui.asked>=0&&!plan){plan={t:t+0.9+0.7*rand(),s:ui.asked};if(noise){NOISES[noise](T.x,Math.round((t+0.35)*sr),c.amp);ui.ev.push([t+0.35,noise])}}
  if(plan&&t>=plan.t){if(process.env.DBG)console.log("   pluck",plan.s,"at",plan.t.toFixed(2));const [f,k]=pluckFor(plan.s);ui.played=k;ui.ev.push([plan.t,k]);T.pluck(plan.t,plan.s,f,k);plan.done=true;plan.at=plan.t;plan.t=1e9}
  if(t>=nextTick){nextTick=t+0.04+rand()*0.03;const r=A.tick(t,spec);if(r){res=r;break}
   /* the player waits 4 s after a pluck that got no answer, then taps "I plucked it: no sound" */
   if(plan&&plan.done&&t-plan.at>4){global.NOSOUND=(global.NOSOUND||0)+1;const r2=A.noSound(t);if(r2){res=r2;break}}}
  if(ui.changed){ui.changed=false;plan=null}}
 return res||{bad:[["timeout"]]}}
/* new: live.js StringCheck, run the way app.js doctorBlock now runs it */
function newCheck(want,open,idx,ui){const sc=new StringCheck(want,open,process.env.PITCHMIN!=null?{pitch:+process.env.PITCHMIN}:undefined);let k=0,tries=0;const bad=[];
 const ask=t=>{sc.ask(idx[k],t);ui.asked=idx[k];ui.changed=true};let started=false;
 const next=(ok,kind,t)=>{if(!ok)bad.push([idx[k],kind]);k++;tries=0;if(k>=idx.length)return{bad};ask(t);return null};
 return{onset(e){if(!e.flux)sc.trigger(e.t)},tick(t,spec){if(!started){started=true;ask(t);return null}const ev=sc.tick(t,spec);if(process.env.DBG&&ev.length)console.log("    t",t.toFixed(2),"asked",idx[k],JSON.stringify(ev.map(e=>[e.kind,+e.t0.toFixed(2),e.i])));
   for(const r of ev){if(process.env.RINGLOG&&r.info)console.log("RING",ui.played,r.info.ring.toFixed(3),r.kind);if(r.kind==="ok")return next(true,null,t);if(r.kind==="open")return next(false,"open",t);if(r.kind==="other"){ask(t);return null}
    if(r.kind==="dead"){if(process.env.PITCHLOG)console.log("PITCH",ui.what(r.t0),r.pitch!=null?r.pitch.toFixed(2):"ring");global.DEADS=(global.DEADS||0)+1;if(tries<1){tries++;ask(t);return null}return next(false,"dead",t)}}return null},
  noSound(t){return next(false,"dead",t)}}}
/* old: app.js doctorBlock as it was (L.probe: first four harmonics, 4096-point frame at 12 kHz) */
function oldCheck(want,open,F,idx,ui,d){const bad=[];let k=0,hist=[],phase=0,t0=0,pre=null,a=null,heard=false,att=0,ref=0,refT=0,started=false,cur=0;let X=null;
 const probe=(fs0,spec,t)=>{const sp=spec(4096,t),P=sp.P,hz=sp.hz;let tot=0;const lo=Math.floor(70/hz),hi=Math.min(4096/2-2,Math.floor(3500/hz));for(let q=lo;q<hi;q++)tot+=P[q];
  const eh=fs0.map(f0=>{let e=0;for(let h=1;h<=4;h++){const f=f0*h,kk=Math.round(f/hz),w=Math.max(1,Math.ceil(f*0.015/hz));if(kk+w<hi)for(let q=kk-w;q<=kk+w;q++)e+=P[q]}return e});
  /* specOf scales the same as L.probe up to a constant; L.probe's floor uses raw FFT power of the 12 kHz signal: match that */return{tot,e:eh,t}};
 const ask=()=>{ui.asked=idx[k];ui.changed=true;hist=[];phase=0;heard=false};
 const next=(ok,kind)=>{if(!ok)bad.push([idx[k],kind]);k++;att=0;if(k>=idx.length)return{bad};ask();return null};
 return{onset(e){if(!e.weak)heard=true},noSound(){return next(false,"dead")},tick(t,spec){if(!started){started=true;ask();return null}
  const i=idx[k],fs0=[want[i]];if(F[i]>0)fs0.push(open[i]);const p=probe(fs0,spec,t);hist.push(p);if(hist.length>14)hist.shift();
  const floor=Math.pow(d.gate()*0.5,2)*1024*1024*0.5;
  if(phase===0){if(hist.length<8){heard=false;return null}const old=hist[hist.length-7];if(heard||(p.tot>old.tot*2&&p.tot>floor)){phase=1;t0=p.t;pre=old;heard=false}return null}
  else if(phase===1){if(p.t-t0>=0.36){a=p;phase=2}return null}
  else if(p.t-t0>=0.8){if(a.tot<Math.max(floor*4,refT*0.003)){phase=0;heard=false;return null}refT=Math.max(refT,a.tot);const rose=a.e[0]>pre.e[0]*4&&a.e[0]>a.tot*0.04&&a.e[0]>ref*0.01,sust=p.e[0]>a.e[0]*0.015,op=fs0.length>1&&a.e[1]>pre.e[1]*4&&a.e[1]>a.e[0]*2&&a.e[1]>a.tot*0.04&&p.e[1]>a.e[1]*0.015;
   if(op)return next(false,"open");else if(rose&&sust){ref=Math.max(ref,a.e[0]);return next(true)}else if(att<1){att++;global.DEADS=(global.DEADS||0)+1;ask();return null}else{global.DEADS=(global.DEADS||0)+1;return next(false,"dead")}}return null}}}
/* the cases: clean, then every played string thudded, choked, and every fretted string left open */
const cases=[];for(const [name,ch] of Object.entries(CHORDS)){cases.push([name,ch,null]);ch.forEach((fr,s)=>{if(fr<0)return;cases.push([name,ch,{s,kind:"thud"}]);cases.push([name,ch,{s,kind:"choked"}]);if(fr>0)cases.push([name,ch,{s,kind:"open"}])})}
const SN=s=>"string "+(6-s);
if(process.env.NOISE){for(const algo of process.env.ONLY?[process.env.ONLY]:["old","new"])for(const [cn,c] of Object.entries(CONDS)){if(process.env.COND&&cn!==process.env.COND)continue;seed=5;
 for(const nz of Object.keys(NOISES)){let ok=0,n=0,asks=0;global.DEADS=0;for(const [name,ch] of Object.entries(CHORDS)){const r=session(algo,ch,null,c,nz);n++;asks+=ch.filter(f=>f>=0).length;if(r.bad.length===0)ok++;else if(V)console.log("   ",algo,cn,nz,name,JSON.stringify(r.bad))}
  console.log(`${algo} | ${cn} | ${nz} before every pluck: clean verdict ${ok}/${n}, "that didn't ring" prompts ${global.DEADS} in ${asks} strings`)}}process.exit(0)}
for(const algo of process.env.ONLY?[process.env.ONLY]:["old","new"]){console.log(`\n##### ${algo==="new"?"NEW (StringCheck on PluckDet)":"OLD (doctorBlock on L.probe)"}`);const tot={clean:[0,0],thud:[0,0],choked:[0,0],open:[0,0]};let falseBad=0,falseN=0;
 for(const [cn,c] of Object.entries(CONDS)){if(process.env.COND&&cn!==process.env.COND)continue;seed=11;const row={clean:[0,0],thud:[0,0],choked:[0,0],open:[0,0]};
  for(const [name,ch,fault] of cases){const r=session(algo,ch,fault,c),kind=fault?fault.kind:"clean",bad=r.bad;let right;
   if(!fault)right=bad.length===0;else{const want=fault.kind==="open"?"open":"dead";right=bad.length===1&&bad[0][0]===fault.s&&bad[0][1]===want}
   const others=bad.filter(b=>!fault||b[0]!==fault.s).length;falseBad+=others;falseN+=ch.filter(f=>f>=0).length-(fault?1:0);
   row[kind][0]+=right?1:0;row[kind][1]++;tot[kind][0]+=right?1:0;tot[kind][1]++;
   if(V&&!right)console.log(`   ${cn} | ${name} ${fault?SN(fault.s)+" "+fault.kind:"clean"} -> ${bad.length?bad.map(b=>b[0]==="timeout"?"timeout":SN(b[0])+" "+b[1]).join(", "):"all ring"}`)}
  console.log(`== ${cn.padEnd(22)} `+Object.entries(row).map(([k,[a,b]])=>`${k} ${a}/${b}`).join("  "))}
 console.log(`TOTAL ${Object.entries(tot).map(([k,[a,b]])=>`${k} ${(100*a/b).toFixed(1)}% (${a}/${b})`).join("  ")}`);
 console.log(`"I plucked it: no sound" taps needed: ${global.NOSOUND||0}`);global.NOSOUND=0;console.log(`good strings wrongly called bad: ${falseBad} of ${falseN} (${(100*falseBad/falseN).toFixed(1)}%)`)}
