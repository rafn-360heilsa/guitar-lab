// Kids' pluck detector on real nylon-string notes (FluidR3_GM acoustic_guitar_nylon, MIT: github.com/gleitz/midi-js-soundfonts,
// decoded to /tmp/gsn/<note>.f32 at 48 kHz mono) as a small phone hears a 1/4-size guitar: low end cut away, quiet thumb plucks, room noise.
// Every clear pluck must be heard as the right string the first time; knocks, claps, hiss bursts and a voice-like tone must not count.
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");const fs=require("fs");
const {Det,PluckDet,specOf}=window.GLL,sr=48000,N=1024,Hh=256,OPEN=[82.407,110,146.832,195.998,246.942,329.628],NAMES=["E2","A2","D3","G3","B3","E4"];
const V=!!process.env.V;let seed=7;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function rnd(){let u=0;while(!u)u=rand();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rand())}
function load(n){const b=fs.readFileSync("/tmp/gsn/"+n+".f32");const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));let i0=0;while(Math.abs(x[i0])<pk*0.03)i0++;return Float32Array.from(x.subarray(Math.max(0,i0-96)),v=>v/pk)}
function hpf(x,fc,ord){let y=x;for(let o=0;o<ord;o++){const z=new Float32Array(y.length),rc=1/(2*Math.PI*fc),a=rc/(rc+1/sr);let py=0,px=0;for(let i=0;i<y.length;i++){py=a*(py+y[i]-px);px=y[i];z[i]=py}y=z}return y}
function lpf(x,fc){const z=new Float32Array(x.length),a=1-Math.exp(-2*Math.PI*fc/sr);let p=0;for(let i=0;i<x.length;i++){p+=a*(x[i]-p);z[i]=p}return z}
function run(x,cands){const d=new Det(sr);d.soft=true;const pd=new PluckDet(cands),out=[];let nextTick=0,cur=0;
 const spec=(n,tEnd)=>{const end=Math.min(cur,Math.round(tEnd*sr)),s0=end-n*4;if(s0>=0)return specOf(x.subarray(s0,end),sr,n);const z=new Float32Array(n*4);z.set(x.subarray(0,Math.max(0,end)),n*4-Math.max(0,end));return specOf(z,sr,n)};
 for(let a=0;a+N<=x.length;a+=Hh){cur=a+N;const t=cur/sr;const e=d.push(x.subarray(a,a+N),(a+N/2)/sr);if(e&&!e.flux)pd.trigger(e.t);if(t>=nextTick){nextTick=t+0.04+rand()*0.03;const rs=pd.tick(t,spec);rs.forEach(r=>out.push({t:r.t0,i:r.i,dbg:`sus ${r.sus.toFixed(2)} pk ${r.pk.toFixed(2)} ex ${r.ex.toFixed(2)} g ${r.g.toFixed(1)}`}));if(V&&!rs.length&&pd.lastInfo){const q=pd.lastInfo;console.log(`   rejected at ${q.t0.toFixed(2)}: cand ${q.i} sus ${q.sus.toFixed(2)} pk ${q.pk.toFixed(2)} nPk ${q.nPk} ex ${q.ex.toFixed(2)}`)}pd.lastInfo=null}}return out}
const S={};for(const n of [...NAMES,"F4","G4","C4","D4","A3"])S[n]=load(n);
/* thumb = flesh, no nail: the bright part of the attack is much softer */
const thumb=x=>{const lo=lpf(x,900);return Float32Array.from(x,(v,i)=>0.75*lo[i]+0.25*v)};
const CONDS={clean:{hp:0,amp:0.3,noise:0.001},phone:{hp:160,ord:2,amp:0.3,noise:0.003},"phone, quiet":{hp:160,ord:2,amp:0.04,noise:0.002},"small guitar + phone":{hp:250,ord:2,amp:0.15,noise:0.003},"small, quiet thumb":{hp:250,ord:2,amp:0.04,noise:0.002,thumb:true},"very quiet thumb":{hp:200,ord:2,amp:0.015,noise:0.0015,thumb:true}};
function scene(notes,c,gap){const x=new Float32Array(Math.round(sr*(1.5+notes.length*gap+2)));for(let i=0;i<x.length;i++)x[i]=rnd()*c.noise;const at=[],last={};
 notes.forEach((n,j)=>{let s=S[n];if(c.thumb)s=thumb(s);if(c.hp)s=hpf(s,c.hp,c.ord);const t0=1.5+j*gap,i0=Math.round(t0*sr),a=c.amp*(0.8+0.4*rand());
  /* plucking a string again stops its old sound (other strings ring on) */
  const pv=last[n];if(pv){const cut=i0-pv.i0-DAMP;for(let i=Math.max(0,cut);i<pv.s.length&&pv.i0+i<x.length;i++){const g=i-cut<240?(i-cut)/240:1;x[pv.i0+i]-=pv.s[i]*pv.a*g}}last[n]={i0,s,a};
  for(let i=0;i<s.length&&i0+i<x.length;i++)x[i0+i]+=s[i]*a;at.push(t0)});return{x,at}}
