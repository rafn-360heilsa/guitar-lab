/* Musicianship: the things a game score doesn't teach.
   1. Memory: each song is learned in four steps, from the full lane to a dark screen, and counts as "by heart" only when he
      plays it from memory again on a later day. The mic checks the chords he plays, not just the timing. Spaced re-checks keep it.
   2. Chord changes explained: which fingers stay (anchors), which slide along a string (guides), which step one string over,
      worked out from the fingerings, with a picture.
   3. A short "why" for each song and part: the chords as numbers in the key, and what the part asks of you.
   4. Jam: a band that loops any progression, with notes that fit, and no score at all.
   The pure parts (theory, finger analysis, chord-sequence matching, the memory schedule) run in node for tests. */
(function(root){
const GL=root.GL;

/* ---------- theory ---------- */
const PC={C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11};
const bare=c=>String(c).replace(/\s*\(.*\)$/,"");
function parse(ch){const m=/^([A-G][#b]?)(.*)$/.exec(bare(ch));if(!m)return null;const q=m[2];return{root:PC[m[1]],minor:/^m(?!aj)/.test(q),q:q.replace(/^m(?!aj)/,"")}}
const ROM=["I","♭II","II","♭III","III","IV","♯IV","V","♭VI","VI","♭VII","VII"];
/* a chord as a number in the key: G in C is V, Am in C is vi, G in Am is ♭VII */
function numeral(ch,key){const p=parse(ch),k=parse(key);if(!p||!k)return"?";let r=ROM[(p.root-k.root+12)%12];if(p.minor)r=r.toLowerCase();
 const q=p.q==="7"?"7":p.q==="sus4"?"sus4":p.q==="add9"?"add9":p.q==="6/9"?"6/9":"";return r+q}
const prog=(chords,key)=>chords.map(c=>numeral(c,key)).join("–");

/* Per song: the key the shapes are in, and the one thing worth knowing about why it sounds the way it does.
   Part notes only where a part asks for something different. */
const WHY={
 horse:{key:"Em",t:"Two chords, and the two thinnest strings stay open in both. Those open strings ring through every change like a drone, which is why the song feels hypnotic. Your fingers only move the low notes."},
 time:{key:"Am",t:"Am–Em–G–D is i–v–♭VII–IV in A minor. The D is major where you'd expect D minor, and that one note (F♯) gives the piece its hopeful lift. The chords never change: Zimmer builds it by getting louder and fuller. So the skill here is dynamics.",
  parts:{"Quiet start":"One soft strum per bar. Let every chord ring all the way.","Build":"Add the downs but stay quiet. You're adding notes, not volume.","Full":"Medium strength, every strum even.","Peak":"Your biggest sound. Hit all six strings, and stay exactly in time.","Fade out":"Come back down to one soft strum per bar and let the last Am ring out."}},
 freefall:{key:"D",t:"D–Dsus4–D–A is I–I(sus)–I–V. Dsus4 isn't really a new chord: it's D with the pinky added, a decoration that makes D move. The A at the end of each line pulls you back home to D. With capo 3 it sounds in F, like the record."},
 heaven:{key:"G",t:"Two halves that start the same: G–D–Am (I–V–ii) ends on a minor chord, like a question. G–D–C (I–V–IV) ends on a warm major chord, like an answer. Same opening, two endings: that's the whole song."},
 badmoon:{key:"D",t:"D–A–G–D is I–V–IV–I, the most common move in rock. In the verse, A and G share bar 2, two beats each. The chorus opens on G (IV), which is the lift you hear.",parts:{"Verse":"A and G share bar 2: change on beat 3, fast and clean."}},
 standby:{key:"G",t:"G–Em–C–D is I–vi–IV–V, the 1950s progression. G and Em share two of their three notes (G and B), which is why that change sounds so smooth. The bass line is the famous part; the chords follow it."},
 letitbe:{key:"C",t:"C–G–Am–F is I–V–vi–IV, the most used progression in pop. Each line ends F–C (IV–I), the 'amen' sound from church music. The chorus starts on Am: same chords, a sadder starting point."},
 wish:{key:"G",t:"C–D–Am–G is IV–V–ii–I in G. Each phrase starts away from home and only lands on G at the very end, which gives the song its searching feel. Every chord lasts two bars, so you have time to change."},
 halle:{key:"C",t:"The verse walks I, vi, IV, V the way the lyrics describe it: the fourth (F), the fifth (G), a minor chord falling and a major chord lifting. E7 is the surprise: it's borrowed from A minor and pulls hard into Am. Count six in every bar."},
 wonder:{key:"Em",t:"Ring and pinky stay on the 3rd fret of the two thinnest strings in every chord. So every chord shares the same two top notes, D and G, and only the bass moves. That drone is the sound of the song, and it's why the changes feel easy once the anchor is set."}
};
const PARTNOTE={Intro:"Sets the groove. Count yourself in and land the first chord on beat 1.",Verse:"The singing part: keep the strum light so the words sit on top.",Chorus:"The big part: same chords or close, dig in a little more.",
 "Pre-chorus":"Builds tension toward the chorus: let it grow.",Solo:"No singing: you are the band. Keep the strum steady.",Instrumental:"No singing: you are the band. Keep the strum steady.",Outro:"Ends the song: land the last chord on beat 1 and let it ring."};
function partWhy(s,secName,chords){const w=WHY[s.id]||{},key=w.key||s.chords[0];const own=w.parts&&w.parts[secName];const base=secName.replace(/\s*\d+$/,"");
 const uniq=[];chords.forEach(c=>{if(uniq[uniq.length-1]!==c)uniq.push(c)});
 /* the shortest cycle that repeats through the part: G–Em–C–D rather than the same four chords twice */
 let per=uniq.length;for(let k=1;k<uniq.length;k++){if(uniq.every((c,i)=>c===uniq[i%k])){per=k;break}}const loop=uniq.slice(0,Math.min(per,8));
 return{prog:loop.join("–"),nums:prog(loop,key),note:own||PARTNOTE[base]||""}}

/* ---------- chord changes: which fingers stay, slide, step, move ----------
   Strings 0..5 = low E..high E. A finger at [string,fret]. "F (mini)" uses one finger across two strings (a small barre). */
const SN=["low E","A","D","G","B","high E"];
const FN={1:"index",2:"middle",3:"ring",4:"pinky"};
const ord=n=>n+(n===1?"st":n===2?"nd":n===3?"rd":"th");
function fingers(name){const F=GL.CH[name];const m={};if(!F)return m;F.forEach(([fr,fi],s)=>{if(fr>0&&fi){(m[fi]=m[fi]||[]).push([s,fr])}});return m}
const openSet=name=>{const F=GL.CH[name]||[];return F.map(([fr],s)=>fr===0?s:-1).filter(s=>s>=0)};
function trans(a,b){const A=fingers(a),B=fingers(b),list=[];
 for(const fi of [1,2,3,4]){const pa=A[fi]&&A[fi][0],pb=B[fi]&&B[fi][0];if(!pa&&!pb)continue;
  let k;if(pa&&pb){if(pa[0]===pb[0]&&pa[1]===pb[1])k="stay";else if(pa[0]===pb[0])k="slide";else if(pa[1]===pb[1]&&Math.abs(pa[0]-pb[0])===1)k="step";else k="move"}else k=pa?"lift":"place";
  list.push({fi,k,from:pa||null,to:pb||null,barreA:!!(A[fi]&&A[fi].length>1),barreB:!!(B[fi]&&B[fi].length>1)})}
 /* fingers that travel together, keeping their shape: same string jump and same frets */
 const mv=list.filter(x=>x.k==="move"||x.k==="step");let block=null;
 if(mv.length>=2){const ds=mv[0].to[0]-mv[0].from[0];if(ds!==0&&mv.every(x=>x.to[0]-x.from[0]===ds&&x.to[1]===x.from[1]))block={fis:mv.map(x=>x.fi),ds}}
 const open=openSet(a).filter(s=>openSet(b).includes(s));
 const stay=list.filter(x=>x.k==="stay").length,move=list.filter(x=>x.k==="move"||x.k==="place").length;
 /* lead with the finger on the bass string he hits first: the lowest string pressed in the new chord */
 const goers=list.filter(x=>x.to&&x.k!=="stay"),lead=goers.slice().sort((x,y)=>x.to[0]-y.to[0])[0];
 return{a,b,list,block,open,lead:lead&&goers.length>1?lead.fi:null,ease:stay*2+list.filter(x=>x.k==="slide"||x.k==="step").length-move}}
function where(p){return`${SN[p[0]]} string, ${ord(p[1])} fret`}
function transLines(t){const out=[];const blockF=t.block?t.block.fis:[];
 t.list.forEach(x=>{const f=`${FN[x.fi]} (${x.fi})`;
  if(x.k==="stay")out.push({k:"stay",fi:x.fi,t:`Your ${f} stays on the ${where(x.to)}. Keep it pressed: it's your anchor, and the other fingers find their place around it.`});
  else if(x.k==="slide")out.push({k:"slide",fi:x.fi,t:`Your ${f} slides along the ${SN[x.to[0]]} string from the ${ord(x.from[1])} to the ${ord(x.to[1])} fret. Don't lift it: ease the pressure and glide. It guides your hand.`});
  else if(x.k==="step")out.push({k:"step",fi:x.fi,t:`Your ${f} stays at the ${ord(x.to[1])} fret and just steps one string ${x.to[0]>x.from[0]?"thinner":"thicker"}, to the ${SN[x.to[0]]} string.`});
  else if(x.k==="move"&&!blockF.includes(x.fi))out.push({k:"move",fi:x.fi,t:`Your ${f} moves from the ${where(x.from)} to the ${where(x.to)}.`});
  else if(x.k==="lift")out.push({k:"lift",fi:x.fi,t:`Your ${f} comes off.`});
  else if(x.k==="place")out.push({k:"move",fi:x.fi,t:`Your ${f} goes on the ${where(x.to)}.`})});
 if(t.block){const n=Math.abs(t.block.ds);out.push({k:"block",fi:t.block.fis[0],t:`Your ${t.block.fis.map(f=>FN[f]).join(" and ")} fingers move together as one shape, ${n} string${n>1?"s":""} ${t.block.ds>0?"thinner":"thicker"}. Don't rebuild it: keep the shape and move it.`})}
 if(t.lead)out.push({k:"lead",fi:t.lead,t:`Lead with your ${FN[t.lead]} finger: it's on the bass string you hit first, so it has to land first.`});
 if(t.open.length>=2)out.push({k:"open",t:`The ${t.open.map(s=>SN[s]).join(", ")} string${t.open.length>1?"s":""} ring open in both chords. On the last up-strum before the change, lift your fingers and let those open strings sound: it buys you time and nobody hears a gap.`});
 return out}
/* teacher tricks the fingering alone can't show */
const TRICK={
 "G>D":{t:"Most teachers play G with the ring finger on the B string and the pinky on high E (the 'G (anchor)' shape). Then the ring finger never moves: it's on the same note in G, D, Cadd9 and Em7.",alt:"G (anchor)"},
 "D>G":{t:"Play G with the ring finger on the B string, 3rd fret, and the pinky on high E. Coming from D, your ring finger is already there: leave it.",alt:"G (anchor)"},
 "G>C":{t:"The two bass-string fingers keep their shape. In G they sit on the low E and A strings (frets 3 and 2), in C the same shape sits one string thinner, on A and D. Move the shape, then add the index."},
 "C>G":{t:"The bass-string shape (3rd fret, then 2nd fret on the next string) moves one string thicker. Move the shape, then add the third finger."},
 "Em>Am":{t:"Em is Am's middle and ring fingers moved one string thicker. Keep the shape and shift it, then add the index on the B string."},
 "Am>Em":{t:"Lift the index, then move the middle-and-ring shape one string thicker. Same shape, new place."},
 "D>A":{t:"Your index finger stays on the G string, 2nd fret, in both chords. Keep it down and let the others swing around it."},
 "A>D":{t:"Your index finger stays on the G string, 2nd fret. Pivot the hand around it."},
 "C>Am":{t:"Only the ring finger moves, from the A string to the G string. Index and middle stay."},
 "Am>C":{t:"Only the ring finger moves, from the G string to the A string, 3rd fret. Index and middle stay."},
 "D>Dsus4":{t:"Just add the pinky, 3rd fret, high E. Flick it on and off: that's the whole riff."},
 "Em7>G (anchor)":{t:"Ring and pinky never move. Only middle and index swap places on the two bass strings."}
};
const trick=(a,b)=>TRICK[a+">"+b]||null;
/* all the changes that happen in a song, in the order they first appear, with how often */
function songChanges(tl){const n=new Map();let prev=null;tl.bars.forEach(bar=>bar.chords.forEach(c=>{if(prev&&prev!==c){const k=prev+">"+c;n.set(k,(n.get(k)||0)+1)}prev=c}));
 return[...n.entries()].map(([k,count])=>{const [a,b]=k.split(">");return{a,b,count}})}
/* a two-word reminder for the lane: "keep 3 · slide 1" */
function hint(a,b){if(!a||!b||a===b||!GL.CH[a]||!GL.CH[b])return"";const t=trans(a,b),h=[];const st=t.list.filter(x=>x.k==="stay").map(x=>x.fi),sl=t.list.filter(x=>x.k==="slide").map(x=>x.fi),sp=t.list.filter(x=>x.k==="step").map(x=>x.fi);
 if(st.length)h.push("keep "+st.join("+"));if(sl.length)h.push("slide "+sl.join("+"));if(sp.length)h.push("step "+sp.join("+"));if(t.block&&!sp.length)h.push("move "+t.block.fis.join("+")+" together");return h.join(" · ")}

/* ---------- chord matching: what the phone can tell apart ----------
   Two chords whose notes overlap a lot (Em7 and G share three of four) can't be told apart reliably from a phone mic,
   so they're put in one class and counted as the same. Said plainly in the report. */
const pcs=(name,capo)=>{const F=GL.CH[name];const set=new Set();if(!F)return set;const OPEN=[40,45,50,55,59,64];F.forEach(([fr],s)=>{if(fr>=0)set.add((OPEN[s]+fr+(capo||0))%12)});return set};
/* the chords to listen for: the song's own, plus common chords that aren't in it, so a wrong chord shows up as wrong
   instead of being taken for the nearest chord of the song */
const OTHER=["C","D","E","G","A","Am","Em","Dm","F (mini)"];
function listenSet(songChords){const own=[...new Set(songChords)].filter(c=>GL.CH[c]);const all=own.concat(OTHER.filter(c=>GL.CH[c]&&!own.includes(c)));const cls=classes(all);
 /* a stranger that sounds like one of the song's chords is just that chord */
 return{names:all,own,cls}}
/* one chord reading from the mic, weighed: a chord that isn't in the song has to sound clearly better than the song's own
   best match before it counts, so a ringing string doesn't turn Am into A */
function reading(c,LS,lat,now){const t=c&&c.t!=null?c.t-(lat||0):(now||0)-0.09-(lat||0);if(!c||!c.n)return{t,n:null,score:0};if(!c.all)return{t,n:c.n,score:c.score||0};
 let bo=null,bx=null;c.all.forEach(([n,v])=>{if(LS.own.includes(n)){if(!bo||v>bo[1])bo=[n,v]}else if(!bx||v>bx[1])bx=[n,v]});
 if(bx&&(!bo||bx[1]>bo[1]+0.05))return{t,n:bx[0],score:bx[1]};return bo?{t,n:bo[0],score:bo[1]}:{t,n:null,score:0}}
function classes(names){const ids=names.map((_,i)=>i);const find=i=>ids[i]===i?i:(ids[i]=find(ids[i]));
 for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){const A=pcs(names[i]),B=pcs(names[j]);let inter=0;A.forEach(p=>{if(B.has(p))inter++});const jac=inter/(A.size+B.size-inter);if(jac>=0.74)ids[find(i)]=find(j)}
 const m={};names.forEach((n,i)=>m[n]=names[find(i)]);return m}
/* readings: [{t, n, score}] about ten a second. A run = the same confident chord for at least minDur seconds. */
function runs(readings,cls,o){o=o||{};const minS=o.minScore||0.62,minDur=o.minDur||0.5;const out=[];let cur=null;
 readings.forEach(r=>{const c=r.n&&r.score>=minS?(cls?cls[r.n]||r.n:r.n):null;if(!c){if(cur&&r.t-cur.end>0.5){out.push(cur);cur=null}return}
  if(cur&&cur.c===c){cur.end=r.t;cur.k++}else{if(cur)out.push(cur);cur={c,start:r.t,end:r.t,k:1}}});if(cur)out.push(cur);
 const long=out.filter(x=>x.end-x.start>=minDur||x.k>=6);const merged=[];long.forEach(x=>{const l=merged[merged.length-1];if(l&&l.c===x.c){l.end=x.end;l.k+=x.k}else merged.push(Object.assign({},x))});return merged}
/* expected chord changes in order, with the part each belongs to */
function expected(tl,cls){const seq=[];tl.bars.forEach((bar,ti)=>bar.chords.forEach(c=>{const k=cls?cls[c]||c:c;if(!seq.length||seq[seq.length-1].c!==k)seq.push({c:k,shown:c,sec:bar.sec,ti})}));return seq}
/* global alignment (edit distance) of what he played to what the song has; returns matches and the first places it went wrong */
function align(exp,got){const n=exp.length,m=got.length,D=[];for(let i=0;i<=n;i++){D.push(new Int32Array(m+1));D[i][0]=i}for(let j=0;j<=m;j++)D[0][j]=j;
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const s=exp[i-1].c===got[j-1].c?0:1;D[i][j]=Math.min(D[i-1][j-1]+s,D[i-1][j]+1,D[i][j-1]+1)}
 /* he may stop early: the end of the song he didn't reach is "not reached", not wrong */
 let endI=n,bestv=D[n][m];for(let i=0;i<=n;i++){const v=D[i][m]+(n-i)*0.35;if(v<bestv-1e-9){bestv=v;endI=i}}
 let i=endI,j=m;const ops=[];while(i>0||j>0){if(i>0&&j>0&&D[i][j]===D[i-1][j-1]+(exp[i-1].c===got[j-1].c?0:1)){ops.push(exp[i-1].c===got[j-1].c?{op:"ok",e:i-1,g:j-1}:{op:"sub",e:i-1,g:j-1});i--;j--}
  else if(i>0&&D[i][j]===D[i-1][j]+1){ops.push({op:"miss",e:i-1});i--}else{ops.push({op:"extra",g:j-1});j--}}
 ops.reverse();const ok=ops.filter(x=>x.op==="ok").length;return{ops,ok,reached:endI,n,pct:n?Math.round(100*ok/n):0,cover:n?Math.round(100*endI/n):0}}

/* ---------- memory: four steps, a day-later check, spaced re-checks ---------- */
const STEPS=[null,
 {t:"Full lane",d:"Chords, shapes, strum arrows and what's next, as usual.",fade:0},
 {t:"Chord names only",d:"No chord shapes, no strum arrows, no preview of the next chord. You still see the names.",fade:1},
 {t:"Part names only",d:"The lane shows bars and part names, no chords. Peek if you must (up to two peeks still counts).",fade:2},
 {t:"Screen off",d:"After the count-in the screen goes dark and there's no click. Play the whole song from memory at your own pace. I listen for the chords.",fade:3}];
const IV=[3,7,21,60,120];
const dnum=d=>{const [y,m,dd]=d.split("-").map(Number);return Math.round(Date.UTC(y,m-1,dd)/864e5)};
const addDays=(d,n)=>{const t=new Date(Date.UTC(...d.split("-").map((v,i)=>i===1?v-1:+v))+n*864e5);return t.toISOString().slice(0,10)};
function memOf(S,id){S.mem=S.mem||{};return S.mem[id]||(S.mem[id]={st:0,log:[]})}
/* record a run of step k. Returns what changed, in words. */
function memRecord(S,id,k,ok,day,info){const m=memOf(S,id);m.log.push(Object.assign({d:day,k,ok:!!ok},info||{}));if(m.log.length>40)m.log=m.log.slice(-40);
 if(k<4){if(ok&&k>m.st){m.st=k;return`Step ${k} done. Next: ${STEPS[k+1].t.toLowerCase()}.`}return ok?"":`Not yet: step ${k} needs the pass rule below.`}
 /* the screen-off test */
 if(!ok){if(m.learned){m.lapse=true;m.ivi=0;m.due=addDays(day,1);m.st=Math.min(m.st,3);return"It slipped a little. Play it once with part names only, then try the screen-off test again tomorrow."}m.st=Math.min(m.st,3);return"Not from memory yet. Play step 3 again, then come back to this."}
 m.st=4;
 if(m.learned&&!m.lapse){if(m.due&&dnum(day)>=dnum(m.due)||!m.due){m.ivi=Math.min((m.ivi||0)+1,IV.length-1);m.due=addDays(day,IV[m.ivi]);m.checks=(m.checks||0)+1;return`Still there. Next check in ${IV[m.ivi]} days.`}return"Still there. (The next check isn't due yet, so this one doesn't move the schedule.)"}
 if(m.lapse){m.lapse=false;m.ivi=0;m.due=addDays(day,IV[0]);return`Back in your memory. Next check in ${IV[0]} days.`}
 if(!m.first){m.first=day;return"You played it from memory. The real test is tomorrow or later: if it's still there after a night's sleep, it's yours."}
 if(dnum(day)>dnum(m.first)){m.learned=day;m.ivi=0;m.due=addDays(day,IV[0]);return`Learned by heart. ${dnum(day)-dnum(m.first)} day${dnum(day)-dnum(m.first)>1?"s":""} later and still there. I'll ask for a quick re-check in ${IV[0]} days.`}
 return"Played from memory again today. It counts as learned once it's still there on a later day."}
function memStatus(S,id,day){const m=memOf(S,id);
 if(m.learned&&!m.lapse){const due=m.due&&dnum(day)>=dnum(m.due);return{k:"learned",due,label:due?"By heart · re-check due today":`By heart ✓ · next check ${m.due?`in ${dnum(m.due)-dnum(day)} day${dnum(m.due)-dnum(day)>1?"s":""}`:"later"}`,next:due?4:null}}
 if(m.lapse)return{k:"lapse",due:dnum(day)>=dnum(m.due||day),label:"Slipped · part names once, then the screen-off test",next:dnum(day)>=dnum(m.due||day)?4:3};
 if(m.first){const wait=dnum(day)<=dnum(m.first);return{k:"first",due:!wait,label:wait?"Played from memory today · the real test is tomorrow":"Day-later test ready: screen off",next:4}}
 const nx=Math.min(4,m.st+1);return{k:"steps",due:false,label:m.st?`Step ${m.st} of 4 done · next: ${STEPS[nx].t.toLowerCase()}`:"Not started",next:nx}}
const memDone=(S,id)=>{const m=memOf(S,id);return!!(m.learned&&!m.lapse)};
function memDue(S,day,songs){return songs.filter(s=>{const m=S.mem&&S.mem[s.id];if(!m)return false;if(m.learned||m.lapse)return m.due&&dnum(day)>=dnum(m.due);return m.first&&dnum(day)>dnum(m.first)})}

/* ---------- chord check during a run with the lane ----------
   Collects chord readings with times, then judges each chord span after its first third (fingers still landing). */
function spanJudge(readings,t0,t1,want,cls,o){o=o||{};const a=t0+(t1-t0)*0.33,v={};let n=0;
 readings.forEach(r=>{if(r.t<a||r.t>t1||!r.n||r.score<(o.minScore||0.62))return;const c=cls[r.n]||r.n;v[c]=(v[c]||0)+1;n++});
 if(n<2)return{st:"unclear"};const top=Object.entries(v).sort((x,y)=>y[1]-x[1])[0];const w=cls[want]||want;
 if(v[w]&&v[w]>=n*0.4)return{st:"ok"};return top[1]>=n*0.5?{st:"wrong",heard:top[0]}:{st:"unclear"}}
function chordSummary(js){const ok=js.filter(j=>j.st==="ok").length,wr=js.filter(j=>j.st==="wrong"),un=js.filter(j=>j.st==="unclear").length,judged=ok+wr.length;
 const conf={};wr.forEach(j=>{const k=j.want+"→"+j.heard;conf[k]=(conf[k]||0)+1});const worst=Object.entries(conf).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,n])=>{const [w,h]=k.split("→");return{want:w,heard:h,n}});
 return{ok,wrong:wr.length,unclear:un,total:js.length,acc:judged?Math.round(100*ok/judged):null,reliable:judged>=Math.max(4,js.length*0.5),worst}}

