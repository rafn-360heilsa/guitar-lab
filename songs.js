/* Guitar lab songs: read a pasted chord sheet, line it up with the song map, and build the bar-by-bar timeline
   that the play-along walks through. Pure functions (no DOM), shared by the grown-up app and tested in node. */
(function(root){
const NOTES=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"],PC={C:0,"B#":0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,Fb:4,F:5,"E#":5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11,Cb:11,H:11};
/* one chord token as chord sites write it: Am, D6/9, F#m7b5, Cadd9, Dsus4, G/B, A7sus4, Bbmaj7, Asus2, E5, C(add9) */
const CHORD=/^\(?([A-H][#b♯♭]?)((?:maj|min|m|M|dim|aug|sus|add|\+|°|ø|-)?(?:\d+)?(?:\/\d+)?(?:(?:sus|add|maj|b|#|-)?\d+)*(?:\(?(?:add|sus|b|#)?\d+\)?)?)(?:\/([A-H][#b♯♭]?))?\)?\*?$/;
const DECOR=/^(?:\(?[x×]\s?\d+\)?|\(?\d+\s?[x×]\)?|\|+:?|:?\|+|-+|\/+|\.{2,}|%|\(|\)|N\.?C\.?|\*+|riff\d*|\(riff\)|→|>)$/i;
const KINDS=[["pre","pre-?chorus|pre|build-?up|lift"],["chorus","chorus|refrain|hook"],["verse","verse|vers"],["bridge","bridge|middle\\s*8|middle eight"],["intro","intro"],["outro","outro|ending|coda|end"],["solo","solo|instrumental|interlude|break|riff"]];
const kindOf=lbl=>{const t=String(lbl||"").toLowerCase();for(const [k,re] of KINDS)if(new RegExp("\\b(?:"+re+")\\b").test(t))return k;return null};
const isChord=t=>CHORD.test(t.replace(/[♯]/g,"#").replace(/[♭]/g,"b"));
const LABEL=/^\s*\(?\s*(intro|outro|verse|chorus|refrain|pre-?chorus|bridge|solo|instrumental|interlude|break|ending|coda|riff|hook|middle\s*8)\s*\d*\s*\)?\s*[:.-]?\s*/i;

function clean(txt){return String(txt||"").replace(/\r\n?/g,"\n").replace(/[   ]/g," ").replace(/\t/g,"    ").replace(/[​‎‏﻿]/g,"")
 .replace(/\[\/?tab\]/gi,"").replace(/\[ch\](.*?)\[\/ch\]/gi,"$1").replace(/[‘’]/g,"'")}
/* "Intro: Em  D6/9  x2" -> {label:"Intro", rest:"Em  D6/9  x2"} */
function splitLabel(line){const m=LABEL.exec(line);if(!m)return null;return{label:m[1],kind:kindOf(m[1]),rest:line.slice(m[0].length),pad:m[0].length}}
function chordTokens(line){const out=[];const re=/\S+/g;let m;while((m=re.exec(line)))out.push({t:m[0],col:m.index});return out}
/* A chord line: every token is a chord or decoration (x2, |, -), and at least one is a chord. */
function asChordLine(line,off){const toks=chordTokens(line);if(!toks.length)return null;let n=0,mult=1;
 for(const k of toks){const t=k.t.replace(/[,;]$/,"");if(isChord(t)){n++;continue}if(DECOR.test(t)){const x=/(\d+)/.exec(t);if(/[x×]/i.test(t)&&x)mult=Math.min(8,+x[1]);continue}return null}
 if(!n)return null;return{chords:toks.filter(k=>isChord(k.t.replace(/[,;]$/,""))).map(k=>({c:k.t.replace(/[,;()*]/g,""),col:k.col+(off||0)})),mult}}
const HEAD=/^\s*[\[{(]\s*([^\]})]{1,40}?)\s*[\]})]\s*:?\s*$/;
function header(line){const m=HEAD.exec(line);if(m&&!isChord(m[1].trim()))return m[1].trim();const s=splitLabel(line);if(s&&!s.rest.trim())return s.label;const p=/^\s*([A-Za-z][A-Za-z -]{1,24}\d*)\s*:\s*$/.exec(line);return p?p[1].trim():null}
/* inline chords: "[Em]On the first part of the [D6/9]journey" (ChordPro) */
function inline(line){if(!/\[[A-H][^\]\s]{0,9}\]/.test(line))return null;const chords=[];let words="";const re=/\[([^\]\s]{1,10})\]/g;let last=0,m;
 while((m=re.exec(line))){if(!isChord(m[1]))continue;words+=line.slice(last,m.index);chords.push({c:m[1],col:words.length});last=m.index+m[0].length}
 if(!chords.length)return null;words+=line.slice(last);return{chords,words:words.replace(/\s+$/,"")}}