let bad=0;const DAMP=Math.round(sr*(process.env.DAMP==null?0.04:+process.env.DAMP));/* a string played again is first stopped by the thumb landing on it, about 40 ms before the new note */
function check(label,notes,cands,idx,c,gap){const {x,at}=scene(notes,c,gap),out=run(x,cands);let ok=0,wrong=0,extra=0;const used=new Set();
 out.forEach(o=>{const j=at.findIndex((t,q)=>!used.has(q)&&o.t-t>-0.2&&o.t-t<0.32);if(j<0){extra++;if(V)console.log("   extra at",o.t.toFixed(2),"cand",o.i,"plucks at",at.map(v=>v.toFixed(1)).join(" "));return}used.add(j);if(o.i===idx[j])ok++;else{wrong++;if(V)console.log("   wrong: played",notes[j],"heard cand",o.i)}});
 const miss=notes.length-used.size;bad+=wrong+miss+extra;console.log("  "+label.padEnd(24),`right ${String(ok).padStart(2)}/${notes.length}`,wrong?`WRONG ${wrong}`:"",miss?`MISSED ${miss}`:"",extra?`EXTRA ${extra}`:"")}
for(const [cn,c] of Object.entries(CONDS)){console.log("== "+cn);
 for(let si=0;si<6;si++)check("open string "+(6-si)+" x6",new Array(6).fill(NAMES[si]),OPEN,new Array(6).fill(si),c,1.6);
 {const order=[0,5,0,5,0,5,1,4,2,3,0,1,2,3,4,5];check("strings mixed",order.map(i=>NAMES[i]),OPEN,order,c,1.2)}
 {const set=["E4","F4","G4"],fr=[329.628,349.228,391.995],seq=[0,0,1,1,0,1,2,2,1,0];check("E F G on string 1",seq.map(i=>set[i]),fr,seq,c,1.0)}
 {const set=["G3","A3","B3","C4","D4","E4"],fr=[195.998,220,246.942,261.626,293.665,329.628],seq=[0,1,2,3,4,5,4,3,2,1,0];check("G A B C D E",seq.map(i=>set[i]),fr,seq,c,0.9)}}
/* the big count: random strings at random spacing, slightly out of tune, with a TV-like babble in the room */
function resample(x,r){const n=Math.floor(x.length/r),y=new Float32Array(n);for(let i=0;i<n;i++){const p=i*r,k=Math.floor(p),f=p-k;y[i]=x[k]*(1-f)+(x[k+1]||0)*f}return y}
function babble(x,lev){for(let v=0;v<3;v++){let ph=0,f0=110+60*v,am=0,tg=0;for(let i=0;i<x.length;i++){if(i%4800===0){tg=rand()<0.6?1:0;f0=100+rand()*160}am+=(tg-am)*0.0005;ph+=2*Math.PI*f0*(1+0.02*Math.sin(i/1500))/sr;let s=0;for(let h=1;h<=10;h++)s+=Math.sin(h*ph)/h*(0.3+Math.exp(-Math.pow((f0*h-700)/400,2)));x[i]+=s*am*lev}}}
{console.log("== the big count (random strings, random spacing 0.6 to 1.8 s)");let tot=0,right=0,wrong=0,extra=0;
 for(const [cn,c] of Object.entries(CONDS))for(const det of [0,-12,12,-25])for(const room of ["quiet room","TV on"]){if(cn==="very quiet thumb"&&room==="TV on")continue;
  const r=Math.pow(2,det/1200),SS=NAMES.map(n=>{let s=resample(S[n],r);if(c.thumb)s=thumb(s);if(c.hp)s=hpf(s,c.hp,c.ord);return s});
  const n=24,x=new Float32Array(sr*(n*1.9+4));for(let i=0;i<x.length;i++)x[i]=rnd()*c.noise;if(room==="TV on")babble(x,c.amp*0.06);
  const at=[],idx=[],last={};let tt=1.5;for(let j=0;j<n;j++){const si=Math.floor(rand()*6),s=SS[si],i0=Math.round(tt*sr),a=c.amp*(0.7+0.6*rand());const pv=last[si];if(pv){const cut=i0-pv.i0-DAMP;for(let i=Math.max(0,cut);i<pv.s.length&&pv.i0+i<x.length;i++){const g=i-cut<240?(i-cut)/240:1;x[pv.i0+i]-=pv.s[i]*pv.a*g}}last[si]={i0,s,a};for(let i=0;i<s.length&&i0+i<x.length;i++)x[i0+i]+=s[i]*a;at.push(tt);idx.push(si);tt+=0.6+1.2*rand()}
  const out=run(x,OPEN),used=new Set();let ok=0,wr=0,ex=0;out.forEach(o=>{const j=at.findIndex((t,q)=>!used.has(q)&&o.t-t>-0.2&&o.t-t<0.32);if(j<0){ex++;if(V){const q=at.reduce((m,t,k)=>t<=o.t+0.2?k:m,0);console.log(`   EXTRA string ${6-o.i} at ${o.t.toFixed(2)}; last pluck string ${6-idx[q]} at ${at[q].toFixed(2)}, the one before string ${q?6-idx[q-1]:"-"} at ${q?at[q-1].toFixed(2):"-"}; g/pre info`,o.dbg||"")}return}used.add(j);if(o.i===idx[j])ok++;else wr++});
  if(V)at.forEach((tq,q)=>{if(!used.has(q))console.log(`   MISS string ${6-idx[q]} at ${tq.toFixed(2)} (previous pluck ${(q?tq-at[q-1]:9).toFixed(2)} s before, string ${q?6-idx[q-1]:"-"})`)});
  tot+=n;right+=ok;wrong+=wr;extra+=ex;if(ok<n||wr||ex)console.log("  "+(cn+", "+det+" cents, "+room).padEnd(46),`right ${ok}/${n}`,wr?`WRONG ${wr}`:"",ex?`EXTRA ${ex}`:"")}
 console.log(`  TOTAL: ${right} of ${tot} plucks heard as the right string the first time (${(100*right/tot).toFixed(1)}%), ${wrong} heard as another string, ${extra} heard that were not played`);if(right<tot*0.95||wrong+extra>tot*0.01)bad++}
