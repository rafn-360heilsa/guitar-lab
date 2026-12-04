/* Guitar lab content: chords, patterns, songs, lessons. Strings listed low E to high E. [fret, finger]; [-1] = don't play. */
window.GL = (() => {
const CH = {
  "Em":[[0,0],[2,2],[2,3],[0,0],[0,0],[0,0]],
  "D6/9":[[2,2],[0,0],[0,0],[2,3],[0,0],[0,0]],
  "D":[[-1],[-1],[0,0],[2,1],[3,3],[2,2]],
  "A":[[-1],[0,0],[2,1],[2,2],[2,3],[0,0]],
  "G":[[3,2],[2,1],[0,0],[0,0],[0,0],[3,3]],
  "Dsus4":[[-1],[-1],[0,0],[2,1],[3,3],[3,4]],
  "C":[[-1],[3,3],[2,2],[0,0],[1,1],[0,0]],
  "Am":[[-1],[0,0],[2,2],[2,3],[1,1],[0,0]],
  "Em7":[[0,0],[2,1],[2,2],[0,0],[3,3],[3,4]],
  "G (anchor)":[[3,2],[2,1],[0,0],[0,0],[3,3],[3,4]],
  "A7sus4":[[-1],[0,0],[2,1],[2,2],[3,3],[3,4]],
  "F (mini)":[[-1],[-1],[3,3],[2,2],[1,1],[1,1]],
  "E7":[[0,0],[2,2],[0,0],[1,1],[0,0],[0,0]],
  "F":[[1,1],[3,3],[3,4],[2,2],[1,1],[1,1]]
};
const TIPS = {
  "Em":["Middle finger on the A string, 2nd fret. Ring finger on the D string, 2nd fret.","All six strings ring. Strum from the thickest string down."],
  "D6/9":["Middle finger on the thick low E string, 2nd fret. Ring finger on the G string, 2nd fret.","Every other string is open, so let them ring. This is the whole sound of the song."],
  "D":["Index on G (2nd fret), ring on B (3rd fret), middle on high E (2nd fret). The fingers make a small triangle.","Strum only the top four strings: start your strum on the open D string."],
  "A":["Index, middle and ring squeezed in a row on the 2nd fret of the D, G and B strings.","Tilt the fingers so they fit side by side. Skip the low E string."],
  "G":["Middle finger low E 3rd fret, index A 2nd fret, ring high E 3rd fret.","A wide shape. All six strings ring."],
  "Dsus4":["Play D, then add your pinky on the high E string, 3rd fret.","Flicking the pinky on and off is the whole move. Nothing else changes."],
  "C":["Ring A 3rd fret, middle D 2nd fret, index B 1st fret.","Skip the low E. Keep fingers arched so the open G and high E ring."],
  "Am":["Middle D 2nd fret, ring G 2nd fret, index B 1st fret.","From C, only the ring finger moves: A 3rd fret to G 2nd fret. Index and middle stay planted."],
  "Em7":["Index A 2nd fret, middle D 2nd fret, ring B 3rd fret, pinky high E 3rd fret.","Ring and pinky are the anchor: they stay on the top two strings for all four Wonderwall chords."],
  "G (anchor)":["Middle low E 3rd fret, index A 2nd fret, ring and pinky stay on B and high E 3rd fret.","Same anchor as Em7. Only two fingers move."],
  "A7sus4":["Index D 2nd fret, middle G 2nd fret, ring and pinky stay on B and high E 3rd fret.","Skip the low E string."],
  "F (mini)":["Index lies flat across the B and high E strings at the 1st fret. Middle G 2nd fret, ring D 3rd fret.","Only strum the top four strings. Roll the index slightly onto its bony edge so both strings ring."],
  "E7":["Middle A 2nd fret, index G 1st fret.","Lots of open strings. It pulls strongly back to Am."],
  "F":["Index barres all six strings at the 1st fret, then ring A 3rd, pinky D 3rd, middle G 2nd.","Learn this after the mini F feels easy."]
};
const PAT = {
  pend:{n:"Pendulum",c:"DUDUDUDU",say:"down up down up down up down up"},
  folk:{n:"Folk",c:"D-DU-UDU",say:"down · down-up · up-down-up"},
  rock:{n:"Straight",c:"D-D-D-DU",say:"down · down · down · down-up"},
  ballad:{n:"Ballad",c:"D-D-DUDU",say:"down · down · down-up-down-up"},
  six:{n:"6/8 sway",c:"D-DUDU",say:"down · down-up-down-up"},
  whole:{n:"One per bar",c:"D-------",say:"one down strum, let it ring"},
  quarter:{n:"Four downs",c:"D-D-D-D-",say:"down · down · down · down"}
};
const SONGS = [
{id:"horse",t:"A Horse with No Name",a:"America",capo:0,pat:"folk",bpm:122,st:1,
 secs:[{n:"Whole song",bars:[["Em"],["D6/9"]],note:"Verses and chorus use the same two bars, over and over."}]},
{id:"badmoon",t:"Bad Moon Rising",a:"Creedence Clearwater Revival",capo:0,pat:"rock",bpm:90,st:2,note:"Counted in half-time. The record is about 180.",
 secs:[{n:"Intro and verse",bars:[["D"],["A","G"],["D"],["D"]],note:"A and G share bar 2: two beats each."},{n:"Chorus",bars:[["G"],["G"],["D"],["D"],["A"],["G"],["D"],["D"]]}]},
{id:"freefall",t:"Free Fallin'",a:"Tom Petty",capo:3,pat:"folk",bpm:84,st:2,
 secs:[{n:"Whole song",bars:[["D","Dsus4"],["D","A"]],note:"The same two-bar riff runs through almost the entire song."}]},
{id:"standby",t:"Stand By Me",a:"Ben E. King",capo:0,pat:"folk",bpm:118,st:3,
 secs:[{n:"Verse and chorus",bars:[["G"],["G"],["Em"],["Em"],["C"],["D"],["G"],["G"]],note:"One eight-bar loop. Listen for the bass line: it tells you when to change."}]},
{id:"heaven",t:"Knockin' on Heaven's Door",a:"Bob Dylan",capo:0,pat:"folk",bpm:69,st:4,
 secs:[{n:"Whole song",bars:[["G"],["D"],["Am"],["Am"],["G"],["D"],["C"],["C"]]}]},
{id:"wonder",t:"Wonderwall",a:"Oasis",capo:2,pat:"folk",bpm:87,st:5,note:"Simplified chart: verse loop.",
 secs:[{n:"Verse",bars:[["Em7"],["G (anchor)"],["Dsus4"],["A7sus4"]]}]},
{id:"wish",t:"Wish You Were Here",a:"Pink Floyd",capo:0,pat:"folk",bpm:60,st:6,note:"Simplified chart. Learn the intro riff later.",
 secs:[{n:"Verse",bars:[["C"],["D"],["Am"],["G"],["D"],["C"],["Am"],["G"]]}]},
{id:"letitbe",t:"Let It Be",a:"The Beatles",capo:0,pat:"ballad",bpm:72,st:7,
 secs:[{n:"Verse and chorus",bars:[["C","G"],["Am","F (mini)"],["C","G"],["F (mini)","C"]],note:"Two chords per bar, two beats each."}]},
{id:"halle",t:"Hallelujah",a:"Leonard Cohen",capo:0,pat:"six",bpm:56,st:7,note:"6/8 time: count six per bar. Simplified chart.",
 secs:[{n:"Verse start",bars:[["C"],["Am"],["C"],["Am"],["F (mini)"],["G"],["C"],["G"]]},{n:"Verse end",bars:[["C"],["F (mini)"],["G"],["Am"],["F (mini)"],["G"],["E7"],["Am"]]},{n:"Chorus",bars:[["F (mini)"],["Am"],["F (mini)"],["C"],["G"],["C"]]}]}
];

/* Hand-written lessons */
const L = [];
L.push({id:"f1",unit:0,t:"How to read a chord diagram",goal:"Read any chord shape in this app at a glance.",mins:3,steps:[
 {type:"anatomy",title:"It's a picture of the neck, standing up",body:"Imagine the guitar standing upright, facing you. <b>Vertical lines are strings</b>, with the thick low E on the left. <b>Horizontal lines are frets</b>, and the thick bar at the top is the nut. <b>Dots</b> show where fingers go, and the number inside says which finger. <b>○</b> means play that string open. <b>×</b> means don't play it."},
 {type:"text",title:"Finger numbers",body:"Your fretting hand is your left, the dominant hand for you as a lefty. That's an advantage: shapes will come quickly.",visual:"fingers"},
 {type:"quiz",title:"Quick check",q:"In this diagram, which string does the ring finger (3) press?",chord:"Em",opts:["The A string","The D string","The low E string"],a:1,why:"The ring finger sits on the third line from the left: the D string, 2nd fret."}
]});
L.push({id:"f2",unit:0,t:"Tune up",goal:"Start every session in tune.",mins:2,steps:[
 {type:"text",title:"Use a tuner app",body:"Out of tune, even perfect fingers sound wrong. The fastest fix is a free tuner app (GuitarTuna, Fender Tune) or a clip-on tuner. Tune low to high: <b>E A D G B E</b>. A memory trick: <i>Eddie Ate Dynamite, Good Bye Eddie</i>."},
 {type:"tones",title:"Or tune by ear",body:"Tap a string name to hear its target pitch. Turn the peg slowly until the wobble between the two sounds disappears."}
]});
L.push({id:"f3",unit:0,t:"The strumming hand: the pendulum",goal:"Build the one habit that fixes most strumming problems.",mins:6,steps:[
 {type:"text",title:"Why your strumming feels clumsy",body:"You're left-handed playing right-handed, so your <b>non-dominant hand</b> strums. It's like training your weak side in the gym. It doesn't need strength. It needs <b>reps until the motion is automatic</b>. Expect a few weeks of awkwardness. That's normal motor learning, not a lack of talent."},
 {type:"text",title:"Hold the pick",body:"Rest the pick on the side of your bent index finger and press down with your thumb. Let about 2–3 mm stick out. Grip loosely: if someone tugged it, it should almost slip.",visual:"pick"},
 {type:"text",title:"The pendulum rule",body:"Your strumming hand moves <b>down on every number</b> and <b>up on every '&'</b>: <b>1 & 2 & 3 & 4 &</b>. It <b>never stops</b>, even when you skip strings. Patterns come from choosing when to touch the strings, not from changing the motion. Move from the wrist and forearm, loosely, like shaking water off your hand."},
 {type:"pattern",pat:"pend",bpm:60,chord:"Em",title:"Hear and watch it",body:"Press play. Watch the lit box and move your hand with it. First in the air, then muted on the strings: lay your fretting hand flat across the strings to deaden them."},
 {type:"check",title:"Record one minute of muted pendulum",body:"Mute the strings and strum the pendulum with the click at 60 BPM for about 30 seconds. Then record it and the tutor will measure how steady you are.",pat:"pend",bpm:60,muted:true}
]});
L.push({id:"f4",unit:0,t:"The fretting hand: clean notes",goal:"Make every string in a chord ring clearly.",mins:4,steps:[
 {type:"text",title:"Three rules for clean notes",body:"<b>1. Just behind the fret.</b> Press close to the fret wire, not in the middle of the space. It takes less pressure and buzzes less.<br><b>2. Fingertips, arched.</b> Come down on the tips like a claw, so you don't touch the neighbouring strings.<br><b>3. Thumb behind the neck</b>, roughly behind your middle finger. Squeeze lightly, not hard.",visual:"fret"},
 {type:"text",title:"The pluck test",body:"After you place a chord, pluck each string one at a time from low to high. Dead or buzzing string? Adjust that one finger, then test again. Do this every time you learn a new chord. It's the fastest way to clean shapes."}
]});
/* Unit 1: Horse with No Name */
L.push({id:"h1",unit:1,t:"Em, your first chord",goal:"Play a clean Em with all six strings ringing.",mins:4,song:"horse",steps:[
 {type:"text",title:"The plan for this song",body:"<i>A Horse with No Name</i> is built from <b>two chords</b> and <b>one strum pattern</b>, repeated for the entire song. Over these lessons you'll learn each chord, the move between them, the strum, then put it together and speed it up."},
 {type:"chord",chord:"Em"},
 {type:"text",title:"Pluck test, then strum",body:"Place Em. Pluck each string from low to high: all six should ring. Then strum <b>four slow downstrums</b>, counting 1, 2, 3, 4. Lift your fingers off completely, place again, and repeat five times. Placing the chord from nothing is the real skill."}
]});
L.push({id:"h2",unit:1,t:"D6/9 and the split",goal:"Switch Em to D6/9 without looking.",mins:6,song:"horse",steps:[
 {type:"chord",chord:"D6/9"},
 {type:"move",from:"Em",to:"D6/9",title:"The move: open the scissors",body:"From Em, the <b>middle finger moves up one string</b> (A → low E) and the <b>ring finger moves down one string</b> (D → G). Both stay on the 2nd fret. They split apart like opening scissors. Going back, they close."},
 {type:"text",title:"Slow switching",body:"Switch back and forth <b>10 times very slowly</b>, with no strumming. Watch both fingers land at the same moment. Then do it 10 more times looking at the ceiling."},
 {type:"drill",pair:["Em","D6/9"],title:"One-minute changes",body:"Strum once on each chord and count every change. Don't rush: a clean change counts and a messy one doesn't. Most people start at 15–25. The goal is 30."}
]});
L.push({id:"h3",unit:1,t:"The groove: D · DU · UDU",goal:"Play the folk strum pattern steadily on one chord.",mins:7,song:"horse",steps:[
 {type:"text",title:"It's just the pendulum with gaps",body:"Count <b>1 & 2 & 3 & 4 &</b>. The hand goes down-up the whole time. You touch the strings on: <b>1</b> (down), <b>2</b> (down), <b>&</b> (up), skip <b>3</b>, <b>&</b> (up), <b>4</b> (down), <b>&</b> (up). Say it out loud: <i>down, down-up, up-down-up</i>. The skipped beat 3 is a down-swing in the air, and it's what gives the groove its bounce."},
 {type:"pattern",pat:"folk",bpm:60,chord:"Em",title:"Hear it at 60",body:"Listen to two bars first. Then play along muted, then on Em. Hollow arrows are air swings."},
 {type:"pattern",pat:"folk",bpm:75,chord:"Em",title:"Now at 75",body:"When 60 feels boring, it's time for 75. Keep the arm loose: speed comes from relaxation, not effort."},
 {type:"check",title:"Record the groove",body:"Play the pattern on Em with the click at 70 BPM for 4–8 bars, then record it. The tutor will check whether your ups and downs land on time.",pat:"folk",bpm:70,chords:["Em"]}
]});
L.push({id:"h4",unit:1,t:"Play the song",goal:"Play the full song loop along with the guide guitar.",mins:8,song:"horse",steps:[
 {type:"text",title:"How the song is built",body:"One bar of <b>Em</b>, one bar of <b>D6/9</b>, repeated. Each bar is one full pattern: <i>down, down-up, up-down-up</i>. Change chord on <b>beat 1</b>. Here's the secret: start moving your fingers on the last up-strum of the bar. It's fine if that strum hits open strings. Pros do it too."},
 {type:"play",song:"horse",sec:0,bpm:66,title:"Play along at 66",body:"Press play: one bar of count-in, then the guide guitar plays with you. Watch the next chord, which shows small on the right."},
 {type:"check",title:"Record a take",body:"Play 8 bars (Em, D6/9 four times) at 66 BPM and record it. You'll get feedback on your timing and on whether the chords come through clearly.",song:"horse",sec:0,bpm:66}
]});
L.push({id:"h5",unit:1,t:"Speed it up to the record",goal:"Reach the record's tempo, about 122 BPM, cleanly.",mins:10,song:"horse",steps:[
 {type:"text",title:"The tempo ladder",body:"Same method as progressive overload: <b>add 5 BPM after a clean run</b> and drop back 5 after two messy ones. Your working tempo is saved on the song card. At the record's speed, sing along or hum. Singing while strumming is a separate skill, and this song is the perfect place to start."},
 {type:"play",song:"horse",sec:0,bpm:0,title:"Play at your working tempo",body:"This uses your saved working tempo. Clean run? Tap +5 on the song page."},
 {type:"check",title:"Weekly check-in",body:"Record a full minute at your working tempo, ideally as a video so the tutor can see your strumming arm.",song:"horse",sec:0,bpm:0}
]});
/* Unit 2 */
L.push({id:"b1",unit:2,t:"D and A",goal:"Clean D and A chords.",mins:6,song:"badmoon",steps:[{type:"chord",chord:"D"},{type:"chord",chord:"A"},{type:"move",from:"D",to:"A",title:"D to A",body:"The index finger stays on the 2nd fret area and slides over one string. Think 'triangle to row'. Lift all fingers together and land together."},{type:"drill",pair:["D","A"],title:"One-minute changes: D ⇄ A",body:"One strum per chord. Count the clean changes."}]});
L.push({id:"b2",unit:2,t:"G and the triangle",goal:"Link D, A and G.",mins:7,song:"badmoon",steps:[{type:"chord",chord:"G"},{type:"move",from:"A",to:"G",title:"A to G",body:"The big stretch. Lead with the middle finger to the low E string, 3rd fret. The other fingers follow."},{type:"drill",pair:["A","G"],title:"One-minute changes: A ⇄ G",body:"This is the hardest change in Bad Moon Rising, so it gets the most reps."},{type:"drill",pair:["G","D"],title:"One-minute changes: G ⇄ D",body:"From G, the ring finger moves down from high E to B, 3rd fret. Use it as your guide finger."}]});
L.push({id:"b3",unit:2,t:"Bad Moon Rising",goal:"Play the verse and chorus along with the guide.",mins:10,song:"badmoon",steps:[
 {type:"text",title:"Straight pattern",body:"<i>down · down · down · down-up</i>. It's simpler than the folk pattern, and the energy comes from steady downstrums. In bar 2 of the verse, A and G get two beats each."},
 {type:"pattern",pat:"rock",bpm:80,chord:"D",title:"Hear the pattern"},
 {type:"play",song:"badmoon",sec:0,bpm:70,title:"Verse at 70"},{type:"play",song:"badmoon",sec:1,bpm:70,title:"Chorus at 70"},
 {type:"check",title:"Record the verse",body:"Record two times through the verse at 70.",song:"badmoon",sec:0,bpm:70}]});
L.push({id:"b4",unit:2,t:"Dsus4, the capo and Free Fallin'",goal:"Use a capo and the pinky flick.",mins:9,song:"freefall",steps:[
 {type:"chord",chord:"Dsus4"},
 {type:"text",title:"What a capo does",body:"A capo clamps across all strings, just behind a fret, and becomes your new nut. <b>Capo 3</b> means the chord shapes stay the same but everything sounds 3 frets higher, matching the record. Without a capo the song still works, it's just lower in pitch."},
 {type:"move",from:"D",to:"Dsus4",title:"The pinky flick",body:"Hold D and drop your pinky onto the high E at the 3rd fret, then lift it. That's the whole riff texture."},
 {type:"play",song:"freefall",sec:0,bpm:60,title:"Free Fallin' at 60"},
 {type:"check",title:"Record the riff",body:"Four times through the two-bar riff at 60.",song:"freefall",sec:0,bpm:60}]});

const STAGES=[
 {id:1,n:"A Horse with No Name",nw:["Em","D6/9"],pairs:[["Em","D6/9"]],songs:["horse"]},
 {id:2,n:"Bad Moon Rising and Free Fallin'",nw:["D","A","G","Dsus4"],pairs:[["D","A"],["A","G"],["G","D"],["D","Dsus4"]],songs:["badmoon","freefall"]},
 {id:3,n:"Stand By Me",nw:["C"],pairs:[["G","Em"],["Em","C"],["C","D"]],songs:["standby"]},
 {id:4,n:"Knockin' on Heaven's Door",nw:["Am"],pairs:[["D","Am"],["Am","C"],["G","D"]],songs:["heaven"]},
 {id:5,n:"Wonderwall",nw:["Em7","G (anchor)","A7sus4"],pairs:[["Em7","G (anchor)"],["G (anchor)","Dsus4"],["Dsus4","A7sus4"]],songs:["wonder"]},
 {id:6,n:"Wish You Were Here",nw:[],pairs:[["C","D"],["Am","G"],["G","Em"]],songs:["wish"]},
 {id:7,n:"Let It Be and Hallelujah",nw:["F (mini)","E7"],pairs:[["C","F (mini)"],["F (mini)","G"],["Am","F (mini)"],["E7","Am"]],songs:["letitbe","halle"]}
];
/* Generated lessons for units 3-7 */
STAGES.filter(s=>s.id>=3).forEach(s=>{
  const u=s.id;let k=1;
  if(s.nw.length) L.push({id:"u"+u+"-"+k++,unit:u,t:"New shapes: "+s.nw.join(", "),goal:"Clean, pluck-tested "+s.nw.join(" and ")+".",mins:5+2*s.nw.length,song:s.songs[0],
    steps:s.nw.map(c=>({type:"chord",chord:c}))});
  L.push({id:"u"+u+"-"+k++,unit:u,t:"Changes for "+s.n,goal:"30 clean changes a minute on each pair.",mins:3+s.pairs.length*2,song:s.songs[0],
    steps:[{type:"move",from:s.pairs[0][0],to:s.pairs[0][1],title:"Look for the shortest path",body:"Before you drill a change, look for fingers that can stay put or slide along the same string. Moving less means changing faster."},
      ...s.pairs.map(p=>({type:"drill",pair:p,title:"One-minute changes: "+p[0]+" ⇄ "+p[1],body:"One strum per chord. Count only the clean changes."}))]});
  s.songs.forEach(id=>{const so=SONGS.find(x=>x.id===id);
    L.push({id:"u"+u+"-"+k++,unit:u,t:"Play "+so.t,goal:"Play the chart along with the guide guitar.",mins:10,song:id,steps:[
      {type:"pattern",pat:so.pat,bpm:Math.max(50,Math.round(so.bpm*0.6/5)*5),chord:so.secs[0].bars[0][0],title:PAT[so.pat].n+" pattern",body:"Say it while you play: <i>"+PAT[so.pat].say+"</i>."},
      ...so.secs.map((sc,i)=>({type:"play",song:id,sec:i,bpm:Math.max(50,Math.round(so.bpm*0.6/5)*5),title:sc.n})),
      {type:"check",title:"Record a take",body:"Record one pass through the first section and get feedback.",song:id,sec:0,bpm:0}]})});
});
const UNITS=["Before you play","A Horse with No Name","Bad Moon Rising and Free Fallin'","Stand By Me","Knockin' on Heaven's Door","Wonderwall","Wish You Were Here","Let It Be and Hallelujah"];
return {CH,TIPS,PAT,SONGS,LESSONS:L,STAGES,UNITS};
})();