/* Parse a pasted sheet into blocks of lines. Each line: chords (with the column where each sits over the words), the words, and a repeat count. */
function parseSheet(txt){const lines=clean(txt).split("\n");const blocks=[];let cur=null;const nb=(label)=>{cur={label:label||"",kind:kindOf(label),lines:[]};blocks.push(cur);return cur};
 let pendingChords=null,blank=0;
 const flush=()=>{if(pendingChords){(cur||nb("")).lines.push({chords:pendingChords.chords,words:"",mult:pendingChords.mult});pendingChords=null}};
 for(let i=0;i<lines.length;i++){const raw=lines[i].replace(/\s+$/,"");
  if(!raw.trim()){flush();blank++;continue}
  const h=header(raw);if(h){flush();nb(h);blank=0;continue}
  const lab=splitLabel(raw);if(lab&&lab.rest.trim()){const cl=asChordLine(lab.rest,lab.pad);if(cl){flush();nb(lab.label);pendingChords=cl;blank=0;continue}}
  const cl=asChordLine(raw);
  if(cl){flush();if(blank&&cur&&cur.lines.length&&!cur.label)nb("");pendingChords=cl;blank=0;continue}
  const il=inline(raw);
  if(blank&&cur&&cur.lines.length){nb("")}blank=0;
  if(il){flush();(cur||nb("")).lines.push({chords:il.chords,words:il.words,mult:1});continue}
  if(/^\s*(?:capo|tuning|key|tempo|bpm|chords?|strumming|tabbed by|transcribed|author|difficulty)\b.*$/i.test(raw)&&!pendingChords)continue;
  const words=raw;(cur||nb("")).lines.push({chords:pendingChords?pendingChords.chords:[],words,mult:1});pendingChords=null}
 flush();
 const out=blocks.filter(b=>b.lines.length||b.kind);
 const all=out.flatMap(b=>b.lines.flatMap(l=>l.chords.map(c=>c.c)));
 return{blocks:out,chords:[...new Set(all)],words:out.reduce((n,b)=>n+b.lines.filter(l=>l.words.trim()).length,0)}}

