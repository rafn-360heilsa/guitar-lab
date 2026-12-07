// Song play-along, end to end, on realistic audio: "A Horse with No Name" (Em / D6/9) played by a simulated learner,
// heard through a simulated phone. Real recorded steel-string notes (FluidR3_GM acoustic_guitar_steel, MIT:
// github.com/gleitz/midi-js-soundfonts, decoded with ffmpeg to /tmp/gs/<note>.f32, 48 kHz mono f32: notes E2 F2 Fs2 G2 A2 B2 C3 D3 E3 G3 A3 B3 C4 D4 E4 Fs4).
//
// What is simulated, and why:
//  - strums: every string of the chord, one after another (down 12-35 ms across, up 6-15 ms over the top 2-4 strings, softer);
//    a re-struck string stops its old sound; the learner's hand drifts and wobbles (σ 20-45 ms), is late after a chord change,
//    and sometimes leaves a strum out (those count as truly missed);
//  - the room: reverb (Schroeder), pink noise and mains hum, optional TV-like babble;
//  - the phone: low end rolled off (2nd order high-pass, 100-160 Hz), unknown overall gain, and the app's own click coming out
//    of the phone speaker a few centimetres from the mic: loud, distorted (small speaker), arriving after the real round-trip delay.
// The app's listening (live.js Det) and scoring (score.js) run on it exactly as on the phone. Truth is known, so every strum
// the app calls missed / off / on time can be checked. Run: node test/song.js   (V=1 prints per-strum detail, SEED=n, ONLY=name)
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");require("../score.js");const fs=require("fs");
const {Det}=window.GLL,SC=window.GLSC,sr=48000,N=1024,H=256;
let seed=+(process.env.SEED||11);const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const rnd=()=>{let u=0;while(!u)u=rand();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rand())};
function load(n){const b=fs.readFileSync("/tmp/gs/"+n+".f32");const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));let i0=0;while(Math.abs(x[i0])<pk*0.03)i0++;return Float32Array.from(x.subarray(Math.max(0,i0-48),i0+sr*5),v=>v/pk)}
const CHORD={Em:["E2","B2","E3","G3","B3","E4"],"D6/9":["Fs2","A2","D3","A3","B3","E4"],open:["E2","A2","D3","G3","B3","E4"]};
const S={};for(const n of new Set(Object.values(CHORD).flat()))S[n]=load(n);
const PAT={1:"D-------",2:"D-D-D-D-",3:"D-DU-UDU"};

/* ---------- the learner ---------- */
const PLAYERS={
 steady:{sd:0.018,drift:0.008,late1:0.02,skip:0,upAmp:[0.45,0.75],upN:[3,4],dnSpan:[0.012,0.022],air:0,sloppyChange:0},
 learner:{sd:0.03,drift:0.02,late1:0.05,skip:0.04,upAmp:[0.3,0.6],upN:[2,4],dnSpan:[0.015,0.03],air:0.05,sloppyChange:0.5},
 beginner:{sd:0.045,drift:0.035,late1:0.09,skip:0.08,upAmp:[0.2,0.5],upN:[2,3],dnSpan:[0.02,0.04],air:0.12,sloppyChange:0.8}};
const between=([a,b])=>a+(b-a)*rand();
/* returns the strums actually played: {t, dir, ideal, cell, bar} (t = when the pick crosses the middle of the strings) */
function perform(P,lvl,bpm,bars,t0){const pat=PAT[lvl],dt=60/bpm/2,out=[];let walk=0;
 for(let b=0;b<bars;b++)for(let c=0;c<8;c++){const sym=pat[c],ideal=t0+(b*8+c)*dt;walk+=rnd()*P.drift*0.3;walk*=0.97;
  if(sym==="-"){/* hitting the strings on the ghost beat */if(rand()<P.air)out.push({t:ideal+walk+rnd()*P.sd,dir:"D",ideal,cell:c,bar:b,air:true,amp:0.5});continue}
  if(rand()<P.skip)continue;let t=ideal+walk+rnd()*P.sd*(sym==="U"?1.2:1);if(c===0&&b>0)t+=P.late1*rand();
  out.push({t,dir:sym,ideal,cell:c,bar:b,amp:sym==="U"?between(P.upAmp):0.8+0.3*rand()})}
 return out}