/* ---------- jam progressions ---------- */
const JAM=[
 {id:"pop",t:"Pop: G–D–Em–C",key:"G",bars:[["G"],["D"],["Em"],["C"]],bpm:90,scale:"G major pentatonic"},
 {id:"fifties",t:"'50s: G–Em–C–D",key:"G",bars:[["G"],["Em"],["C"],["D"]],bpm:80},
 {id:"time",t:"Time: Am–Em–G–D",key:"Am",bars:[["Am"],["Em"],["G"],["D"]],bpm:60},
 {id:"minor",t:"Minor: Am–G–C–Em",key:"Am",bars:[["Am"],["G"],["C"],["Em"]],bpm:84},
 {id:"blues",t:"12-bar blues in A",key:"A",bars:[["A7"],["A7"],["A7"],["A7"],["D7"],["D7"],["A7"],["A7"],["E7"],["D7"],["A7"],["E7"]],bpm:96,blues:true},
 {id:"drone",t:"Em–D6/9 drone",key:"Em",bars:[["Em"],["D6/9"]],bpm:110},
 {id:"two",t:"Two chords: D–A",key:"D",bars:[["D"],["A"]],bpm:80}];
/* notes that fit: the pentatonic scale of the key, as fret positions 0–5 on each string */
function fitNotes(key,blues){const k=parse(key);const iv=k.minor?[0,3,5,7,10]:blues?[0,3,5,7,10]:[0,2,4,7,9];const set=new Set(iv.map(x=>(k.root+x)%12));const OPEN=[40,45,50,55,59,64];
 const pos=[];OPEN.forEach((o,s)=>{for(let f=0;f<=5;f++){const pc=(o+f)%12;if(set.has(pc))pos.push([s,f,pc===k.root])}});return{pos,name:`${bare(key).replace(/m$/,"")} ${k.minor||blues?"minor":"major"} pentatonic`}}