/* the kids' tunes, as the song levels play them: notes of the tune are the candidates, a new note on the same string stops the old one */
{console.log("== the kids' tunes at their own speed");const src=fs.readFileSync(__dirname+"/../krakkar/data.js","utf8");const w={};new Function("window",src)(w);const {TUNES,NOTE,LEVELS}=w.GK;
 for(const n of Object.keys(NOTE))if(!S[n])S[n]=load(n);let tot=0,right=0,wrong=0,extra=0;
 for(const [cn,c] of Object.entries(CONDS)){if(cn==="clean")continue;let ct=0,cr=0,cw=0,ce=0;
  for(const lv of LEVELS.filter(l=>l.kind==="song"&&TUNES[l.tune])){const tune=TUNES[lv.tune],set=[...new Set(tune.map(x=>x[0]))],fr=set.map(n=>329.628*Math.pow(2,({E4:0,F4:1,G4:3,A4:5,B3:-5,C4:-4,D4:-2,G3:-9,A3:-7}[n])/12)),bt=60/lv.bpm;
   const SS={};set.forEach(n=>{let s=S[n];if(c.thumb)s=thumb(s);if(c.hp)s=hpf(s,c.hp,c.ord);SS[n]=s});const dur=tune.reduce((a,x)=>a+x[1],0)*bt;
   const x=new Float32Array(Math.round(sr*(dur+4)));for(let i=0;i<x.length;i++)x[i]=rnd()*c.noise;const at=[],idx=[],last={};let tt=1.5;
   tune.forEach(([n,b])=>{const s=SS[n],i0=Math.round((tt+(rand()-0.5)*0.06)*sr),a=c.amp*(0.7+0.6*rand()),st=NOTE[n][0],pv=last[st];if(pv){const cut=i0-pv.i0-DAMP;for(let i=Math.max(0,cut);i<pv.s.length&&pv.i0+i<x.length;i++){const g=i-cut<240?(i-cut)/240:1;x[pv.i0+i]-=pv.s[i]*pv.a*g}}last[st]={i0,s,a};for(let i=0;i<s.length&&i0+i<x.length;i++)x[i0+i]+=s[i]*a;at.push(i0/sr);idx.push(set.indexOf(n));tt+=b*bt});
   const out=run(x,fr),used=new Set();let ok=0,wr=0,ex=0;out.forEach(o=>{let j=-1,bd=0.2;at.forEach((t,q)=>{if(!used.has(q)&&Math.abs(o.t-t)<bd){bd=Math.abs(o.t-t);j=q}});if(j<0){ex++;if(V)console.log(`   EXTRA ${lv.id} ${set[o.i]} at ${o.t.toFixed(2)}`,o.dbg);return}used.add(j);if(o.i===idx[j])ok++;else{wr++;if(V)console.log(`   WRONG ${lv.id}: played ${set[idx[j]]} heard ${set[o.i]}`)}});
   if(V)at.forEach((tq,q)=>{if(!used.has(q))console.log(`   MISS ${lv.id} ${set[idx[q]]} at ${tq.toFixed(2)}, ${(q?tq-at[q-1]:9).toFixed(2)} s after ${q?set[idx[q-1]]:"-"}`)});
   ct+=tune.length;cr+=ok;cw+=wr;ce+=ex}
  console.log("  "+cn.padEnd(24),`right ${cr}/${ct} (${(100*cr/ct).toFixed(1)}%)`,cw?`WRONG ${cw}`:"",ce?`EXTRA ${ce}`:"");tot+=ct;right+=cr;wrong+=cw;extra+=ce}
 console.log(`  TOTAL: ${right} of ${tot} notes heard right the first time (${(100*right/tot).toFixed(1)}%), ${wrong} heard as another note, ${extra} heard that were not played`);if(right<tot*0.95||wrong+extra>tot*0.01)bad++}