/* ---------- chord names: map what the sheet says onto the shapes this song uses ---------- */
function rootOf(c){const m=/^\(?([A-H][#b♯♭]?)(.*)$/.exec(String(c).replace(/[♯]/g,"#").replace(/[♭]/g,"b"));if(!m)return null;const pc=PC[m[1]];if(pc==null)return null;const q=m[2].replace(/\/[A-H].*$/,"");return{pc,minor:/^(m(?!aj)|min|-(?!\d))/.test(q),q}}
function shift(c,n){const r=rootOf(c);if(!r)return c;const m=/^\(?([A-H][#b♯♭]?)(.*)$/.exec(c);let rest=m[2].replace(/\/([A-H][#b♯♭]?)/,(x,b)=>"/"+NOTES[((PC[b.replace("♯","#").replace("♭","b")]??0)+n+120)%12]);return NOTES[(r.pc+n+120)%12]+rest}
const bare=n=>n.replace(/\s*\(.*\)$/,"");
function normChord(c,songChords){if(songChords.includes(c))return c;const nb=c.replace(/\/[A-H][#b♯♭]?$/,"");
 for(const s of songChords)if(bare(s)===c||bare(s)===nb)return s;
 const r=rootOf(c);if(!r)return null;
 /* same root and the same major/minor colour: Cadd9 -> C, Fmaj7 -> F (mini), Em -> Em7, D -> D6/9 */
 const same=songChords.filter(s=>{const q=rootOf(s);return q&&q.pc===r.pc&&q.minor===r.minor});
 if(same.length){const exact=same.find(s=>rootOf(s).q===r.q);return exact||same.sort((a,b)=>bare(a).length-bare(b).length)[0]}
 return null}
/* Find how far the sheet is transposed from the song's shapes (a sheet written without capo, or in another key). */
function fitKey(chords,songChords){let best={n:0,hit:-1};for(let n=0;n<12;n++){let hit=0;chords.forEach(c=>{if(normChord(n?shift(c,n):c,songChords))hit++});if(hit>best.hit+(n?0:-0.5))best={n,hit}}
 const base=chords.filter(c=>normChord(c,songChords)).length;if(best.n&&best.hit<=base)best={n:0,hit:base};return{shift:best.n,hit:best.hit,of:chords.length}}

/* ---------- the timeline ---------- */
const secOf=(song,name)=>song.secs.find(x=>x.n===name);
const bplAt=(sec,li)=>Array.isArray(sec.bpl)?sec.bpl[li%sec.bpl.length]:(sec.bpl||4);
/* Which song section does a sheet block belong to? By its label first, then by the chords it uses. */
function matchSec(song,block,used){const k=block.kind,cs=block.lines.flatMap(l=>l.chords.map(c=>c.n)).filter(Boolean);
 if(k){const hit=song.secs.find(x=>kindOf(x.n)===k);if(hit)return hit;if(k==="bridge"||k==="pre"){}}
 if(cs.length){let best=null,bs=-1;song.secs.forEach(x=>{const set=new Set(x.bars.flat());let sc=cs.filter(c=>set.has(c)).length/cs.length;
   /* order matters: does the block start where the cycle starts? */
   if(x.bars[0].includes(cs[0]))sc+=0.3;if(x.inst&&block.lines.some(l=>l.words.trim()))sc-=0.5;if(sc>bs){bs=sc;best=x}});return best}
 if(k==="intro"||k==="outro"||k==="solo")return song.secs.find(x=>x.inst)||song.secs[0];
 const vs=song.secs.filter(x=>!x.inst);return vs[used%Math.max(1,vs.length)]||song.secs[0]}

/* Build the play-along: a list of bars, the sections they belong to, and lyric lines with chord anchors.
   With no sheet the song map (form) is used. With a sheet, the sheet decides how many lines each part has,
   and each line takes as many bars of the section's chord cycle as its chords need. */
function buildTimeline(song,sheet){const bars=[],secs=[],lines=[];
 const pushSec=(name,sec)=>{secs.push({n:name,sec:sec.n,start:bars.length,end:bars.length,inst:!!sec.inst})};
 const addBar=(sec,cyc)=>{bars.push({chords:sec.bars[cyc%sec.bars.length].slice(),sec:secs.length-1,line:null});secs[secs.length-1].end=bars.length};
 if(!sheet||!sheet.blocks||!sheet.blocks.length||song.inst){
  song.form.forEach(nm=>{const sec=secOf(song,nm);if(!sec)return;pushSec(nm,sec);for(let i=0;i<sec.len;i++)addBar(sec,i)});return{bars,secs,lines,fromSheet:false}}
 const key=sheet.key||{shift:0};let used=0;
 sheet.blocks.forEach(bl=>bl.lines.forEach(l=>l.chords.forEach(c=>{c.n=normChord(key.shift?shift(c.c,key.shift):c.c,song.chords)})));
 sheet.blocks.forEach(bl=>{const sec=matchSec(song,bl,used);if(!sec)return;if(!sec.inst)used++;
  pushSec(bl.label?bl.label.replace(/\s+/g," ").replace(/^./,c=>c.toUpperCase()):sec.n,sec);
  const L=sec.bars.length,cut=[0];/* line boundaries inside the cycle */
  if(Array.isArray(sec.bpl)){let x=0;for(let i=0;x<L;i++){x+=sec.bpl[i%sec.bpl.length];cut.push(x%L)}}else for(let x=sec.bpl||4;x<L;x+=sec.bpl||4)cut.push(x);
  const atCut=c=>cut.includes(((c%L)+L)%L);
  if(!bl.lines.some(l=>l.chords.some(c=>c.n)||l.words.trim())){for(let i=0;i<sec.len;i++)addBar(sec,i);return}
  let cyc=0,pos=0,li=0;/* cyc: the bar we're in (not yet written); pos: next free chord slot in it */
  const flushBar=()=>{if(pos>0){addBar(sec,cyc);cyc++;pos=0}};
  /* a chord at (bar cyc+k, slot j): k bars ahead, the first slot not used yet */
  const find=(name,first)=>{if(first)for(let k=0;k<=L;k++){if(k===0&&pos>0)continue;if(!atCut(cyc+k))continue;if(sec.bars[(cyc+k)%L][0]===name)return[k,0]}
   for(let k=0;k<=L;k++){const b=sec.bars[(cyc+k)%L];for(let j=k===0?pos:0;j<b.length;j++)if(b[j]===name)return[k,j]}return null};
  bl.lines.forEach(ln=>{const reps=ln.words.trim()?1:Math.max(1,ln.mult||1);
   for(let r=0;r<reps;r++){const rec={words:ln.words,chunks:[],sec:secs.length-1,start:-1};let any=false;
    ln.chords.forEach(ch=>{if(!ch.n)return;const f=find(ch.n,!any);if(!f)return;const [k,j]=f;
     for(let i=0;i<k;i++){addBar(sec,cyc);cyc++;pos=0}if(!any)rec.start=bars.length;rec.chunks.push({chord:ch.n,raw:ch.c,col:Math.min(ch.col,rec.words.length),bar:bars.length,frac:j/sec.bars[cyc%L].length});pos=j+1;any=true});
    if(!any){/* words we couldn't tie to a chord: give the line its usual length */flushBar();
     const n=Array.isArray(sec.bpl)?sec.bpl[li%sec.bpl.length]:(sec.bpl||4);rec.start=bars.length;for(let i=0;i<n;i++){addBar(sec,cyc);cyc++}}
    if(rec.words.trim())lines.push(rec);li++}});
  /* finish: the bar we're in, then any bars that keep holding the same chord (Am Am, C C) */
  if(pos>0){flushBar();while(cyc%L!==0){const pb=sec.bars[(cyc-1)%L],nb=sec.bars[cyc%L];if(nb.length===1&&nb[0]===pb[pb.length-1]){addBar(sec,cyc);cyc++}else break}}
 });
 /* each lyric line runs until the next one starts, or its part ends */
 lines.forEach((l,i)=>{const sEnd=secs[l.sec].end,nx=lines[i+1];l.end=nx&&nx.sec===l.sec?nx.start:sEnd;for(let b=l.start;b<l.end;b++)if(bars[b])bars[b].line=i});
 return{bars,secs,lines,fromSheet:true}}

/* Lyrics with no chords and no headers: blocks are split on blank lines and laid over the song's sung parts in order. */
function prepare(song,txt){const sh=parseSheet(txt);const sc=[...new Set(sh.chords)];sh.key=fitKey(sc,song.chords);
 const mapped=sc.filter(c=>normChord(sh.key.shift?shift(c,sh.key.shift):c,song.chords));sh.unknown=sc.filter(c=>!mapped.includes(c));
 if(!sc.length){/* words only: give unlabeled blocks the song's sung parts in order */const sung=song.form.filter(n=>!(secOf(song,n)||{}).inst);let i=0;
  sh.blocks.forEach(b=>{if(!b.kind&&b.lines.length){const nm=sung[i++%Math.max(1,sung.length)];if(nm){b.kind=kindOf(nm);b.label=b.label||nm}}})}
 /* the song's instrumental intro if the sheet starts straight with words */
 const first=sh.blocks[0];const intro=song.secs.find(x=>x.inst&&song.form[0]===x.n);
 if(intro&&first&&first.kind!=="intro"&&first.lines.some(l=>l.words.trim()))sh.blocks.unshift({label:intro.n,kind:kindOf(intro.n)||"intro",lines:[]});
 return sh}
function summary(song,sh,tl){const by={};tl.secs.forEach(s=>{const k=s.n.replace(/\s*\d+$/,"");by[k]=(by[k]||0)+1});
 return{parts:Object.entries(by).map(([k,n])=>n>1?`${n} × ${k}`:k).join(", "),lines:tl.lines.length,bars:tl.bars.length,chords:[...new Set(tl.bars.flatMap(b=>b.chords))],unknown:sh.unknown||[],shift:sh.key?sh.key.shift:0,sheetChords:sh.chords}}

root.GLS={parseSheet,normChord,fitKey,shift,buildTimeline,prepare,summary,kindOf,isChord,clean};
})(typeof window!=="undefined"?window:globalThis);