const pure={listenSet,reading,numeral,prog,partWhy,trans,transLines,trick,songChanges,hint,classes,runs,expected,align,STEPS,memRecord,memStatus,memDone,memDue,memOf,addDays,spanJudge,chordSummary,JAM,fitNotes,WHY,pcs};

/* ================= UI (browser only) ================= */
let A=null;/* the app's helpers, handed over by app.js */
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const S_=()=>A.S();
const day=()=>A.today();

/* a picture of a change: the old chord's fingers as faint outlines, arrows to where they go, the new chord solid.
   green = stays, blue = slides along its string, amber = steps one string over, wood = moves, outline only = comes off */
const COL={stay:"var(--ok)",slide:"#3e7bfa",step:"var(--amb)",move:"var(--wood)",lift:"var(--mute)",place:"var(--wood)"};
function transSVG(a,b,w){const t=trans(a,b),FA=GL.CH[a],FB=GL.CH[b];if(!FA||!FB)return"";w=w||220;
 const FX=i=>20+i*18,FY=r=>34+r*26,W=20+5*18+20,H=34+4*26+30;let g=`<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="currentColor"/></marker></defs>`;
 for(let r=0;r<=4;r++)g+=`<line x1="${FX(0)}" x2="${FX(5)}" y1="${FY(r)}" y2="${FY(r)}" stroke="currentColor" stroke-width="${r?1:4}" opacity="${r?.35:1}"/>`;
 for(let i=0;i<6;i++)g+=`<line x1="${FX(i)}" x2="${FX(i)}" y1="${FY(0)}" y2="${FY(4)}" stroke="currentColor" stroke-width="${1+(5-i)*0.3}" opacity=".5"/>`;
 FB.forEach(([fr],i)=>{if(fr===-1)g+=`<text x="${FX(i)}" y="${FY(0)-10}" text-anchor="middle" font-size="13" fill="currentColor" opacity=".7">×</text>`;else if(fr===0)g+=`<circle cx="${FX(i)}" cy="${FY(0)-14}" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/>`});
 const P=p=>[FX(p[0]),FY(p[1]-.5)];
 t.list.forEach(x=>{if(x.from&&x.k!=="stay"){const [fx,fy]=P(x.from);g+=`<circle cx="${fx}" cy="${fy}" r="9" fill="none" stroke="${COL[x.k]}" stroke-width="1.6" stroke-dasharray="3 2"/><text x="${fx}" y="${fy+4}" text-anchor="middle" font-size="11" fill="${COL[x.k]}" opacity=".8">${x.fi}</text>`}});
 t.list.forEach(x=>{if(x.from&&x.to&&x.k!=="stay"){const [fx,fy]=P(x.from),[tx,ty]=P(x.to);const d=Math.hypot(tx-fx,ty-fy)||1,ux=(tx-fx)/d,uy=(ty-fy)/d;
  g+=`<line x1="${fx+ux*10}" y1="${fy+uy*10}" x2="${tx-ux*12}" y2="${ty-uy*12}" stroke="${COL[x.k]}" color="${COL[x.k]}" stroke-width="2.2" marker-end="url(#ah)"/>`}});
 t.list.forEach(x=>{if(!x.to)return;const [tx,ty]=P(x.to);const c=COL[x.k];
  g+=`<circle cx="${tx}" cy="${ty}" r="10" fill="${c}"/>${x.k==="stay"?`<circle cx="${tx}" cy="${ty}" r="13" fill="none" stroke="${c}" stroke-width="2"/>`:""}<text x="${tx}" y="${ty+4.5}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${x.fi}</text>`;
  if(x.barreB){const all=(fingers(b)[x.fi]||[]);all.slice(1).forEach(p=>{const [bx,by]=P(p);g+=`<rect x="${Math.min(tx,bx)-10}" y="${ty-10}" width="${Math.abs(bx-tx)+20}" height="20" rx="10" fill="${c}" opacity=".55"/>`})}});
 ["E","A","D","G","B","E"].forEach((s,i)=>g+=`<text x="${FX(i)}" y="${H-6}" text-anchor="middle" font-size="9" fill="currentColor" opacity=".55">${s}</text>`);
 return`<svg viewBox="0 0 ${W} ${H}" width="${w}" height="${Math.round(w*H/W)}" role="img" aria-label="How the fingers move from ${esc(a)} to ${esc(b)}">${g}</svg>`}