/* ---------- the sound ---------- */
function render(strums,lvl,secs,o){const x=new Float32Array(Math.round(sr*secs)),voice=new Array(6).fill(null),chordAt=b=>b%2?"D6/9":"Em";
 const P=o.P;
 const play=(si,name,t,amp)=>{const i0=Math.round(t*sr);const pv=voice[si];if(pv){const cut=i0-pv.i0;for(let i=Math.max(0,cut);i<pv.len;i++){const g=Math.min(1,(i-cut)/96);x[pv.i0+i]-=pv.s[i]*pv.amp*g}}
  const s=S[name],len=Math.min(s.length,x.length-i0);for(let i=0;i<len;i++)x[i0+i]+=s[i]*amp;voice[si]={i0,len,s,amp}};
 const pick=(t,amp,dir)=>{/* the pick scraping over the strings: a short bright noise */const i0=Math.round(t*sr),m=Math.round(sr*0.02);let y=0;for(let i=0;i<m;i++){const r=rnd();y=r-0.6*y;x[i0+i]+=y*amp*0.04*Math.exp(-i/(m/3))}};
 strums.forEach(s=>{let ch=chordAt(s.bar);/* lifting the fingers early: the last up-strum before a change rings the open strings */
  if(s.cell===7&&rand()<P.sloppyChange)ch="open";const names=CHORD[ch];let idx=[0,1,2,3,4,5],span;
  if(s.dir==="U"){idx=idx.reverse().slice(0,Math.round(between(P.upN)));span=between([0.006,0.015])}else span=between(P.dnSpan);
  const st=s.t-span/2;idx.forEach((si,j)=>play(si,names[si],st+j*span/Math.max(1,idx.length-1),s.amp*o.gtr/2.4*(0.85+0.3*rand())));pick(st,s.amp*o.gtr,s.dir)});
 return x}
function biq(x,type,fc,Q){const w=2*Math.PI*fc/sr,cs=Math.cos(w),al=Math.sin(w)/(2*Q),a0=1+al;let b0,b1,b2;if(type==="lp"){b0=(1-cs)/2;b1=1-cs;b2=b0}else{b0=(1+cs)/2;b1=-(1+cs);b2=b0}
 const B0=b0/a0,B1=b1/a0,B2=b2/a0,A1=-2*cs/a0,A2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=B0*v+B1*x1+B2*x2-A1*y1-A2*y2;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}}
function reverb(x,mix,rt){const d=[1557,1617,1491,1422].map(v=>Math.round(v*sr/44100)),g=d.map(n=>Math.pow(10,-3*n/sr/rt)),y=new Float32Array(x.length);
 d.forEach((n,k)=>{const b=new Float32Array(n);let p=0,lp=0;for(let i=0;i<x.length;i++){const o=b[p];lp=o*0.7+lp*0.3;b[p]=x[i]+lp*g[k];p=(p+1)%n;y[i]+=o/4}});
 [225,556].forEach(n=>{const b=new Float32Array(n);let p=0;for(let i=0;i<y.length;i++){const o=b[p],v=y[i];b[p]=v+o*0.5;y[i]=o-v*0.5;p=(p+1)%n}});
 for(let i=0;i<x.length;i++)x[i]+=mix*y[i]}
function room(x,o){let pk=0;const n=o.noise;let b0=0,b1=0,b2=0;for(let i=0;i<x.length;i++){const w=rnd();b0=0.99765*b0+w*0.099;b1=0.963*b1+w*0.2965;b2=0.57*b2+w*1.0526;x[i]+=n*(b0+b1+b2+w*0.1848)*0.25+o.hum*Math.sin(2*Math.PI*50*i/sr)}
 if(o.tv){for(let v=0;v<3;v++){let ph=0,f0=120,am=0,tg=0;for(let i=0;i<x.length;i++){if(i%5000===0){tg=rand()<0.6?1:0;f0=100+rand()*160}am+=(tg-am)*0.0006;ph+=2*Math.PI*f0/sr;let s=0;for(let h=1;h<=8;h++)s+=Math.sin(h*ph)/h;x[i]+=o.tv*am*s}}}}
