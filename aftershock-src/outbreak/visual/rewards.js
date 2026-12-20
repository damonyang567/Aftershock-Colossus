export const keepsakes={
  fare: {name:'Surge Pay!',effect:'2× POINTS',tint:'#ffce58',duration:18},
  thorn:{name:'Shatter!',effect:'ONE HIT',tint:'#ff806f',duration:12},
  milk: {name:'MILK RUN',effect:'FULL REFILL',line:'Fresh delivery!',tint:'#75f5d7'},
  bell: {name:'HUSH BELL',effect:'CLEAR IN SIGHT',line:'All clear!',tint:'#d8adff'},
  snap: {name:'SPRINKLER SNAP',effect:'FROST PULSES',line:'Cold front!',tint:'#76f4ff',duration:15},
  supper:{name:'SUPPER CLUB',effect:'+8 HP PER KILL',line:'Dig in!',tint:'#ff997c',duration:18},
  surf: {name:'CURB SURF',effect:'LONGER SLIDES',line:'Let it slide!',tint:'#ffda62',duration:20},
  radio:{name:'PORCH RADIO',effect:'LURE WALKERS',line:'Draw them in!',tint:'#cea4ff',duration:12}
};
// Preserve the snapshot ordering and four-clock extension for older hosts.
export const rotation=['snap','supper','surf','radio'];

export const rewards=['','','','','fare','thorn','snap','supper','surf','radio'];
export const treats=[
 null,
 {name:'TANGERINE ZIP',short:'Zip',tint:'#ff9543',effect:'Instant reload'},
 {name:'TICKET TWIST',short:'Ticket',tint:'#60d4ff',effect:'One free Gale draw'},
 {name:'SOUR BUFFER',short:'Buffer',tint:'#c6ef46',effect:'Repels nearby zombies'},
 {name:'TWIN TART',short:'Twin',tint:'#ffda56',effect:'Double points'},
 {name:'ROSE REBOUND',short:'Rebound',tint:'#ff709c',effect:'One automatic revive'},
 {name:'TAFFY TIME',short:'Taffy',tint:'#bd97ff',effect:'Slow motion'},
 {name:'CHERRY MEND',short:'Mend',tint:'#ff655b',effect:'+6 HP per second'}
];
