// Offline strum-detector test built from real recorded acoustic-guitar notes.
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");const fs=require("fs");
const Det=window.GLL.Det,sr=48000,N=1024,H=256;
function rnd(){let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*Math.random())}
const S={};for(const n of ["E2","A2","D3","G3","B3","E4","Fs2","A3","D4","Fs4","G2","B2","C3","E3","C4"]){const b=fs.readFileSync("/tmp/gs/"+n+".f32");let x=new Float32Array(b.buffer,b.byteOffset,b.length/4);let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));let i0=0;while(Math.abs(x[i0])<pk*0.05)i0++;i0=Math.max(0,i0-96);S[n]=Float32Array.from(x.subarray(i0,i0+sr*4),v=>v/pk)}
const CH={Em:["E2","B2","E3","G3","B3","E4"],D69:["Fs2","A2","D3","A3","B3","E4"],D:[null,null,"D3","A3","D4","Fs4"],C:[null,"C3","E3","G3","C4","E4"]};
function scene(o){const secs=o.secs||24,x=new Float32Array(sr*secs),truth=[];{let y=0;for(let i=0;i<x.length;i++){const r=rnd()*o.noise;if(o.pink){y+=0.06*(r*5-y);x[i]=y+r*0.15}else x[i]=r}}
 const voice=new Array(6).fill(null);const play=(si,name,t0,amp)=>{const i0=Math.floor(t0*sr);const pv=voice[si];if(pv){const cut=i0-pv.i0;for(let i=cut;i<pv.len;i++){const g=i-cut<240?1-(i-cut)/240:0;x[pv.i0+i]-=pv.s[i]*pv.amp*(1-g)}}
  const s=S[name];const len=Math.min(s.length,x.length-i0);for(let i=0;i<len;i++)x[i0+i]+=s[i]*amp;voice[si]={i0,len,s,amp}};
 const dt=60/o.bpm/2;let t=1,c=0,b=0;const seq=o.seq||["Em","D69"];
 while(t<secs-3){const sym=o.pat[c],jit=(Math.random()*2-1)*(o.jit||0.01);
  if(o.click){const i0=Math.floor(t*sr);for(let i=0;i<sr*0.05;i++)x[i0+i]+=o.click*Math.sin(2*Math.PI*1900*i/sr)*Math.min(1,i/(sr*0.004))*Math.exp(-i/(sr*0.012))}
  if(sym!=="-"){const tt=t+jit;truth.push(tt);let idx=[0,1,2,3,4,5].filter(i=>CH[seq[b%seq.length]][i]);if(sym==="U")idx=idx.reverse().slice(0,o.upN||4);const a=o.amp*(sym==="U"?o.up:1)*(0.85+Math.random()*0.3);idx.forEach((si,j)=>play(si,CH[seq[b%seq.length]][si],tt+j*(sym==="U"?0.005:0.009),a/2.2))}
  t+=dt;c=(c+1)%o.pat.length;if(!c)b++}
 (o.junk||[]).forEach(([t0,dur,amp,lp])=>{const i0=Math.floor(t0*sr),m=Math.floor(dur*sr);let y=0;for(let i=0;i<m;i++){const r=rnd()*amp*Math.exp(-i/(m/4));y=lp?y+0.08*(r*6-y):r;x[i0+i]+=y}});return{x,truth}}
function run(name,o){const {x,truth}=scene(o);const d=new Det(sr);d.strum=o.strum||0;if(process.env.THR)d.thr=+process.env.THR;if(process.env.TOP)d.topMin=+process.env.TOP;if(process.env.EPS)d.epsK=+process.env.EPS;const got=[],weak=[];for(let a=0;a+N<=x.length;a+=H){const e=d.push(x.subarray(a,a+N),(a+N/2)/sr);if(e)(e.weak?weak:got).push(e)}
 let hit=0;const used=new Set(),errs=[];truth.forEach(t=>{let k=-1,bd=0.06;got.forEach((g,i)=>{if(!used.has(i)&&Math.abs(g.t-t)<bd){bd=Math.abs(g.t-t);k=i}});if(k>=0){hit++;used.add(k);errs.push(got[k].t-t)}});
 errs.sort((a,b)=>a-b);const med=errs[errs.length>>1]||0,sd=Math.sqrt(errs.reduce((s,e)=>s+(e-med)**2,0)/(errs.length||1));const levs=got.map(g=>g.lev).sort((a,b)=>a-b);
 if(process.env.SUM){process.stdout.write(`${hit}/${truth.length}+${got.length-hit}  `);return}
 console.log(name.padEnd(36),"truth",String(truth.length).padStart(3),"hit",String(hit).padStart(3),"false",String(got.length-hit).padStart(3),"| offset",(med*1000).toFixed(0).padStart(3)+"ms","jitter",(sd*1000).toFixed(0).padStart(2)+"ms","| medLev",(levs[levs.length>>1]||0).toFixed(3),"| weak: rescued",truth.filter(t=>!got.some(g=>Math.abs(g.t-t)<0.06)&&weak.some(g=>Math.abs(g.t-t)<0.06)).length,"stray",weak.filter(g=>!truth.some(t=>Math.abs(g.t-t)<0.06)).length);
 if(process.argv[2]==="v"){console.log("  missed:",truth.filter(t=>!got.some(g=>Math.abs(g.t-t)<0.06)).map(t=>t.toFixed(2)).join(" "));console.log("  false:",got.filter((g,i)=>!used.has(i)).map(g=>g.t.toFixed(2)+"("+g.lev.toFixed(2)+")").join(" "))}}