/* the app's metronome click from the phone speaker: the same tone the app makes (engine.js click(), live), driven through a small
   speaker (soft clipping adds harmonics at 3.8 and 5.7 kHz), arriving after the true round trip */
function clicks(x,slots,o){slots.forEach(s=>{/* engine.js click(): 0.35 on 1, 0.22 on the other beats, a faint 0.05 on the off-beats */const lv=s.cell===0?0.35:s.cell%2?0.05:0.22,i0=Math.round((s.t+o.rt)*sr),m=Math.round(sr*0.07);
 for(let i=0;i<m&&i0+i<x.length;i++){const tt=i/sr,env=tt<0.004?tt/0.004:Math.exp(-(tt-0.004)/0.008);x[i0+i]+=o.click*Math.tanh(2.5*lv*env*Math.sin(2*Math.PI*1900*tt))/Math.tanh(2.5*0.35)}})}

/* ---------- run the app's listening over it ---------- */
const FR=[];function detect(x,o){const d=new Det(sr);if(process.env.FMIN)d.fluxMin=+process.env.FMIN;if(process.env.LOWMIN)d.lowMin=+process.env.LOWMIN;if(process.env.FG)d.fluxG=+process.env.FG;d.strum=o.strumLev||0;d.soft=!!o.soft;const on=[],weak=[];FR.length=0;for(let a=0;a+N<=x.length;a+=H){const e=d.push(x.subarray(a,a+N),(a+N/2)/sr);if(process.env.DBG){const h=d.h[d.h.length-1];FR.push({t:h.t,hf:h.hf,top:h.top,nb:h.nb,all:h.all,lev:h.lev,g:d.gate(),sf:h.sf})}if(e)(e.weak?weak:on).push(e)}return{on,weak,amb:d.amb}}
/* the calibration's "strum 4 times at normal volume": what the app would store as strumLev for this player and phone */
function calibrate(o){const st=[1.2,2.4,3.6,4.8].map(t=>({t,dir:"D",bar:0,cell:0,amp:0.8+0.3*rand()}));const x=render(st,1,6.5,o);phone(x,o);
 const d=new Det(sr);d.cal=true;const got=[];for(let a=0;a+N<=x.length;a+=H){const e=d.push(x.subarray(a,a+N),(a+N/2)/sr);if(e)got.push(e)}const lv=got.map(g=>g.lev).sort((a,b)=>a-b);return lv.length?lv[lv.length>>1]:0}
function phone(x,o){reverb(x,o.rev,0.45);room(x,o);biq(x,"hp",o.hp,0.707);biq(x,"hp",o.hp,0.707);for(let i=0;i<x.length;i++)x[i]*=o.gain}

const SCEN={
 "quiet room, phone on the table":{gtr:0.5,rev:0.25,noise:0.0015,hum:0.0003,hp:110,gain:1,click:0.05,rt:0.11,lat:0.11},
 "phone 1 m away (quiet guitar)":{gtr:0.18,rev:0.4,noise:0.0015,hum:0.0003,hp:110,gain:1,click:0.05,rt:0.11,lat:0.11},
 "noisy room (fan, hum)":{gtr:0.5,rev:0.25,noise:0.006,hum:0.002,hp:140,gain:1,click:0.05,rt:0.11,lat:0.11},
 "TV on in the room":{gtr:0.5,rev:0.3,noise:0.002,hum:0.0005,hp:110,gain:1,click:0.05,rt:0.11,lat:0.11,tv:0.01},
 "loud click from the speaker":{gtr:0.5,rev:0.25,noise:0.0015,hum:0.0003,hp:110,gain:1,click:0.25,rt:0.11,lat:0.11},
 "not playing: click + talking only":{gtr:0,rev:0.25,noise:0.002,hum:0.0005,hp:110,gain:1,click:0.25,rt:0.11,lat:0.11,tv:0.02,silent:true},
 "not playing: loud click only":{gtr:0,rev:0.25,noise:0.002,hum:0.0005,hp:110,gain:1,click:0.25,rt:0.11,lat:0.11,silent:true},
 "not playing: TV talking only":{gtr:0,rev:0.25,noise:0.002,hum:0.0005,hp:110,gain:1,click:0,rt:0.11,lat:0.11,tv:0.02,silent:true},
 "delay set 60 ms wrong":{gtr:0.5,rev:0.25,noise:0.0015,hum:0.0003,hp:110,gain:1,click:0.05,rt:0.11,lat:0.05}};
