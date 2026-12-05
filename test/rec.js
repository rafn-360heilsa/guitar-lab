// Runs the strum detector over a real recording (48 kHz float32 mono).
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");const fs=require("fs");
const Det=window.GLL.Det,sr=48000,N=1024,H=256;const b=fs.readFileSync(process.argv[2]);const x=new Float32Array(b.buffer,b.byteOffset,b.length/4);const g=+(process.argv[3]||1);
for(const mode of [{n:"untaught"},{n:"taught 0.3",strum:0.3},{n:"soft",strum:0.3,soft:true}]){
 const d=new Det(sr);d.strum=(mode.strum||0);d.soft=!!mode.soft;const got=[],weak=[];for(let a=0;a+N<=x.length;a+=H){const fr=g===1?x.subarray(a,a+N):Float32Array.from(x.subarray(a,a+N),v=>v*g);const e=d.push(fr,(a+N/2)/sr);if(e)(e.weak?weak:got).push(e)}
 console.log(mode.n.padEnd(12),"strong",got.length,"weak",weak.length,"amb",d.amb.toFixed(4),"gate",d.gate().toFixed(3));
 console.log("  ",got.map(o=>o.t.toFixed(2)+"("+o.lev.toFixed(2)+","+Math.round(o.hf)+")").join(" "));if(weak.length)console.log("   weak:",weak.map(o=>o.t.toFixed(2)+"("+o.lev.toFixed(3)+")").join(" "))}