/* things that must not count */
console.log("== not plucks");
function neg(label,make){const x=new Float32Array(sr*10);for(let i=0;i<x.length;i++)x[i]=rnd()*0.002;make(x);const o=run(x,OPEN),n=o.length;if(V&&n)console.log("   false:",o.map(v=>v.t.toFixed(2)+"/"+v.i).join(" "));bad+=n;console.log("  "+label.padEnd(24),n?`FALSE ${n}`:"none heard")}
neg("knocks",x=>{for(let k=0;k<8;k++){const i0=sr*(1+k);for(let i=0;i<sr*0.08;i++)x[i0+i]+=rnd()*0.3*Math.exp(-i/(sr*0.012))*Math.sin(2*Math.PI*(120+k*15)*i/sr+1)}});
neg("claps and hiss bursts",x=>{for(let k=0;k<8;k++){const i0=sr*(1+k),len=k%2?sr*0.4:sr*0.05;for(let i=0;i<len;i++)x[i0+i]+=rnd()*0.2*Math.exp(-i/(len*0.3))}});
neg("voice-like tones",x=>{for(let k=0;k<6;k++){const i0=Math.round(sr*(1+k*1.4)),f0=[110,147,196,165,220,330][k];let ph=0;for(let i=0;i<sr*0.9;i++){const t=i/sr,f=f0*(1+0.03*Math.sin(2*Math.PI*5.5*t)+0.04*t);ph+=2*Math.PI*f/sr;let v=0;for(let h=1;h<=12;h++){const fr=f*h,fm=Math.exp(-Math.pow((fr-600)/350,2))+0.6*Math.exp(-Math.pow((fr-1300)/400,2))+0.1;v+=fm*Math.sin(h*ph)/h}x[i0+i]+=v*0.08*Math.min(1,t/0.06)*Math.min(1,(0.9-t)/0.1)}}});
neg("steady hum and whistle",x=>{for(let k=0;k<6;k++){const i0=Math.round(sr*(1+k*1.4)),f0=[110,147,196,247,330,880][k];let ph=0,dr=0;for(let i=0;i<sr*0.9;i++){const t=i/sr;dr+=rnd()*0.00012;dr*=0.9995;/* a hummed note wanders by about half a percent */ph+=2*Math.PI*f0*(1+dr)/sr;let v=0;const nh=k===5?1:8;for(let h=1;h<=nh;h++)v+=Math.sin(h*ph)/(h*h*0.5+0.5);x[i0+i]+=v*0.08*Math.min(1,t/0.06)*Math.min(1,(0.9-t)/0.1)}}});
neg("talking-like bursts",x=>{for(let k=0;k<14;k++){const i0=Math.round(sr*(0.8+k*0.6)),f0=100+rand()*140,len=sr*(0.12+rand()*0.25);let ph=0;for(let i=0;i<len;i++){const t=i/sr,f=f0*(1-0.25*t/(len/sr)+0.02*Math.sin(2*Math.PI*6*t));ph+=2*Math.PI*f/sr;let v=0;for(let h=1;h<=14;h++){const fr=f*h,fm=Math.exp(-Math.pow((fr-500-k*40)/300,2))+0.5*Math.exp(-Math.pow((fr-1500)/400,2))+0.05;v+=fm*Math.sin(h*ph)/h}x[i0+i]+=(v*0.1+rnd()*0.01)*Math.min(1,t/0.02)*Math.min(1,(len/sr-t)/0.05)}}});
console.log(bad?`\n${bad} problems`:"\nall clear");process.exit(bad?1:0);