/* used by the browser test (/tmp tools): render one take to a file */
if(require.main!==module){module.exports={PLAYERS,SCEN,PAT,perform,render,clicks,phone,calibrate,SC};return}
const ONLY=process.env.ONLY,V=!!process.env.V;
const TE={},total={},MC={},NC={},SEPU=[],SEPD=[],SEPN=[];
function one(scn,pl,lvl,pct){const o=Object.assign({P:PLAYERS[pl]},SCEN[scn]),bpm=Math.round(122*pct/100),bars=12,dt=60/bpm/2,t0=1.5+8*dt;
 const strumLev=o.silent?0.15:calibrate(o);
 /* he plays with the click he hears (slot + round trip, as the mic sees it); the click itself arrives at the same moment */
 const played=o.silent?[]:perform(o.P,lvl,bpm,bars,t0+o.rt),x=render(played,lvl,t0+bars*8*dt+3,o);
 /* a one-bar count-in (clicks, no playing) like the app's, then the song */
 const slots=[];for(let b=-1;b<bars;b++)for(let c=0;c<8;c++)slots.push({t:t0+(b*8+c)*dt,bar:b,cell:c,sym:PAT[lvl][c],dt});
 clicks(x,slots,o);phone(x,o);
 const {on,weak}=detect(x,{strumLev,soft:false});
 /* the app's mapping and grading (score.js), with the delay the app believes */
 const r=SC.run(slots,on,weak,o.lat,{pats:[PAT[lvl]],consMin:75,tolMax:+(process.env.TOL||0.07),clickSlot:process.env.NOCLICKCAL?null:(x=>x.cell%2===0)});
 /* the truth, judged the same way the app judges (his own pulse, the app's tolerance), from what he really played */
 const truth=SC.truth(slots.filter(x=>x.bar>=0),played,r.tol);
 if(process.env.SEP){const win=(t0,w)=>{let m=0,bg=[];FR.forEach(f=>{if(Math.abs(f.t-t0)<w)m=Math.max(m,f.sf);if(f.t<t0-0.06&&f.t>t0-0.4)bg.push(f.sf)});bg.sort((x,y)=>x-y);return[m,bg[bg.length>>1]||0]};
   slots.forEach(sl=>{const p=played.find(q=>q.bar===sl.bar&&q.cell===sl.cell);const [m,bg]=win(p?p.t:sl.t+o.rt,0.04);(p?(p.dir==="U"?SEPU:SEPD):SEPN).push([m,bg,scn])})}
 if(process.env.TERR){slots.forEach(sl=>{if(sl.sym==="-"||!r.hits.has(sl.t))return;const p=played.find(q=>q.bar===sl.bar&&q.cell===sl.cell&&!q.air);if(!p)return;const ad=r.hits.get(sl.t),td=p.t-o.rt-sl.t;const ev=r.src&&r.src.get(sl.t);(TE[(ev||"?")+sl.sym]=TE[(ev||"?")+sl.sym]||[]).push(ad-td);if(process.env.TERR==2&&ad-td>0.045)console.log("LATE",scn.slice(0,14),pl,lvl,pct,"cell",sl.cell,"err",Math.round(1000*(ad-td)),"truthdev",Math.round(1000*td),ev)})}
 const exp=slots.filter(s=>s.sym!=="-"&&s.bar>=0);let agree=0,falseMiss=0,falseHit=0,wrongTime=0;
 exp.forEach(s=>{if(truth.state.get(s.t)!=="miss"){const kk=`L${lvl} cell ${s.cell}${s.sym}`;NC[kk]=(NC[kk]||0)+1}const a=r.state.get(s.t),b=truth.state.get(s.t);if(a===b)agree++;else if(a==="miss"){falseMiss++;if(process.env.DBG){const p=played.find(q=>q.bar===s.bar&&q.cell===s.cell);const w=FR.filter(f=>Math.abs(f.t-p.t)<0.035);const mx=k=>Math.max(...w.map(f=>f[k])).toFixed(1);console.log("MISS",s.sym,"cell",s.cell,"amp",p.amp.toFixed(2),"hf",mx("hf"),"top",mx("top"),"nb",mx("nb"),"all",mx("all"),"lev",mx("lev"),"gate",w[0].g.toFixed(3))}const kk=`L${lvl} cell ${s.cell}${s.sym}`;MC[kk]=(MC[kk]||0)+1}else if(b==="miss")falseHit++;else wrongTime++});
 const k=`${scn}|${pl}`;const T=total[k]=total[k]||{n:0,agree:0,fm:0,fh:0,wt:0,app:0,tru:0,runs:0};T.n+=exp.length;T.agree+=agree;T.fm+=falseMiss;T.fh+=falseHit;T.wt+=wrongTime;T.app+=r.onTime;T.tru+=truth.onTime;T.runs++;
 if(V)console.log(`   ${scn} | ${pl} | level ${lvl} ${pct}%: app ${r.onTime}% vs truth ${truth.onTime}%  agree ${agree}/${exp.length}  app-missed-but-played ${falseMiss}  app-heard-but-not-played ${falseHit}  timing call wrong ${wrongTime}`)}
