/* Gítarævintýrið: levels and tunes. Melodies only (traditional tunes); the app holds no song words. */
(function(root){
const STR=[{n:6,name:"E",col:"#e5484d"},{n:5,name:"A",col:"#f76b15"},{n:4,name:"D",col:"#e2a500"},{n:3,name:"G",col:"#2f9e55"},{n:2,name:"H",col:"#3e7bfa"},{n:1,name:"E",col:"#9b5de5"}];
/* note name -> [string index (0 = string 6 ... 5 = string 1), fret] */
const NOTE={E4:[5,0],F4:[5,1],G4:[5,3],A4:[5,5],B3:[4,0],C4:[4,1],D4:[4,3],G3:[3,0],A3:[3,2]};
const IS={E4:"E",F4:"F",G4:"G",A4:"A",B3:"H",C4:"C",D4:"D",G3:"G",A3:"A"};
/* tunes: "note:beats" (beats default 1) */
const T=s=>s.trim().split(/\s+/).map(x=>{const [n,b]=x.split(":");return[n,b?+b:1]});
const TUNES={
 bollur:T("E4 D4 C4:2 E4 D4 C4:2 C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 E4 D4 C4:2"),
 maeja:T("E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4"),
 noi:T("C4 C4 C4 E4 D4 D4 D4 F4 E4 E4 D4 D4 C4:4 E4 E4 E4 E4 G4:2 F4:2 D4 D4 D4 D4 F4:2 E4:2 C4 C4 C4 E4 D4 D4 D4 F4 E4 E4 D4 D4 C4:4"),
 gledi:T("E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2"),
 bjollur:T("E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 E4 D4 D4 E4 D4:2 G4:2"),
 /* Jólasveinar ganga um gólf (Friðrik Bjarnason), moved from D minor to A minor so it sits on strings 1-3.
    jola1 = first half only (frets 0-3); jola = the whole song, where "Upp á stól" reaches A on string 1, fret 5. */
 jola1:T("A3:.5 A3:.5 A3:.5 A3:.5 B3:.5 B3:.5 B3:.5 B3:.5 C4:.5 C4:.5 C4:.5 D4:.5 E4 E4 D4:.5 D4:.5 E4:.5 F4:.5 B3:.5 B3:.5 E4:.5 D4:.5 C4:.5 C4:.5 D4:.5 B3:.5 B3 A3"),
 jola:T("A3:.5 A3:.5 A3:.5 A3:.5 B3:.5 B3:.5 B3:.5 B3:.5 C4:.5 C4:.5 C4:.5 D4:.5 E4 E4 D4:.5 D4:.5 E4:.5 F4:.5 B3:.5 B3:.5 E4:.5 D4:.5 C4:.5 C4:.5 D4:.5 B3:.5 B3 A3 A4:.5 A4:.5 E4 F4 G4:.5 F4:.5 E4 E4 D4:.5 D4:.5 E4:.5 F4:.5 B3:.5 B3:.5 E4:.5 D4:.5 C4 D4:.5 B3:.5 B3 A3 A4:.5 A4:.5 E4 F4 G4:.5 F4:.5 E4 E4 D4:.5 D4:.5 E4:.5 F4:.5 B3:.5 B3:.5 E4:.5 D4:.5 C4 D4:.5 B3:.5 B3 A3"),
 abcd:T("G3 G3 D4 D4 E4 E4 D4:2 C4 C4 B3 B3 A3 A3 G3:2 D4 D4 C4 C4 B3 B3 A3:2 D4 D4 C4 C4 B3 B3 A3:2 G3 G3 D4 D4 E4 E4 D4:2 C4 C4 B3 B3 A3 A3 G3:2")};
const LEVELS=[
 {g:"Gítarinn minn",gi:"🎸",id:"hlutar",t:"Hlutar gítarsins",ic:"🎸",kind:"lesson",lesson:"parts",st:["🦕","risaeðla"]},
 {id:"halda",t:"Sitja og halda",ic:"🪑",kind:"lesson",lesson:"hold",st:["🦘","kengúra"]},
 {id:"thumall",t:"Þumallinn spilar",ic:"👍",kind:"lesson",lesson:"thumb",st:["🐵","api"]},
 {id:"fingur",t:"Fingurnir 1 2 3 4",ic:"✋",kind:"lesson",lesson:"fingers",st:["🦀","krabbi"]},
 {id:"yta",t:"Hvar á að ýta?",ic:"👉",kind:"lesson",lesson:"press",st:["🐜","maur"]},
 {id:"nofn",t:"Nöfn strengjanna",ic:"🦎",kind:"lesson",lesson:"names",st:["🦎","eðla"]},
 {g:"Strengirnir",gi:"🌈",id:"hallo",t:"Halló gítar",ic:"👋",kind:"any",n:6,say:"👍 🎵",st:["🐑","kind"]},
 {id:"thykkur",t:"Þykkur og þunnur",ic:"🐘",kind:"strings",seq:[0,0,5,5,0,5],show:true,say:"👍",st:["🐋","hvalur"]},
 {id:"s123",t:"Strengir 1 2 3",ic:"1️⃣",kind:"strings",pool:[5,4,3],n:8,show:true,say:"👍",st:["🐴","hestur"]},
 {id:"s456",t:"Strengir 4 5 6",ic:"6️⃣",kind:"strings",pool:[2,1,0],n:8,show:true,say:"👍",st:["🦊","refur"]},
 {id:"allir",t:"Allir strengir",ic:"🌈",kind:"strings",pool:[0,1,2,3,4,5],n:10,show:false,say:"🤔",st:["🦭","selur"]},
 {g:"Taktur",gi:"🥁",id:"takt1",t:"Hægur taktur",ic:"🐢",kind:"beat",bpm:60,beats:12,si:5,say:"🥁 👍",st:["🐢","skjaldbaka"]},
 {id:"takt2",t:"Hraður taktur",ic:"🐇",kind:"beat",bpm:84,beats:16,si:5,say:"🥁 👍",st:["🐇","kanína"]},
 {g:"Nótur",gi:"🎼",id:"ef",t:"Fyrsta nótan",ic:"☝️",kind:"notes",seq:"E4 E4 F4 F4 E4 F4 E4 F4",say:"☝️ 1",st:["🐓","hani"]},
 {id:"efg",t:"Þrjár nótur",ic:"🎈",kind:"notes",seq:"E4 F4 G4 G4 F4 E4 E4 G4 E4 F4 G4",say:"E F G",st:["🦉","ugla"]},
 {id:"hcd",t:"Strengur 2",ic:"🔵",kind:"notes",seq:"B3 C4 D4 D4 C4 B3 C4 D4 C4 E4 D4 C4",say:"H C D",st:["🦢","svanur"]},
 {g:"Lög",gi:"🎵",id:"bollur",t:"Fyrsta lagið",ic:"🎵",kind:"song",tune:"bollur",bpm:90,st:["🐭","mús"]},
 {id:"maeja",t:"Litla lambið",ic:"🐑",kind:"song",tune:"maeja",bpm:100,st:["🐄","kýr"]},
 {id:"noi",t:"Gamli Nói",ic:"⛵",kind:"song",tune:"noi",bpm:100,st:["🐟","fiskur"]},
 {id:"gledi",t:"Óðurinn til gleðinnar",ic:"🎻",kind:"song",tune:"gledi",bpm:100,st:["🦅","örn"]},
 {id:"bjollur",t:"Jólabjöllur",ic:"🔔",kind:"song",tune:"bjollur",bpm:110,st:["🦌","hreindýr"]},
 {g:"Meira",gi:"➕",id:"ga",t:"Strengur 3",ic:"🟢",kind:"notes",seq:"G3 A3 G3 A3 B3 A3 G3 G3 A3 B3 C4 B3 A3 G3",say:"G A",st:["🐕","hundur"]},
 {id:"abcd",t:"ABCD lagið",ic:"🔤",kind:"song",tune:"abcd",bpm:100,st:["🐈","köttur"]},
 /* one-finger chords, strummed with the thumb (research: Fender, Native Ground, Heartwood Guitar): small C = string 2 fret 1, strum strings 1-3;
    small G7 = string 1 fret 1, strum strings 1-4. ch.dot = [string index, fret], ch.str = the strings that are played */
 {g:"Hljómar",gi:"🎶",id:"litlic",t:"Litli C",ic:"☝️",kind:"chord",ch:{dot:[4,1],str:[3,4,5]},say:"☝️ C",st:["🐞","maríuhæna"]},
 {id:"litlig7",t:"Litli G7",ic:"✌️",kind:"chord",ch:{dot:[5,1],str:[2,3,4,5]},say:"☝️ G7",st:["🐝","býfluga"]},
 {g:"Jól",gi:"🎄",id:"jola1",t:"Jólasveinar 1",ic:"🎅",kind:"song",tune:"jola1",bpm:70,free:true,st:["🧦","jólasokkur"]},
 {id:"jola",t:"Jólasveinar ganga um gólf",ic:"⭐",kind:"song",tune:"jola",bpm:70,st:["🎄","jólatré"]},
 {g:"Frjálst",gi:"🎉",id:"jam",t:"Frjálst spil",ic:"🎉",kind:"jam",free:true,st:["🦄","einhyrningur"]},
 /* not on the path: opened from the card at the top of the map */
 {id:"stilla",t:"Stilla gítarinn",ic:"🎚️",kind:"tuner",hide:true,st:["🦜","páfagaukur"]}];
/* V must match NEED in app.js: bump both together whenever data.js, learn.js and app.js change in a way that needs each other */
root.GK={STR,NOTE,IS,TUNES,LEVELS,T,V:14};
})(window);