if(process.env.DBG){const {x,truth}=scene(Object.assign({noise:0.002,bpm:+process.env.DBG,pat:process.env.PAT||"D-DU-UDU",amp:0.3,up:0.6,secs:10},JSON.parse(process.env.O||"{}")));const d=new Det(sr);d.thr=0.01;d.topMin=0.01;
 for(let a=0;a+N<=x.length;a+=H){const e=d.push(x.subarray(a,a+N),(a+N/2)/sr);if(e){const near=truth.reduce((b,t)=>Math.abs(t-e.t)<Math.abs(b-e.t)?t:b,99);const dt=e.t-near;const L=d.h.length,hh=d.h[L-5],r1=d.h[L-8].e,r2=d.h[L-9].e;
  const rises=[...hh.e].map((v,b)=>(10*Math.log10((v+1e-9)/(Math.max(r1[b],r2[b])+1e-9))).toFixed(0).padStart(3));
  console.log(Math.abs(dt)<0.06?"TRUE ":"FALSE",e.t.toFixed(3),"dt",(dt*1000).toFixed(0).padStart(5),"str",e.s.toFixed(1).padStart(5),"nb",hh.nb,"rises",rises.join(","),"lev",e.lev.toFixed(2))}}
 console.log("truth",truth.map(t=>t.toFixed(2)).join(" "));process.exit(0)}
const J=n=>[...Array(n)].map((_,i)=>[1+i*0.45,i%3?0.03:0.2,i%3?0.03:0.02,i%3===0]);
run("folk 70, quiet room",{noise:0.002,bpm:70,pat:"D-DU-UDU",amp:0.3,up:0.6});
run("folk 100",{noise:0.002,bpm:100,pat:"D-DU-UDU",amp:0.3,up:0.6});
run("folk 122 (Horse tempo)",{noise:0.002,bpm:122,pat:"D-DU-UDU",amp:0.3,up:0.6});
run("pendulum 90, soft ups",{noise:0.002,bpm:90,pat:"DUDUDUDU",amp:0.3,up:0.45,upN:3});
run("four downs 80, D and C",{noise:0.002,bpm:80,pat:"D-D-D-D-",amp:0.3,up:0.6,seq:["D","C"]});
run("folk 90 + speaker click",{noise:0.003,bpm:90,pat:"D-DU-UDU",amp:0.3,up:0.6,click:0.12});
run("click only, no playing",{noise:0.003,bpm:90,pat:"--------",amp:0,up:0,click:0.12});
run("noisy room (rumble), folk 90",{pink:1,noise:0.006,bpm:90,pat:"D-DU-UDU",amp:0.3,up:0.6});
run("hissy room 0.012, folk 90",{noise:0.012,bpm:90,pat:"D-DU-UDU",amp:0.3,up:0.6});
run("soft player (untaught)",{noise:0.003,bpm:90,pat:"D-DU-UDU",amp:0.08,up:0.6});
run("soft player (taught 0.05)",{noise:0.003,bpm:90,pat:"D-DU-UDU",amp:0.08,up:0.6,strum:0.05});
run("taps+talk only (untaught)",{noise:0.003,bpm:60,pat:"--------",amp:0,up:0,junk:J(40)});
run("taps+talk only (taught 0.2)",{noise:0.003,bpm:60,pat:"--------",amp:0,up:0,strum:0.2,junk:J(40)});
run("whole notes 60 (long ring)",{noise:0.002,bpm:60,pat:"D-------",amp:0.3,up:0.6});
