/* Guitar lab curriculum. Strings are listed low E to high E as [fret, finger]; [-1] means don't play. */
window.GL = (() => {
const CH = {
  "Em":[[0,0],[2,2],[2,3],[0,0],[0,0],[0,0]],
  "D6/9":[[2,2],[0,0],[0,0],[2,3],[0,0],[0,0]],
  "D":[[-1],[-1],[0,0],[2,1],[3,3],[2,2]],
  "A":[[-1],[0,0],[2,2],[2,1],[2,3],[0,0]],
  "G":[[3,2],[2,1],[0,0],[0,0],[0,0],[3,3]],
  "Dsus4":[[-1],[-1],[0,0],[2,1],[3,3],[3,4]],
  "C":[[-1],[3,3],[2,2],[0,0],[1,1],[0,0]],
  "Am":[[-1],[0,0],[2,2],[2,3],[1,1],[0,0]],
  "Em7":[[0,0],[2,1],[2,2],[0,0],[3,3],[3,4]],
  "G (anchor)":[[3,2],[2,1],[0,0],[0,0],[3,3],[3,4]],
  "A7sus4":[[-1],[0,0],[2,1],[2,2],[3,3],[3,4]],
  "F (mini)":[[-1],[-1],[3,3],[2,2],[1,1],[1,1]],
  "E7":[[0,0],[2,2],[0,0],[1,1],[0,0],[0,0]],
  "Cadd9":[[-1],[3,2],[2,1],[0,0],[3,3],[3,4]],
  "A7":[[-1],[0,0],[2,2],[0,0],[2,3],[0,0]],
  "D7":[[-1],[-1],[0,0],[2,2],[1,1],[2,3]],
  "E":[[0,0],[2,2],[2,3],[1,1],[0,0],[0,0]],
  "Dm":[[-1],[-1],[0,0],[2,2],[3,3],[1,1]],
  "G7":[[3,3],[2,2],[0,0],[0,0],[0,0],[1,1]]
};
/* One line per chord: the thing a teacher would say while you place it. */
const TIP = {
  "Em":"Two fingers, side by side on the 2nd fret. All six strings ring.",
  "D6/9":"Same two fingers as Em, split apart by one string each.",
  "D":"A small triangle. Strum from the 4th string down.",
  "A":"Three fingers in a row on the 2nd fret, index in the middle.",
  "G":"A wide stretch. Lead with the middle finger on the thick string.",
  "Dsus4":"Hold D and add your pinky on the thin string, 3rd fret.",
  "C":"A staircase. Arch the fingers so the open strings ring.",
  "Am":"From C, only the ring finger moves.",
  "Em7":"Ring and pinky stay parked on the two thin strings.",
  "G (anchor)":"Ring and pinky stay parked. Only two fingers move.",
  "A7sus4":"Ring and pinky stay parked. Skip the thick string.",
  "F (mini)":"Lay the index flat across the two thin strings, 1st fret.",
  "E7":"Middle finger on the 5th string, index on the 3rd string, 1st fret.",
  "Cadd9":"Ring and pinky stay parked. Middle and index step over to the 5th and 4th strings.",
  "A7":"A with the middle string left open: two fingers on the 2nd fret, a gap between them.",
  "D7":"A small upside-down triangle: index on the 1st fret, B string.",
  "E":"Em plus the index finger on the G string, 1st fret.",
  "Dm":"Like D, but the index drops to the 1st fret on the high E string.",
  "G7":"A wide G turned around: ring finger on the thick string, index on the thin string, 1st fret."
};
/* Why a string usually goes dead in each chord shape is worked out in the app from the fingering. */
const PAT = {
  whole:{n:"One strum per bar",c:"D-------",say:"strum on 1, let it ring"},
  two:{n:"One strum per chord",c:"D---D---",say:"strum on 1 and on 3"},
  downs:{n:"Four downs",c:"D-D-D-D-",say:"down, down, down, down"},
  pend:{n:"Down-ups",c:"DUDUDUDU",say:"down-up, down-up, down-up, down-up"},
  r3:{n:"One up",c:"D-D-DUD-",say:"down, down, down-up, down"},
  r4:{n:"Three ups",c:"D-DUDUDU",say:"down, down-up, down-up, down-up"},
  folk:{n:"The folk strum",c:"D-DU-UDU",say:"down, down-up, (miss) up, down-up"},
  rock:{n:"Driving downs",c:"D-D-D-DU",say:"down, down, down, down-up"},
  half:{n:"Two-chord bar",c:"D-DUD-DU",say:"down, down-up — down, down-up"},
  sixWhole:{n:"One strum per bar",c:"D-----",say:"strum on 1, count to six"},
  sixTwo:{n:"Two per bar",c:"D--D--",say:"ONE two three FOUR five six"},
  six:{n:"Six downs",c:"DDDDDD",say:"ONE two three FOUR five six"}
};
/* The strumming ladder: each rung adds one thing. Practised on muted strings by copying the coach. */
const RUNGS = [
  {id:"r1",pat:"downs",bpm:70,t:"Four downs",line:"One strum on every beat.",why:"This sets your inner clock."},
  {id:"r2",pat:"pend",bpm:60,t:"Down-ups",line:"Down on the beat, up in between. The hand never stops.",why:"This swing is the engine behind every strum pattern."},
  {id:"r3",pat:"r3",bpm:60,t:"One up",line:"Same swing. Only one up touches the strings.",why:"You learn to miss the strings on purpose."},
  {id:"r4",pat:"r4",bpm:60,t:"Three ups",line:"Skip the first up, hit the other three.",why:"Now the ups carry the rhythm."},
  {id:"r5",pat:"folk",bpm:60,t:"The ghost beat",line:"On beat 3 the hand swings down but misses the strings.",why:"This is the strum for most of your songs."},
  {id:"r6",pat:"folk",bpm:90,t:"Folk strum at speed",line:"Same pattern, faster and looser.",why:"Speed comes from a relaxed wrist, not effort."}
];
/* Songs in learning order. bpm is the record's tempo on this chart's grid (approximate). need = rung that unlocks level 3.
   secs: each section's chord cycle (bars), how many bars it runs (len), bars per lyric line (bpl, a number or a list), inst = no singing.
   sheet = built-in lyrics, only for traditional public-domain songs; his own pasted sheet wins.
   form: the song from start to finish, by section name. The play-along follows form; loops and the daily session use the cycles.
   Forms are a faithful outline of the record, not a transcription: lengths are rounded to whole lines. */
const SONGS = [
 {id:"horse",t:"A Horse with No Name",a:"America",capo:0,bpm:122,pat:"folk",need:"r5",
  chords:["Em","D6/9"],pairs:[["Em","D6/9"]],
  secs:[{n:"Intro",bars:[["Em"],["D6/9"]],len:4,inst:true},{n:"Verse",bars:[["Em"],["D6/9"]],len:16,bpl:2},{n:"Chorus",bars:[["Em"],["D6/9"]],len:16,bpl:2},{n:"Outro",bars:[["Em"],["D6/9"]],len:8,inst:true}],
  form:["Intro","Verse","Chorus","Verse","Chorus","Verse","Chorus","Outro"],
  tip:"Two bars, over and over. Change chord on beat 1.",
  /* the lesson card on the song page (checked 7 Dec 2026 against Heartwood Guitar, Jon MacLennan and Richter Guitar: Em 022000,
     D6/9 = D6add9/F# 200200; the record is about 120 BPM, Hooktheory) */
  teach:{shapes:"Em: middle finger on the A string, ring finger on the D string, both at fret 2. D6/9: keep both fingers at fret 2 and move each one string outward, middle to the low E string, ring to the G string. All six strings ring in both.",
   count:"Every sung line is 8 counts: Em for 4, then D6/9 for 4. The count decides the change, not the words. Verses, chorus and the “la la” part all use these two chords.",
   strum:[["Level 1","One strum on 1, let it ring for 2, 3, 4."],["Level 2","Four downs: 1, 2, 3, 4."],["Level 3","The folk strum: down, down-up, (miss) up, down-up. Count “1, 2 and, (3) and, 4 and”."]],
   sing:["Strum level 2 and hum the tune.","Speak the words in rhythm while you strum.","Sing at level 1, so the hand has almost nothing to do.","Sing at level 2, then level 3.","If the hand stops while you sing, go back one step. That's normal."],
   speed:"Start around 60 BPM, well under the record's 122, and go up 5 at a time."}},
 {id:"time",t:"Time",a:"Hans Zimmer (Inception)",capo:0,bpm:60,pat:"folk",need:"r5",inst:true,
  chords:["Am","Em","G","D"],pairs:[["Am","Em"],["Em","G"],["G","D"],["D","Am"]],
  secs:[{n:"Quiet start",bars:[["Am"],["Em"],["G"],["D"]],len:8,inst:true},{n:"Build",bars:[["Am"],["Em"],["G"],["D"]],len:16,inst:true},{n:"Full",bars:[["Am"],["Em"],["G"],["D"]],len:16,inst:true},{n:"Peak",bars:[["Am"],["Em"],["G"],["D"]],len:16,inst:true},{n:"Fade out",bars:[["Am"],["Em"],["G"],["D"]],len:8,inst:true}],
  form:["Quiet start","Build","Full","Peak","Fade out"],
  tip:"Four chords, one bar each, the whole way through. The music grows: start soft and get bigger with every part."},
 {id:"freefall",t:"Free Fallin'",a:"Tom Petty",capo:3,bpm:84,pat:"folk",need:"r5",simple:true,
  chords:["D","Dsus4","A"],pairs:[["D","Dsus4"],["D","A"]],
  secs:[{n:"Intro",bars:[["D","Dsus4"],["D","A"]],len:4,inst:true},{n:"Verse",bars:[["D","Dsus4"],["D","A"]],len:16,bpl:4},{n:"Chorus",bars:[["D","Dsus4"],["D","A"]],len:16,bpl:4},{n:"Solo",bars:[["D","Dsus4"],["D","A"]],len:8,inst:true},{n:"Outro",bars:[["D","Dsus4"],["D","A"]],len:8,inst:true}],
  form:["Intro","Verse","Verse","Chorus","Verse","Chorus","Solo","Chorus","Outro"],
  tip:"The pinky flicks on and off for Dsus4. Everything else stays."},
 {id:"heaven",t:"Knockin' on Heaven's Door",a:"Bob Dylan",capo:0,bpm:138,pat:"folk",need:"r5",
  chords:["G","D","Am","C"],pairs:[["G","D"],["D","Am"],["D","C"]],
  secs:[{n:"Intro",bars:[["G"],["D"],["Am"],["Am"],["G"],["D"],["C"],["C"]],len:8,inst:true},{n:"Verse",bars:[["G"],["D"],["Am"],["Am"],["G"],["D"],["C"],["C"]],len:8,bpl:4},{n:"Chorus",bars:[["G"],["D"],["Am"],["Am"],["G"],["D"],["C"],["C"]],len:16,bpl:4},{n:"Outro",bars:[["G"],["D"],["Am"],["Am"],["G"],["D"],["C"],["C"]],len:16,inst:true}],
  form:["Intro","Verse","Chorus","Verse","Chorus","Outro"],
  tip:"G and D get one bar each. Am and C get two."},
 {id:"badmoon",t:"Bad Moon Rising",a:"Creedence Clearwater Revival",capo:0,bpm:180,pat:"rock",need:"r3",
  chords:["D","A","G"],pairs:[["D","A"],["A","G"],["G","D"]],
  secs:[{n:"Intro",bars:[["D"],["A","G"],["D"],["D"]],len:4,inst:true},{n:"Verse",bars:[["D"],["A","G"],["D"],["D"]],len:16,bpl:4},{n:"Chorus",bars:[["G"],["G"],["D"],["D"],["A"],["G"],["D"],["D"]],len:8,bpl:[2,2,4]},{n:"Solo",bars:[["D"],["A","G"],["D"],["D"]],len:16,inst:true}],
  form:["Intro","Verse","Chorus","Verse","Chorus","Solo","Verse","Chorus","Chorus"],
  tip:"In the verse, A and G share bar 2."},
 {id:"standby",t:"Stand By Me",a:"Ben E. King",capo:2,bpm:118,pat:"folk",need:"r5",
  chords:["G","Em","C","D"],pairs:[["G","Em"],["Em","C"],["C","D"]],
  secs:[{n:"Intro",bars:[["G"],["G"],["Em"],["Em"],["C"],["D"],["G"],["G"]],len:8,inst:true},{n:"Verse",bars:[["G"],["G"],["Em"],["Em"],["C"],["D"],["G"],["G"]],len:16,bpl:4},{n:"Chorus",bars:[["G"],["G"],["Em"],["Em"],["C"],["D"],["G"],["G"]],len:16,bpl:4},{n:"Instrumental",bars:[["G"],["G"],["Em"],["Em"],["C"],["D"],["G"],["G"]],len:16,inst:true}],
  form:["Intro","Verse","Chorus","Verse","Chorus","Instrumental","Chorus"],
  tip:"One eight-bar loop for the whole song."},
 {id:"letitbe",t:"Let It Be",a:"The Beatles",capo:0,bpm:72,pat:"half",need:"r4",simple:true,
  chords:["C","G","Am","F (mini)"],pairs:[["C","G"],["Am","F (mini)"],["F (mini)","C"]],
  secs:[{n:"Intro",bars:[["C","G"],["Am","F (mini)"],["C","G"],["F (mini)","C"]],len:4,inst:true},{n:"Verse",bars:[["C","G"],["Am","F (mini)"],["C","G"],["F (mini)","C"]],len:8,bpl:2},{n:"Chorus",bars:[["Am","G"],["F (mini)","C"],["C","G"],["F (mini)","C"]],len:4,bpl:2},{n:"Solo",bars:[["C","G"],["Am","F (mini)"],["C","G"],["F (mini)","C"]],len:8,inst:true}],
  form:["Intro","Verse","Chorus","Verse","Chorus","Chorus","Solo","Chorus","Verse","Chorus","Chorus"],
  tip:"Two chords in every bar. Change on beats 1 and 3."},
 {id:"wish",t:"Wish You Were Here",a:"Pink Floyd",capo:0,bpm:120,pat:"folk",need:"r5",simple:true,
  chords:["C","D","Am","G"],pairs:[["C","D"],["D","Am"],["Am","G"]],
  secs:[{n:"Verse",bars:[["C"],["C"],["D"],["D"],["Am"],["Am"],["G"],["G"],["D"],["D"],["C"],["C"],["Am"],["Am"],["G"],["G"]],len:16,bpl:2},{n:"Solo",bars:[["C"],["C"],["D"],["D"],["Am"],["Am"],["G"],["G"],["D"],["D"],["C"],["C"],["Am"],["Am"],["G"],["G"]],len:16,inst:true}],
  form:["Verse","Verse","Solo","Verse","Verse","Solo"],
  tip:"Every chord lasts two bars. Learn the intro riff later."},
 {id:"halle",t:"Hallelujah",a:"Leonard Cohen",capo:0,bpm:56,pat:"six",need:"r1",six:true,simple:true,
  chords:["C","Am","F (mini)","G","E7"],pairs:[["C","Am"],["F (mini)","G"],["E7","Am"]],
  secs:[{n:"Intro",bars:[["C"],["Am"],["C"],["Am"]],len:4,inst:true},{n:"Verse",bars:[["C"],["Am"],["C"],["Am"],["F (mini)"],["G"],["C"],["G"],["C"],["F (mini)","G"],["Am"],["F (mini)"],["G"],["E7"],["Am"],["Am"]],len:16,bpl:[2,2,4,2,2,4]},{n:"Chorus",bars:[["F (mini)"],["F (mini)"],["Am"],["Am"],["F (mini)"],["F (mini)"],["C","G"],["C","G"]],len:8,bpl:2}],
  form:["Intro","Verse","Chorus","Verse","Chorus","Verse","Chorus","Verse","Chorus","Chorus"],
  tip:"Count six in every bar: ONE two three FOUR five six."},
 {id:"wonder",t:"Wonderwall",a:"Oasis",capo:2,bpm:174,pat:"folk",need:"r6",simple:true,
  chords:["Em7","G (anchor)","Dsus4","A7sus4","Cadd9"],pairs:[["Em7","G (anchor)"],["G (anchor)","Dsus4"],["Dsus4","A7sus4"],["Cadd9","Dsus4"]],
  secs:[{n:"Intro",bars:[["Em7"],["G (anchor)"],["Dsus4"],["A7sus4"]],len:8,inst:true},{n:"Verse",bars:[["Em7"],["G (anchor)"],["Dsus4"],["A7sus4"]],len:16,bpl:4},{n:"Pre-chorus",bars:[["Cadd9"],["Dsus4"],["Em7"],["Em7"],["Cadd9"],["Dsus4"],["Em7"],["Em7"],["Cadd9"],["Dsus4"],["Em7"],["Em7"],["Cadd9"],["Dsus4"],["A7sus4"],["A7sus4"]],len:16,bpl:4},{n:"Chorus",bars:[["Cadd9"],["Em7"],["G (anchor)"],["Em7"]],len:16,bpl:4}],
  form:["Intro","Verse","Pre-chorus","Verse","Pre-chorus","Chorus","Chorus"],
  tip:"Ring and pinky never move. The strum here is a simpler stand-in for the record's."},
 {id:"jolasveinar",t:"Jólasveinar ganga um gólf",a:"Friðrik Bjarnason",capo:0,bpm:160,pat:"r3",need:"r3",
  chords:["Am","E7","Dm","F (mini)","C","G7"],pairs:[["Am","E7"],["Am","F (mini)"],["F (mini)","C"],["Dm","G7"],["G7","C"],["Am","Dm"]],
  secs:[{n:"Verse",bars:[["Am"],["E7"],["Am","F (mini)"],["E7"],["Dm"],["E7"],["Am","Dm"],["E7","Am"]],len:8,bpl:2},{n:"Chorus",bars:[["F (mini)","C"],["Dm","G7"],["C"],["Dm"],["E7"],["Am","Dm"],["E7","Am"]],len:7,bpl:[3,2,2]}],
  form:["Verse","Chorus","Chorus","Verse","Chorus","Chorus"],
  sheet:"[Verse]\nAm         E7\nJólasveinar ganga um gólf\n    Am     F     E7\nmeð gylltan staf í hendi.\nDm           E7\nMóðir þeirra sópar gólf\n   Am       Dm   E7  Am\nog flengir þá með vendi.\n\n[Chorus]\nF    C    Dm    G7  C\nUpp á stól stendur mín kanna,\nDm         E7\nníu nóttum fyrir jól\n    Am  Dm     E7  Am\nþá kem ég til manna.\n\n[Chorus]\nF    C    Dm    G7  C\nUpp á stól stendur mín kanna,\nDm         E7\nníu nóttum fyrir jól\n    Am  Dm     E7  Am\nþá kem ég til manna.\n\n[Verse]\nAm         E7\nJólasveinar ganga um gólf\n    Am     F     E7\nmeð gylltan staf í hendi.\nDm           E7\nMóðir þeirra sópar gólf\n   Am       Dm   E7  Am\nog flengir þá með vendi.\n\n[Chorus]\nF    C    Dm    G7  C\nUpp á stól stendur mín kanna,\nDm         E7\nníu nóttum fyrir jól\n    Am  Dm     E7  Am\nþá kem ég til manna.\n\n[Chorus]\nF    C    Dm    G7  C\nUpp á stól stendur mín kanna,\nDm         E7\nníu nóttum fyrir jól\n    Am  Dm     E7  Am\nþá kem ég til manna.",
  tip:"A quick march in 2/4: each bar here is one step of the march, counted 1-2-3-4 fast. The last bar of each half is E7 then Am, two strums."}
];
const LEVELS = [null,
  {n:"Level 1",d:"One strum per chord"},
  {n:"Level 2",d:"Steady downs"},
  {n:"Level 3",d:"The real strum"}];
return {CH,TIP,PAT,RUNGS,SONGS,LEVELS};
})();