for(const scn of Object.keys(SCEN)){if(ONLY&&!scn.includes(ONLY))continue;for(const pl of Object.keys(PLAYERS))for(const [lvl,pct] of [[1,75],[2,65],[3,50],[3,60],[3,80],[3,100]])one(scn,pl,lvl,pct)}
console.log("scenario".padEnd(32),"player".padEnd(9),"strum calls right","  missed but played","heard but not played","timing wrong","  score app vs truth");
let A=0,NN=0;for(const [k,T] of Object.entries(total)){const [s,p]=k.split("|");A+=T.agree;NN+=T.n;
 console.log(s.padEnd(32),p.padEnd(9),(100*T.agree/T.n).toFixed(1).padStart(6)+"%",String(T.fm).padStart(14),String(T.fh).padStart(18),String(T.wt).padStart(14),`   ${Math.round(T.app/T.runs)}% vs ${Math.round(T.tru/T.runs)}%`)}
console.log(`ALL: ${(100*A/NN).toFixed(1)}% of ${NN} strum calls right`);
if(process.env.CELLS)Object.keys(NC).sort().forEach(k=>console.log(k.padEnd(14),"played",String(NC[k]).padStart(5),"app said missed",String(MC[k]||0).padStart(4),(100*(MC[k]||0)/NC[k]).toFixed(1)+"%"));
if(process.env.SEP){const q=(a,p)=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[Math.floor(p*(a.length-1))].toFixed(1):"-"};for(const [n,a] of [["down",SEPD],["up",SEPU],["no strum",SEPN]]){console.log(n.padEnd(9),"n",a.length,"abs: p5",q(a.map(v=>v[0]),0.05),"p25",q(a.map(v=>v[0]),0.25),"med",q(a.map(v=>v[0]),0.5),"p95",q(a.map(v=>v[0]),0.95),"max",q(a.map(v=>v[0]),1),"| minus bg: p1",q(a.map(v=>v[0]-v[1]),0.01),"p5",q(a.map(v=>v[0]-v[1]),0.05),"p95",q(a.map(v=>v[0]-v[1]),0.95),"p99",q(a.map(v=>v[0]-v[1]),0.99),"max",q(a.map(v=>v[0]-v[1]),1))}}
if(process.env.SEP){const scs=[...new Set(SEPN.map(v=>v[2]))];for(const T of [1,1.3,1.6,2,2.5]){let line="T "+T+": ";for(const sc of scs){const u=SEPU.filter(v=>v[2]===sc),n=SEPN.filter(v=>v[2]===sc);line+=`${sc.slice(0,12)} up ${(100*u.filter(v=>v[0]-v[1]>=T).length/u.length).toFixed(0)}% none ${(100*n.filter(v=>v[0]-v[1]>=T).length/n.length).toFixed(1)}% | `}console.log(line)}}
if(process.env.TERR)for(const [k,a] of Object.entries(TE)){a.sort((x,y)=>x-y);const q=p=>(1000*a[Math.floor(p*(a.length-1))]).toFixed(0);console.log("timing error",k,"n",a.length,"p5",q(0.05),"p25",q(0.25),"med",q(0.5),"p75",q(0.75),"p95",q(0.95))}