const LEG=`<p class="small mute legend"><span style="color:var(--ok)">●</span> stays · <span style="color:#3e7bfa">●</span> slides along the string · <span style="color:var(--amb)">●</span> steps one string over · <span style="color:var(--wood)">●</span> moves · dashed = where it was</p>`;
function transCard(a,b,o){o=o||{};const tr=trick(a,b),lines=transLines(trans(a,b));
 return`<div class="card tcard"><div class="row sp"><h3>${esc(a)} → ${esc(b)}</h3>${o.count?`<span class="small mute">${o.count}× in the song</span>`:""}</div>
 <div class="tpic">${transSVG(a,b,200)}<div class="small" style="text-align:center;margin-top:-4px">${esc(b)}</div></div>
 <ul class="tl">${lines.map(l=>`<li class="k-${l.k}">${esc(l.t)}</li>`).join("")}</ul>
 ${tr?`<div class="tip" style="margin:8px 0 0"><b>Teacher's trick</b><p class="small" style="font-size:16px">${esc(tr.t)}</p>${tr.alt&&GL.CH[tr.alt]?`<div class="row" style="justify-content:center;margin-top:6px">${A.chordSVG(tr.alt,84)}${transSVG(tr.alt,b===tr.alt?a:b,140)}</div>`:""}</div>`:""}
 ${o.drill?`<div class="row" style="margin-top:8px"><button data-drill="${esc(a)}|${esc(b)}">One-minute drill</button></div>`:""}</div>`}

/* the song page: why it works, part by part, and every change in it */
function songCards(s,tl){const w=WHY[s.id]||{},key=w.key||s.chords[0];const seen=new Set(),parts=[];tl.secs.forEach(x=>{if(seen.has(x.sec))return;seen.add(x.sec);const ch=[];tl.bars.slice(x.start,x.end).forEach(b=>b.chords.forEach(c=>ch.push(c)));parts.push({n:x.sec,...partWhy(s,x.sec,ch)})});
 const chg=songChanges(tl);
 return`<details class="lim" style="margin-top:16px" data-why><summary>Why it works</summary><div class="card" style="margin-top:8px"><p>${esc(w.t||"")}</p><p class="small mute" style="margin-top:6px">Key: ${esc(bare(key))}${s.capo?` shapes (capo ${s.capo} moves it up ${s.capo} fret${s.capo>1?"s":""})`:""}. Roman numerals name each chord by its place in the key, so the same pattern can be spotted in other songs.</p>
 <div class="smap">${parts.map(p=>`<div class="pr2" style="grid-template-columns:1fr"><span><b>${esc(p.n)}</b> <span class="small">${esc(p.prog)}</span> <span class="small mute">(${esc(p.nums)})</span>${p.note?`<br><span class="small">${esc(p.note)}</span>`:""}</span></div>`).join("")}</div></div></details>
 <details class="lim" style="margin-top:10px" data-chg><summary>The chord changes, finger by finger (${chg.length})</summary><p class="small mute" style="margin:6px 0">Most changes don't need all your fingers to move. Find what stays, what slides, and move only the rest.</p>${LEG}
 ${chg.map(c=>transCard(c.a,c.b,{count:c.count,drill:true})).join("")}</details>`}
function wireSongCards(el,s,back){el.querySelectorAll("[data-drill]").forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.drill.split("|");A.solo(v=>A.changesBlock(v,{pair:[x,y],kick:s.t+" · "+x+" → "+y},back))})}

/* the memory ladder for one song */
function memStep(el,s,back){const S=S_(),m=memOf(S,s.id),stt=memStatus(S,s.id,day());
 el.innerHTML=`<p class="kick">${esc(s.t)} · learn it by heart</p><h1>Play it from memory</h1>
 <p class="line">A song is yours when you can play it with the screen dark, a day after you last saw it. Each step takes a little more off the screen. I check the chords you play, not just the timing.</p>
 <div class="smap">${[1,2,3,4].map(k=>{const done=k<=m.st,cur=k===stt.next;return`<div class="pr2 ${done?"done":""}"><span><b>${done?"✓ ":cur?"→ ":""}${k}. ${esc(STEPS[k].t)}</b><br><span class="small mute">${esc(STEPS[k].d)}</span></span><span></span><button data-k="${k}" ${k>m.st+1&&!(k===4&&(m.first||m.learned))?"disabled":""} aria-label="${esc(STEPS[k].t)}">${done?"↻":"▶"}</button></div>`}).join("")}</div>
 <div class="card" style="margin-top:10px"><b>${esc(stt.label)}</b>${m.first&&!m.learned?`<p class="small mute">First played from memory on ${esc(m.first)}.</p>`:""}${m.learned?`<p class="small mute">Learned ${esc(m.learned)}${m.checks?` · ${m.checks} re-check${m.checks>1?"s":""} passed`:""}.</p>`:""}
 <p class="small mute" style="margin-top:6px">Pass rules. Steps 1–3: the whole song, ★★ (80% on time), and when I can hear the chords clearly, 75% of them right, with the click as the sound (guitar or band from the speaker would drown out your chords). Step 4: 85% of the chord changes in the right order, to the end of the song.</p></div>
 ${m.log.length?`<details class="lim" style="margin-top:10px"><summary>Your memory runs</summary><div class="smap">${m.log.slice(-8).reverse().map(x=>`<div class="pr2" style="grid-template-columns:1fr auto"><span class="small">${esc(x.d)} · step ${x.k}${x.pct!=null?` · ${x.pct}% of changes in order`:""}${x.ot!=null?` · ${x.ot}% on time`:""}${x.acc!=null?` · chords ${x.acc}% right`:""}</span><span>${x.ok?"✓":"✗"}</span></div>`).join("")}</div></details>`:""}`;
 const run=k=>{if(k===4)blind(el,s,()=>memStep(el,s,back));else A.playBlock(el,s,{lvl:A.lvlOf(s),mode:"play",fade:STEPS[k].fade,mem:k},()=>memStep(el,s,back))};
 el.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>run(+b.dataset.k));
 A.setCTA(`▶ ${stt.next?`Step ${stt.next}: ${STEPS[stt.next].t}`:"Screen-off re-check"}`,()=>run(stt.next||4),{sec:"Back to the song",secFn:back})}

/* called by the play-along at the end of a scored run with a memory step */
function onMemRun(s,k,r){const S=S_();const chordOk=!r.chord||!r.chord.reliable||r.chord.acc>=75;const canCheck=r.chord&&r.chord.reliable;
 const ok=r.full&&r.ot>=80&&chordOk&&(k<3||r.peeks<=2)&&r.sound==="click";
 const msg=memRecord(S,s.id,k,ok,day(),{ot:r.ot,acc:r.chord?r.chord.acc:null,peeks:r.peeks});A.save();
 const why=[];if(!r.full)why.push("play the whole song, not a part");if(r.ot<80)why.push(`${r.ot}% on time (★★ is 80%)`);if(!chordOk)why.push(`chords ${r.chord.acc}% right (75% needed)`);if(k>=3&&r.peeks>2)why.push(`${r.peeks} peeks (two is the most that counts)`);if(r.sound!=="click")why.push("set the sound to Click so I can hear your chords");
 return`<div class="card" style="margin-top:10px;border-color:${ok?"var(--ok)":"var(--amb)"}"><b>Memory step ${k}: ${esc(STEPS[k].t)} ${ok?"✓":"· not yet"}</b><p class="small" style="margin-top:4px">${esc(msg||"")}${!ok&&why.length?" Still needed: "+esc(why.join("; "))+".":""}</p>
 ${!canCheck&&r.sound==="click"?`<p class="small mute">I couldn't hear your chords clearly enough to check them this time, so this step was judged on timing only.</p>`:""}</div>`}

/* ---------- step 4: screen off ---------- */
function blind(el,s,done){const S=S_(),tl=A.songTimeline(s);let capo=s.capo||0,un=[],readings=[],onsets=[],t0=0,running=false,iv=0,lastSound=0,ov=null;
 const LS=listenSet(s.chords),names=LS.names;
 const intro=()=>{el.innerHTML=`<p class="kick">${esc(s.t)} · step 4</p><h1>Screen off</h1>
  <p class="line">Put the phone where it can hear the guitar. After a one-bar count-in the screen goes dark and there's no click. Play the whole song, every part in order, at your own pace. When you finish, tap anywhere, or just stop: after five seconds of quiet I'll end it.</p>
  <div class="card" style="margin-top:10px"><p class="small">I listen for the chords and check their order against the song: ${esc(A.songTimeline(s).secs.map(x=>x.n).join(" → "))}.</p>
  ${s.capo?`<label class="row small" style="margin-top:8px"><input type="checkbox" data-nocapo ${S.noCapo&&S.noCapo[s.id]?"checked":""}> I'm playing without the capo (it's on fret ${s.capo} in the app)</label>`:""}</div>
  <p class="small mute" style="margin-top:8px">What I can't check: your strum pattern, whether every string rings, and exactly how many bars each chord lasts. I do compare how long you took with how long the song is.</p>`;
  const nc=el.querySelector("[data-nocapo]");if(nc)nc.onchange=()=>{S.noCapo=S.noCapo||{};S.noCapo[s.id]=nc.checked;A.save()};
  A.setCTA("▶ Count me in",go,{sec:"Back",secFn:done})};
 async function go(){A.stopAll();const live=await A.micReady();if(!live){A.toast("The screen-off test needs the mic, because it's the only way I can tell you played it from memory.");return}
  capo=S.noCapo&&S.noCapo[s.id]?0:(s.capo||0);const cls=LS.cls;
  try{A.L.setChords(names,capo)}catch(e){}
  A.L.soft=!!S.quiet;readings=[];onsets=[];running=true;
  un.push(A.L.on_("chord",c=>{if(!running)return;readings.push(reading(c,LS,A.L.lat,A.E.now()))}));
  un.push(A.L.on_("onset",o=>{if(!running)return;onsets.push(o.t);lastSound=performance.now()}));
  un.push(A.L.on_("weak",o=>{if(running)lastSound=performance.now()}));
  const bpm=A.bpmOf(s),per=s.six?3:2,beats=s.six?2:4;/* count-in: one bar of clicks, then nothing */
  const c=A.E.ac();t0=c.currentTime+0.15;for(let i=0;i<beats;i++){const o=c.createOscillator(),g=c.createGain(),t=t0+i*60/bpm;o.frequency.value=i?1100:1600;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.3,t+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t+0.06);o.connect(g).connect(c.destination);o.start(t);o.stop(t+0.08)}
  const start=t0+beats*60/bpm,songSec=tl.bars.length*(s.six?6:4)*60/bpm;
  ov=document.createElement("div");ov.className="blind";ov.innerHTML=`<div class="bc" data-bc>${beats}</div><p data-bt>From memory · listening</p><p class="small" data-bs></p><p class="small" style="opacity:.5;margin-top:30vh">Tap anywhere when you've finished</p>`;document.body.appendChild(ov);
  ov.onclick=()=>{if(A.E.now()>start+2)finish()};
  A.setStop(()=>{halt();intro()});lastSound=performance.now();
  iv=setInterval(()=>{const now=A.E.now(),bc=ov.querySelector("[data-bc]");if(now<start){bc.textContent=Math.min(beats,Math.floor((now-t0)/(60/bpm))+1);return}bc.textContent="";
   const el2=ov.querySelector("[data-bs]"),sec=Math.round(now-start);el2.textContent=Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
   const quiet=performance.now()-lastSound;if((now-start>songSec*0.5&&quiet>5000)||now-start>songSec*1.6+15)finish()},250);
  blind.ctx={cls,start,songSec,bpm,per}}
 function halt(){running=false;clearInterval(iv);un.forEach(f=>f());un=[];if(ov){ov.remove();ov=null}}
 function finish(){if(!running)return;const {cls,start,songSec,bpm,per}=blind.ctx;halt();A.setStop(null);
  const played=readings.filter(r=>r.t>=start-0.2),rs=runs(played,cls),exp=expected(tl,cls),al=align(exp,rs);
  const ons=onsets.filter(t=>t>=start-0.2),dur=ons.length?ons[ons.length-1]-start:0;
  let tempo=null,drift=null;if(ons.length>=12&&A.E.fitGrid){const g=A.E.fitGrid(ons,bpm,per);tempo=Math.round(g.bpm);const h=ons[ons.length>>1],a=ons.filter(t=>t<h),b=ons.filter(t=>t>=h);if(a.length>6&&b.length>6)drift=[Math.round(A.E.fitGrid(a,g.bpm,per).bpm),Math.round(A.E.fitGrid(b,g.bpm,per).bpm)]}
  const heardEnough=rs.length>=Math.min(4,exp.length);const ok=heardEnough&&al.pct>=85&&al.cover>=90;
  /* per part: changes in order out of changes in that part (only parts he reached) */
  const per_={};al.ops.forEach(o=>{if(o.e==null)return;const sec=exp[o.e].sec;per_[sec]=per_[sec]||{ok:0,n:0};per_[sec].n++;if(o.op==="ok")per_[sec].ok++});
  const firstBad=al.ops.find(o=>o.op==="sub"||o.op==="miss");let badTxt="";
  if(firstBad){const e=exp[firstBad.e],x=tl.secs[e.sec];badTxt=firstBad.op==="sub"?`The first slip was in ${x.n}: the song has ${e.shown} there, I heard ${(rs[firstBad.g]||{}).c}.`:`The first slip was in ${x.n}: I didn't hear the ${e.shown} that comes there.`}
  const same=Object.entries(cls).filter(([n,c])=>n!==c&&LS.own.includes(n)&&LS.own.includes(c));
  const msg=heardEnough?memRecord(S,s.id,4,ok,day(),{pct:al.pct,cover:al.cover}):"";A.save();
  A.speak(ok?"From memory. Well played.":heardEnough?"Not quite from memory yet.":"I couldn't hear enough chords.");
  el.innerHTML=`<div class="verdict ${ok?"pass":"fail"}"><div class="big">${ok?"From memory ✓":heardEnough?"Not yet":"Couldn't hear it"}</div><div class="num">${heardEnough?al.pct:"–"}<small>% of chord changes in order</small></div>
   <div class="small mute">${al.ok} of ${al.n} changes heard in the right order · reached ${al.cover}% of the song</div></div>
   ${msg?`<div class="tip"><b>${ok?"What this means":"Next"}</b><p>${esc(msg)}</p></div>`:""}
   ${!heardEnough?`<p class="line">I heard ${rs.length} clear chord${rs.length===1?"":"s"}. Move the phone closer, strum a bit harder, and check the capo setting.</p>`:""}
   <h3 style="margin-top:12px">What I measured</h3><ul class="small">
    ${badTxt?`<li>${esc(badTxt)}</li>`:heardEnough?"<li>No slips in the chord order.</li>":""}
    <li>You played for ${Math.floor(dur/60)}:${String(Math.round(dur%60)).padStart(2,"0")}; at ${bpm} BPM the song lasts ${Math.floor(songSec/60)}:${String(Math.round(songSec%60)).padStart(2,"0")}. ${dur&&Math.abs(dur-songSec)/songSec>0.2?(dur<songSec?"Shorter: you may have skipped a part or rushed.":"Longer: extra bars somewhere, or a slower tempo."):"About right."}</li>
    ${tempo?`<li>Your own tempo: about ${tempo} BPM${drift?`, ${drift[0]} in the first half and ${drift[1]} in the second${Math.abs(drift[1]-drift[0])>=5?(drift[1]>drift[0]?" (you sped up)":" (you slowed down)"):" (steady)"}`:""}. There was no click, so this is your own time.</li>`:""}
    ${same.length?`<li>${esc(same.map(([n,c])=>n+" and "+c).join(", "))} sound almost alike to a phone, so I count them as the same.</li>`:""}
   </ul>
   ${Object.keys(per_).length>1?`<h3 style="margin-top:12px">Part by part</h3><div class="smap">${Object.entries(per_).map(([si,v])=>`<div class="pr2" style="grid-template-columns:1fr auto"><span><b>${esc(tl.secs[si].n)}</b></span><span class="small">${v.ok}/${v.n} ${v.ok===v.n?"✓":""}</span></div>`).join("")}</div>`:""}
   <p class="small mute" style="margin-top:8px">The mic can't tell your strum pattern or whether every string rang, and two chords that share most notes can be confused. It's good at hearing which chord family you're on and when it changes.</p>`;
  A.resultCTA(ok,()=>intro(),done,{nextLabel:"Done",againLabel:"↻ Try again"})}
 intro()}

