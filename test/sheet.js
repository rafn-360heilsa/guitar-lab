// node test/sheet.js : sheet parsing and line-up checks (placeholder words only, no real lyrics)
global.window=global;require("../data.js");require("../songs.js");
const S=id=>GL.SONGS.find(s=>s.id===id);let fail=0;
const ok=(c,m)=>{if(!c){fail++;console.log("FAIL",m)}else console.log("ok  ",m)};
const show=(song,tl)=>tl.secs.map(s=>s.n+"["+tl.bars.slice(s.start,s.end).map(b=>b.chords.join("/")).join(" ")+"]").join("\n");
function run(id,txt){const song=S(id),sh=GLS.prepare(song,txt),tl=GLS.buildTimeline(song,sh);return{song,sh,tl}}

// 1. Horse: UG style chords over words, CRLF, intro line with x2
let r=run("horse",["[Intro]","Em   D6/9   x2"," ","[Verse 1]","       Em                 D6/9","la la la la la la la la","      Em                  D6/9","da da da da da da da","","[Chorus]","Em            D6/9","oo oo oo oo oo","Em            D6/9","hey hey hey hey"].join("\r\n"));
console.log(show(r.song,r.tl));
ok(r.tl.secs.length===3,"horse: 3 parts");ok(r.tl.secs[0].end-r.tl.secs[0].start===4,"horse: intro x2 = 4 bars");
ok(r.tl.lines.length===4&&r.tl.lines.every(l=>l.end-l.start===2),"horse: each line 2 bars");
ok(r.tl.lines[0].chunks[1].col>10,"horse: chord column kept");

// 2. Knockin': G D Am / G D C lines, Am and C held two bars
r=run("heaven",["Verse:","G        D           Am","aa bb cc dd ee","G        D          C","ff gg hh ii","","Chorus:","G      D        Am","knock knock","G      D        C","knock knock"].join("\n"));
console.log(show(r.song,r.tl));
ok(r.tl.lines.every(l=>l.end-l.start===4),"heaven: each line 4 bars (G D Am Am)");
ok(r.tl.secs[2].n==="Chorus"&&r.tl.secs[2].end-r.tl.secs[2].start===8,"heaven: chorus 8 bars");
ok(r.tl.secs[0].n==="Intro","heaven: instrumental intro added in front of words");

// 3. Bad moon chorus: lines of 2, 2, 4 bars
r=run("badmoon",["[Chorus]","G","one one one","D","two two two","A        G      D","three three three"].join("\n"));
console.log(show(r.song,r.tl));
const cl=r.tl.lines.map(l=>l.end-l.start).join(",");ok(cl==="2,2,4","badmoon chorus lines 2,2,4 got "+cl);

// 4. Inline ChordPro + transposed sheet (Stand By Me written in A without capo -> capo 2 G shapes)
r=run("standby",["{Verse}","[A]when the [A]night [F#m]has come [F#m]and the","[D]land is [E]dark and the [A]moon"].join("\n"));
console.log(show(r.song,r.tl),r.sh.key);
ok(r.sh.key.shift===10,"standby: A-shape sheet moved down 2 to G shapes");ok(r.tl.lines[0].chunks[0].chord==="G","standby: A->G");

// 5. Words only, no headers: blocks go to sung parts in order
r=run("heaven",["aa aa aa","bb bb bb","","cc cc","dd dd","ee ee","ff ff"].join("\n"));
console.log(show(r.song,r.tl));ok(r.tl.lines.length===6,"words only: 6 lines");ok(r.tl.secs.some(s=>/chorus/i.test(s.n)),"words only: 2nd block is a chorus");

// 6. Wonderwall: G -> G (anchor), Cadd9, sheet chord names Em7 G Dsus4 A7sus4
r=run("wonder",["[Verse 1]","Em7        G","aaaa bbbb","Dsus4              A7sus4","cccc dddd","[Chorus]","Cadd9  Em7  G  Em7","xx yy zz"].join("\n"));
console.log(show(r.song,r.tl));ok(r.tl.lines[0].chunks[1].chord==="G (anchor)","wonder: G -> G (anchor)");
// 7. Let It Be: two chords per bar
r=run("letitbe",["[Verse]","C          G         Am       F","aa bb cc dd ee ff gg","C          G         F   C","hh ii jj kk"].join("\n"));
console.log(show(r.song,r.tl));ok(r.tl.lines.map(l=>l.end-l.start).join()==="2,2","letitbe: lines 2 bars each");ok(r.tl.lines[0].chunks[1].frac===0.5,"letitbe: G on beat 3");
// 8. no sheet: full form
r={song:S("time")};const tl=GLS.buildTimeline(r.song,null);ok(tl.bars.length===64&&tl.secs.length===5,"time: 64 bars, 5 parts");
// 9. UG raw markup + nbsp
r=run("horse","[Verse]\n[ch]Em[/ch]    [ch]D6/9[/ch]\nla la la la");ok(r.tl.lines.length===1&&r.tl.lines[0].chunks.length===2,"UG raw [ch] markup and nbsp");
// 10. Hallelujah verse 2,2,4,2,2,4 with F -> F (mini)
r=run("halle",["[Verse]","C              Am","a a a","C               Am","b b b","F            G           C      G","c c c","C       F    G","d d d","Am      F","e e e","G         E7       Am","f f f"].join("\n"));
console.log(show(r.song,r.tl));ok(r.tl.lines.map(l=>l.end-l.start).join()==="2,2,4,2,2,4","halle verse lines 2,2,4,2,2,4 got "+r.tl.lines.map(l=>l.end-l.start).join());
console.log(fail?fail+" FAILED":"all passed");process.exit(fail?1:0);
