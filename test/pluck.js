// Offline test of the kids' pluck detector: real guitar notes (with ringing overlap) must be heard, real speech and noises must not.
globalThis.window=globalThis;window.GLE={};window.isSecureContext=true;require("../live.js");const fs=require("fs");
const {Det,PluckDet,specOf}=window.GLL,sr=48000,N=1024,Hh=256,OPEN=[82.407,110,146.832,195.998,246.942,329.628];
function run(x,cands,opt){const d=new Det(sr);d.soft=true;const pd=new PluckDet(cands,opt),out=[],rej=[];let nextTick=0,cur=0;const jit=+(process.env.JIT||0);
 const spec=(n,tEnd)=>{const end=Math.min(cur,Math.round(tEnd*sr)),s0=end-n*4;if(s0>=0)return specOf(x.subarray(s0,end),sr,n);const z=new Float32Array(n*4);z.set(x.subarray(0,Math.max(0,end)),n*4-Math.max(0,end));return specOf(z,sr,n)};
 for(let a=0;a+N<=x.length;a+=Hh){cur=a+N;const t=cur/sr;const e=d.push(x.subarray(a,a+N),(a+N/2)/sr);if(e)pd.trigger(e.t);if(t>=nextTick){nextTick=t+0.04+Math.random()*jit;const rs=pd.tick(t,spec);rs.forEach(r=>out.push([+t.toFixed(2),r.i,+r.pk.toFixed(2),+r.sus.toFixed(2),+r.ex.toFixed(2)]));if(!rs.length&&pd.lastInfo){const q=pd.lastInfo;rej.push([+t.toFixed(2),q.i,+q.pk.toFixed(2),+q.sus.toFixed(2),+q.ex.toFixed(2),q.nPk])}pd.lastInfo=null}}
 return{out,rej}}
const load=f=>{const b=fs.readFileSync(f);return new Float32Array(b.buffer,b.byteOffset,b.length/4)};
const sets={open:OPEN,cmaj:[261.626,293.665,329.628,349.228,391.995],gset:[195.998,220,246.942,261.626,293.665,329.628]};
const opt=process.env.OPT?JSON.parse(process.env.OPT):{};
for(const arg of process.argv.slice(2)){const [file,set,expect]=arg.split(":");const {out,rej}=run(load(file),sets[set],opt);
 console.log(file.split("/").pop().padEnd(22),set.padEnd(5),"heard",String(out.length).padStart(3),expect?"(expect "+expect+")":"","| explained min",out.length?Math.min(...out.map(o=>o[4])).toFixed(2):"-","med",out.length?out.map(o=>o[4]).sort((a,b)=>a-b)[out.length>>1].toFixed(2):"-","|",out.map(o=>o[0]+"→"+o[1]+"("+o[4]+")").join(" ").slice(0,200));if(process.env.V)console.log("   passed:",JSON.stringify(out).slice(0,600),"\n   rejected:",JSON.stringify(rej).slice(0,900))}