/* ---------- jam: no score ---------- */
function jamView(el){const S=S_();let cur=JAM.find(j=>j.id===S.jamP)||JAM[0],bpm=S.jamBpm&&S.jamBpm[cur.id]||cur.bpm,feel=S.jamFeel||"downs",band=S.jamBand||"band",lane=S.jamLane!==false,running=false,raf=0;
 const pl=new A.E.Player(GL.CH);
 const fn=()=>fitNotes(cur.key,cur.blues);
 const neck=()=>{const f=fn(),FX=i=>16+i*44,FY=s=>14+(5-s)*20;let g="";for(let i=0;i<=5;i++)g+=`<line x1="${FX(i)}" x2="${FX(i)}" y1="14" y2="114" stroke="currentColor" stroke-width="${i?1:4}" opacity="${i?.35:1}"/>`;
  for(let s=0;s<6;s++)g+=`<line x1="${FX(0)}" x2="${FX(5)}" y1="${FY(s)}" y2="${FY(s)}" stroke="currentColor" opacity=".5"/>`;
  f.pos.forEach(([s,fr,root])=>{const x=fr?FX(fr)-22:FX(0)-9;g+=`<circle cx="${x}" cy="${FY(s)}" r="7" fill="${root?"var(--hot)":"var(--wood)"}"/>`});
  return`<svg viewBox="0 0 250 128" width="100%" style="max-width:360px" role="img" aria-label="${esc(f.name)}, frets 0 to 5">${g}</svg><p class="small mute">${esc(f.name)} in the first five frets. Orange is the home note. Any of these sound good over the whole progression: pick single notes, slide between them, make up a riff.</p>`};
 const pats={whole:"D-------",downs:"D-D-D-D-",folk:"D-DU-UDU"};
 function ui(){el.innerHTML=`<p class="kick">Jam · no score, nothing measured</p><h1>Play along, your way</h1>
  <p class="line">A band loops the chords. Strum, pick notes, make mistakes, try ideas. Nothing is graded.</p>
  <div class="row" style="margin-top:10px">${JAM.map(j=>`<button data-j="${j.id}" class="${j===cur?"on":""}">${esc(j.t)}</button>`).join("")}</div>
  <div class="nn" style="margin-top:12px"><div class="cur"><div class="cname" data-now>${esc(cur.bars[0][0])}</div><div data-nd>${lane?A.chordSVG(cur.bars[0][0],84):""}</div></div><div class="nx"><div class="small mute">Next</div><div class="small" data-xn></div></div></div>
  <div class="jbars">${cur.bars.map((b,i)=>`<span data-b="${i}">${esc(b.join(" "))}</span>`).join("")}</div>
  <div class="ctl"><span class="row"><button data-bp="-5" aria-label="Slower">−</button><b data-bpm>${bpm}</b><button data-bp="5" aria-label="Faster">+</button><span class="small mute">BPM</span></span>
   <button data-band>${band==="band"?"Band":"Band + guitar"}</button></div>
  <div class="ctl"><button data-feel>${{whole:"Strum: one per bar",downs:"Strum: four downs",folk:"Strum: folk"}[feel]}</button><button data-lane>${lane?"Chord shapes: on":"Chord shapes: off"}</button></div>
  <h3 style="margin-top:14px">Notes that fit</h3>${neck()}
  <p class="small mute" style="margin-top:8px">${esc(cur.key&&WHY.time&&cur.id==="time"?WHY.time.t:"Numbers: "+prog(cur.bars.map(b=>b[0]),cur.key)+" in "+bare(cur.key)+".")}</p>`;
  el.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{cur=JAM.find(j=>j.id===b.dataset.j);S.jamP=cur.id;bpm=S.jamBpm&&S.jamBpm[cur.id]||cur.bpm;A.save();restart()});
  el.querySelectorAll("[data-bp]").forEach(b=>b.onclick=()=>{bpm=Math.max(40,Math.min(160,bpm+ +b.dataset.bp));S.jamBpm=S.jamBpm||{};S.jamBpm[cur.id]=bpm;A.save();el.querySelector("[data-bpm]").textContent=bpm;if(running)restart()});
  el.querySelector("[data-band]").onclick=()=>{band=band==="band"?"both":"band";S.jamBand=band;A.save();restart()};
  el.querySelector("[data-feel]").onclick=()=>{feel={whole:"downs",downs:"folk",folk:"whole"}[feel];S.jamFeel=feel;A.save();restart()};
  el.querySelector("[data-lane]").onclick=()=>{lane=!lane;S.jamLane=lane;A.save();restart()};
  idle()}
 function idle(){A.setCTA("▶ Start the band",start,{sec:"Back to songs",secFn:()=>{halt();A.back("songs")}})}
 function restart(){const was=running;halt();ui();if(was)start()}
 function start(){A.stopAll();running=true;let lastB=-1;
  pl.start({pattern:pats[feel],bpm,bars:cur.bars,guitar:band==="both",click:false,band:0.9,countIn:true,
   onCell:e=>{if(e.bar<0||e.bar===lastB)return;lastB=e.bar;const i=e.bar%cur.bars.length,c=cur.bars[i][0],nx=cur.bars[(i+1)%cur.bars.length][0];
    const q=k=>el.querySelector(k);if(!q("[data-now]"))return;q("[data-now]").textContent=c;q("[data-nd]").innerHTML=lane?A.chordSVG(c,84):"";q("[data-xn]").textContent=nx+(lane&&nx!==c&&hint(c,nx)?" · "+hint(c,nx):"");
    el.querySelectorAll("[data-b]").forEach(x=>x.classList.toggle("on",+x.dataset.b===i))}});
  A.setStop(()=>{halt();idle()});A.setCTA("■ Stop",()=>A.stopAll(),{cls:"stop"})}
 function halt(){running=false;pl.stop()}
 ui()}

/* the cards for Today */
function todayCard(){const S=S_(),due=memDue(S,day(),GL.SONGS);if(!due.length)return"";
 return`<h2 class="sect">From memory</h2>${due.map(s=>`<div class="mini"><span class="bd" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3V4zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3V4z"/></svg></span><span><b>${esc(s.t)}</b><span class="s">${esc(memStatus(S,s.id,day()).label)} · screen off</span></span><button data-mem="${s.id}" aria-label="Play ${esc(s.t)} from memory">Play</button></div>`).join("")}`}
function wireToday(el,back){el.querySelectorAll("[data-mem]").forEach(b=>b.onclick=()=>{const s=GL.SONGS.find(x=>x.id===b.dataset.mem);A.solo(v=>blind(v,s,back))})}

root.GLM=Object.assign({},pure,{init:a=>{A=a},transSVG,transCard,songCards,wireSongCards,memStep,onMemRun,blind,jamView,todayCard,wireToday,
 memLabel:id=>memStatus(S_(),id,day()).label,learned:id=>memDone(S_(),id),
 courseStep:(s,run)=>({t:"Play it from memory",d:memStatus(S_(),s.id,day()).label,done:memDone(S_(),s.id),run})});
})(typeof window!=="undefined"?window:globalThis);
