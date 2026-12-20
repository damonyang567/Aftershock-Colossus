import {floorPen,fit,doorway,screen,bullnose,type} from './craft.js';
import {turned,fittings,solanaPalm,solanaDesk,windowSeat,shade,drape,chair,cafeChair,sofa,table,roundtop,desk,bed,shelves,bottle,art,washroom,cocktail,deckchair,paradise,armchair,bellCart,brassLamp} from './furniture.js';
import {cylinder} from '../solid/kit.js';
import {floorLamp} from '../solid/suites.js';
import {bistro,cane} from './terrace.js';

// The curtain pockets and pendants are carried by the same overhead
// slab. Keep both gathers outside the central view into the shop.
function linenTrack(d,f,e){
 const l=e<0?1.31-f.a:3.017,r=e<0?-3.017:f.a-1.31,z=f.b-.452;
 d(l,3.294,z-.092,r,3.375,z+.097,55);
 for(const edge of [-1,1]){
  const gather=.347+.068*((f.id+4+e+edge)%4);
  const a=edge<0?l:r-gather,b=a+gather;
  drape(d(a,.062,z-.029,b,3.294,z+.034,39));
  for(const j of [0,1]){
   const u=a+gather*(.12+.46*j);
   drape(d(u,.047,z-.086,u+gather*.199,3.294,z-.029,39));
  }
 }
}
function sideDrapes(d,f,e){
 const x=e*(f.a-.409),z=f.b-1.42;
 d(x-.127,3.279,-z,x+.127,3.375,z,55);
 for(const end of [-1,1]){
  const u=end*(z-.47);
  drape(d(x-.038,.041,u-.47,x+.038,3.279,u+.47,39));
  for(let j=-2;j<=2;j++){
   const a=u+j*.188,v=x-e*.078;
   drape(d(v-.04,.03,a-.047,v+.04,3.279,a+.047,39));
  }
 }
}
function lights(s,f,i){
 const d=floorPen(f,i);
 const soft=f.style!=='glass'&&f.style!=='loft';
 // Each group is carried by the slab directly above it. The pendant
 // in a severed corner travels with that corner during a collapse.
 for(const e of [-1,1]){
  for(const k of [-1,1]){
   // Clear the name over reception from the doorway and desk alike.
   // At the signature hotels, light the outer edge of the mural instead.
   const offset=!i&&k<0&&(f.name==='SOLANA'||f.style==='sail')?2.116:0;
   const x=e*(f.a*.5+1.04+offset),z=k*f.b*.51;
   if(doorway(f,i)){
    // Recessed opal lights keep the SAIL letters visible across the pool.
    d(x-.3625,3.325,z-.111,x+.3625,3.375,z+.111,55);
    shade(d(x-.31,3.275,z-.075,x+.31,3.325,z+.075,18));
   }
   else if(!i&&soft){
    // Suspended opal drums. The narrow neck and lower lip catch brass
    // highlights without a staircase of luminous square cross-sections.
    d(x-.022,2.982,z-.022,x+.022,3.375,z+.022,55);
    d(x-.104,2.932,z-.104,x+.104,2.982,z+.104,55);
    d(x-.191,2.874,z-.191,x+.191,2.932,z+.191,55);
    shade(d(x-.174,2.582,z-.174,x+.174,2.874,z+.174,18));
    d(x-.185,2.549,z-.185,x+.185,2.582,z+.185,55);
    shade(d(x-.131,2.513,z-.131,x+.131,2.549,z+.131,18));
   }
   else{
    d(x-.677,3.299,z-.152,x+.677,3.375,z+.152,54);
    d(x-.611,3.273,z-.101,x+.611,3.299,z+.101,soft?18:50);
   }
  }
  if(!i&&soft&&f.use!=='cinema'&&f.use!=='jazz')linenTrack(d,f,e);
  if(!i&&(f.name==='SOLANA'||f.style==='sail'))sideDrapes(d,f,e);
  fit(s,f,d,i+1,'fixture','Pendant lights',e+1);
 }
 for(const e of [-1,1])d(-.535,3.295,e*3.425-.081,.535,3.375,e*3.425+.081,18);
 fit(s,f,d,i+1,'fixture','Landing lights');
}
function wing(s,f,i,e){
 const d=floorPen(f,i),r=floorPen(f,i,2),x=e*(f.a/2+1.1),k=(f.id*37+i*13+e+2)%213;
 const send=(tag,other=d,kind='furniture')=>fit(s,f,other,i,kind,tag,e+1,tag==='Cafe chair');
 return {s,f,i,e,x,d,r,k,send,a:f.a,b:f.b};
}
function frontDesk(d,x,f,main,hotel){
 // A tambour desk with bullnose returns, set back behind a thin
 // bronze shadow line. The ribs follow the curved ends of the carcass.
 const timber=f.style==='sail'?8:40;
 d(x-1.299,0,-.556,x+1.299,.994,.323,timber);
 d(x-1.299,.028,.323,x+1.299,.079,.38,55);
 for(let j=0;j<21;j++){
  const a=x-1.274+j*.124;
  d(a,.079,.323,a+.061,.959,.378,8);
 }
 for(const e of [-1,1])for(let j=0;j<4;j++){
  const u=x+e*(1.349+j*.1),h=.4*Math.sqrt(1-((j+.5)*.25)**2);
  d(u-.05,0,-.156-h,u+.05,.994,-.077+h,timber);
  d(u-.03,.079,-.077+h,u+.03,.959,-.025+h,8);
 }
 bullnose(d,x,.994,-.085,3.61,.091,1.074,.38,55,4);
 if(hotel){
  // Conceal the strip under the overhang rather than drawing light
  // across the front of the timber.
  shade(d(x-1.277,.959,.323,x+1.277,.982,.373,18));
 }
 const shell=(...args)=>{d(...args)[10]=5;};
 bullnose(shell,x,1.085,-.085,3.72,.062,1.139,.404,12,5);
 d(x-.79,1.147,-.13,x-.688,1.321,-.017,55);
 screen(d,x-.75,1.321,-.044,.58,.316);
 d(x+.627,1.147,.056,x+.97,1.176,.348,57);
 cylinder(d,x+.22,1.147,.174,.087,.093,55,5);
 // An open guest book, pen and bell button on the writing ledge.
 d(x+.974,1.147,.056,x+1.262,1.176,.348,57);
 d(x+1.028,1.176,.119,x+1.217,1.193,.143,55);
 d(x+.192,1.24,.146,x+.248,1.286,.202,55);
 if(main){
  brassLamp(d,x-1.28,1.147,.039);
  // White ceramic vase with bird-of-paradise flowers.
  const u=x+1.452;
  cylinder(d,u,1.147,-.104,.087,.197,34,6);
  cylinder(d,u,1.344,-.104,.049,.075,34,5);
  d(u-.014,1.419,-.119,u+.014,1.884,-.089,35);
  for(const e of [-1,1]){
   d(u+e*.085-.071,1.483,-.136,u+e*.085+.071,1.757,-.069,42);
   d(u+e*.043-.029,1.786,-.127,u+e*.043+.029,1.946,-.075,e<0?23:38);
   d(u+e*.126-.054,1.827,-.12,u+e*.126+.054,1.887,-.084,38);
  }
 }
}
function reception({s,d,x,b,k,send,f,i}){
 const main=f.name==='SOLANA'||f.style==='sail',hotel=f.use==='hotel'||f.use==='resort'||f.use==='spa';
 const die=f.name==='SOLANA'?fittings(s,f,i):null;
 if(die)solanaDesk(d,die,x);
 else frontDesk(d,x,f,main,hotel);
 const desk=send('Concierge desk');
 if(die)die.mount(desk);
 const z=-Math.min(b-1.52,b*.51+.492);
 d(x-1.89,0,z-.15,x+1.89,3.375,z,hotel?40:8);
 const field=main?40:hotel?9:12;
 d(x-1.365,.115,z,x+1.365,3.375,z+.04,field);
 if(die){
  // Lit linen gathers below the walnut name board. Slim brass
  // reveals and smoked mirror strips catch the light from the street.
  drape(d(x-1.115,.065,z+.04,x+1.115,2.711,z+.103,39));
  d(x-1.334,2.711,z+.04,x+1.334,2.746,z+.142,55)[10]=6;
  for(const e of [-1,1]){
   const u=x+e*1.233;
   d(u-.108,.066,z+.04,u+.108,2.711,z+.08,47);
   d(u-.0125,.066,z+.08,u+.0125,2.711,z+.113,55)[10]=6;
  }
 }else if(main){
  // A cream stone medallion and a bronze rising sun between slim
  // walnut fins. All of its horizontal strokes end below the name.
  d(x-1.271,.68,z+.04,x+1.271,2.717,z+.083,55);
  d(x-1.227,.725,z+.083,x+1.227,2.671,z+.124,12)[10]=5;
  for(let j=0;j<12;j++){
   const r=.698*Math.sqrt(1-((j+.5)/12)**2);
   d(x-r,1.716+j*.058,z+.124,x+r,1.759+j*.058,z+.148,j<3?8:55);
  }
  for(let j=0;j<3;j++)d(x-.876+j*.126,1.63-j*.078,z+.124,x+.876-j*.126,1.665-j*.078,z+.146,55);
 }else art(d,x,1.13,z+.04,2.52,27,k);
 if(main){
  const gild=(...v)=>{const a=d(...v);a[10]=4;return a;};
  type(gild,f.style==='sail'?'THE SAIL':'SOLANA',x,2.855,z+.04,.303,18,.218);
  d(x-1.337,3.257,z+.04,x+1.337,3.322,z+.196,55);
  shade(d(x-1.288,3.225,z+.071,x+1.288,3.257,z+.151,18));
 }
 for(const e of [-1,1]){
  const a=x+e*1.621;
  if(main&&!die){
   // Extend the lacquered screen towards the side returns, with
   // open space between battens for daylight from the service lane.
   const u=x+e*2.151;
   for(const h of [.056,3.259])d(u-.261,h,z-.107,u+.261,h+.062,z-.033,55);
   for(let j=-2;j<=2;j++){
    const v=u+j*.115;
    d(v-.033,0,z-.033,v+.033,3.375,z+.083,8);
   }
  }
  if(hotel){
   drape(d(a-.226,.046,z,a+.226,3.375,z+.04,39));
   d(a-.128,1.72,z+.04,a+.128,2.684,z+.083,55);
   d(a-.093,1.767,z+.083,a+.093,2.627,z+.112,40);
   const light=d(a-.067,1.804,z+.112,a+.067,2.593,z+.164,18);
   light[10]=3;light[8]=.065;
  }else d(a-.065,.115,z,a+.065,3.375,z+.054,55);
 }
 send('Lobby mural',d,'wall');
 if(die){
  for(const e of [-1,1]){
   solanaPalm(d,die,x+e*1.757,z+.803,e<0?1.942:2.167,e);
   die.mount(send('Lobby pots'));
  }
 }else{
  paradise(d,x-1.47,0,z+.741,hotel?1.655:1.41,k,main);
  paradise(d,x+1.47,0,z+.839,main?1.957:1.41,k+1,main);
  if(main)floorLamp(d,x-2.162,z+1.655,k);
  send('Lobby pots');
 }
 chair(d,x,-1.27,46,.729);send('Reception chair');
}
function lounge({d,r,k,x,send,f,i},z=0){
 const m=doorway(f,i)?[46,62,35,38][k%4]:!i?60:[46,39,60,39][k%4];
 d(x-1.633,0,z-1.43,x+1.633,.0125,z+1.87,48);
 sofa(d,x,z-1,m,2.74,.0125);send('Velvet sofa');
 table(d,x,z+.253,1.45,.477,45,.0125);
 cocktail(d,x+.31,.477,z+.283,23);
 d(x-.49,.477,z+.08,x-.155,.511,z+.398,57);
 d(x-.45,.511,z+.136,x-.188,.529,z+.301,doorway(f,i)?62:k%2?35:46);
 if(!i){
  d(x-.414,.529,z+.23,x-.22,.545,z+.253,57);
  d(x-.414,.529,z+.176,x-.269,.545,z+.196,57);
  cocktail(d,x+.098,.477,z+.122,35);
 }
 send('Cocktail table');
 if(!i){
  // The feet clear the pile of the rug. Hoteliers keep an extra
  // folded pool towel over the outside arm of a pair of club chairs.
  const seat=(l,y,a,h,t,b,m)=>r(l,y+.0125,a,h,t+.0125,b,m);
  for(const delta of [-.865,.865])armchair(seat,-x+delta,-z-1.55,46,delta<0&&f.use==='resort');
 }else for(const delta of [-.865,.865])chair(r,-x+delta,-z-1.55,39,.79,0,.0125);
 send('Club chairs',r);
 paradise(d,x+1.29,.0125,z+.171,1.24,k);send('Fan palm');
}
function bar({d,x,k,send,f,i},z=0){
 const sky=doorway(f,i),signature=sky||f.use==='jazz',finish=sky?clubFinish(d):d;
 if(sky)clubShelf(d,x,z-1.95,1.66,.25);
 else shelves(d,x,z-1.811,k,true,3.32);
 if(signature&&!sky){
  // A deep teal panel carries the raised brass letters. Warm strips on
  // the shelf lips light the bottles without extending into the glass.
  d(x-1.66,2.14,z-2.001,x+1.66,2.988,z-1.888,35);
  d(x-1.69,2.988,z-2.012,x+1.69,3.05,z-1.796,55);
  const name=f.name;
  type(d,name,x,2.428,z-1.888,Math.min(.384,3.046/name.length),18,.19);
  for(let j=0;j<5;j++){
   const h=.08+j*.49;
   d(x-1.58,h,z-1.597,x+1.58,h+.0375,z-1.566,j%2?55:18);
  }
 }
 send('Back bar');
 d(x-1.73,0,z-.439,x+1.73,1.023,z+.409,35);
 for(let j=0;j<29;j++)d(x-1.687+j*.118,.06,z+.409,x-1.636+j*.118,.978,z+.447,9);
 bullnose(finish,x,1.023,z,3.83,.085,1.181,.345,sky?12:45,6);
 d(x-1.713,.17,z+.575,x+1.713,.21,z+.635,55);
 for(const e of [-1,1])d(x+e*1.49-.025,.17,z+.447,x+e*1.49+.025,.21,z+.575,55);
 for(let j=0;j<4;j++)cocktail(d,x-1.1+j*.73,1.108,z+.19,j%2?23:38);
 if(signature){
  for(const e of [-1,1])brassLamp(d,x+e*1.537,1.108,z-.108);
  d(x-1.702,.978,z+.409,x+1.702,1.023,z+.478,55);
  d(x-1.702,.013,z+.409,x+1.702,.06,z+.468,55);
  d(x-1.691,.992,z+.478,x+1.691,1.02,z+.501,18);
 }
 send('Marble bar');
 for(const e of [-1,0,1]){
  const X=x+e*.956;
  d(X-.184,0,z+.942,X+.184,.085,z+1.311,55);
  d(X-.045,.085,z+1.094,X+.045,.673,z+1.186,55);
  cylinder(finish,X,.673,z+1.14,.238,.116,46,5);
 }
 send('Brass stools');
}
function dining({d,r,x,send,b,f,i,e,s},outside=false){
 for(const j of [-1,1]){
  const z=outside?b+1.087:j*(b*.465),u=outside?x+1.02*j:x;
  roundtop(d,u,z,28,outside&&j===e);
  if(outside){
   // A menu card in a brass rail, facing the promenade.
   d(u-.344,.762,z+.088,u-.116,.794,z+.176,55);
   d(u-.327,.794,z+.127,u-.133,1.026,z+.148,57);
   d(u-.301,.955,z+.148,u-.159,.984,z+.163,f.canopy);
   for(let q=0;q<3;q++)d(u-.306,.846+q*.033,z+.148,u-.174+q*.012,.859+q*.033,z+.163,43);
  }
  const top=send('Bistro table');
  if(outside){
   bistro(s,top,f,i,u,z);
   cafeChair(d,u,z-.66,46,.54);
   cane(s,send('Cafe chair'),f,i,0,u,z-.66,.54,46);
   if(j===e){
    const turn=e<0?1:3,side=floorPen(f,i,turn);
    cafeChair(side,e*z,-e*u-.84,39,.58);
    cane(s,send('Cafe chair',side),f,i,turn,e*z,-e*u-.84,.58,39);
   }
  }else{
   chair(d,u,z-.809,46,.57);chair(r,-u,-z-.838,35,.62);send('Cafe chair');send('Cafe chair',r);
   chair(d,u-.88,z-.221,62,.61);send('Wicker chair');
  }
 }
}
function salon({d,x,b,send}){
 for(let i=0;i<2;i++){
  const z=b*.38*(i?1:-1);
  deckchair(d,x-.654,z,62);deckchair(d,x+.654,z,38);send('Loungers');
  table(d,x,z+.17,.39,.484,9);cocktail(d,x,.484,z+.17,35);send('Spa table');
 }
}
function market({d,x,k,b,send},use){
 const z=-b+1.57;
 shelves(d,x,z,k,use==='market'||use==='gelato',3.321);
 send('Display shelves');
 for(let j=0;j<3;j++){
  const u=x+(j-1)*1.099;
  if(use==='surf'){
   for(let v=0;v<21;v++){
    const a=(v+.5)/21,w=Math.sqrt(a*(1-a))*.743;
    d(u-w,.05+v*.112,.08,u+w,.05+(v+1)*.112,.19,[62,38,23][j]);
   }
   d(u-.045,.118,.19,u+.045,2.335,.207,39);
   d(u-.36,0,-.06,u+.36,.05,.312,9);
  }else if(use==='art'){
   d(u-.356,0,-.23,u+.356,.755,.39,28);
   for(let q=0;q<9;q++){
    const t=u+.115*Math.sin(q*.81+j),a=.12+.11*Math.sin(q*.49);
    d(t-a,.755+q*.123,-.111,t+a,.755+(q+1)*.123,.225,j%2?55:62);
   }
  }else if(use==='boutique'){
   d(u-.413,0,-.21,u+.413,.068,.215,55);
   d(u-.03,.068,0,u+.03,1.77,.059,55);
   d(u-.412,1.77,-.01,u+.412,1.86,.08,55);
   d(u-.196,.69,.08,u+.196,1.39,.276,[62,38,35][j]);
   d(u-.326,1.39,.08,u+.326,1.795,.276,[62,38,35][j]);
  }else{
   d(u-.54,0,-.461,u+.54,.563,.433,34);
   d(u-.54,.563,.405,u+.54,1.112,.45,10);
   d(u-.54,1.112,-.457,u+.54,1.154,.449,47);
   for(let a=0;a<4;a++){
    const c=u-.37+.248*a;
    d(c-.096,.563,-.157,c+.096,.746,.323,[23,62,38,35,46,39][(k+a+j)%6]);
   }
  }
  send(use==='surf'?'Surfboard':use==='art'?'Sculpture':'Display case');
 }
}
function stage(w,film){
 const {d,x,b,k,send,f,i}=w;
 const z=-b+1.39;
 d(x-2.025,0,z-.135,x+2.025,.324,z+2.084,40);
 if(doorway(f,i)){
  // A bronze valance and velvet folds frame the illuminated sundown.
  // The weave supplies the close pleats between the heavier gathers.
  d(x-2.024,3.24,z-.154,x+2.024,3.375,z+.149,55);
  drape(d(x-2.024,.324,z-.154,x+2.024,3.24,z,46));
  for(let j=0;j<9;j++)drape(d(x-1.931+j*.45,.324,z,x-1.668+j*.45,3.24,z+.097,46));
 }else{
  d(x-2.024,.324,z-.154,x+2.024,3.24,z,38);
  for(let j=0;j<21;j++)d(x-1.98+j*.19,.324,z,x-1.875+j*.19,3.24,z+.097,32);
 }
 if(film){
  d(x-1.843,.67,z+.097,x+1.843,2.925,z+.16,56);
  d(x-1.763,.75,z+.16,x+1.763,2.835,z+.189,39);
  art(d,x,.82,z+.189,2.89,62,k);
  send('Cinema screen',d,'fixture');
  for(let j=0;j<3;j++)for(let u=-1;u<=1;u++){
   const a=x+u*1.073,v=-.11+1.235*j;
   d(a-.442,0,v-.41,a+.442,.458,v+.41,38);
   d(a-.442,.458,v+.233,a+.442,1.127,v+.41,38);
   for(let e of [-1,1])d(a+e*.42-.067,.458,v-.371,a+e*.42+.067,.669,v+.233,40);
  }
  send('Cinema seats');
 }else{
  for(const e of [-1,1]){
   const a=x+e*1.55;
   d(a-.328,.324,z+.308,a+.328,1.726,z+.971,56);
   for(let j=0;j<2;j++)d(a-.214,.52+.57*j,z+.971,a+.214,.949+j*.57,z+1.006,11);
  }
  d(x-.91,.324,z+.452,x+.91,1.24,z+1.389,56);
  for(let j=0;j<26;j++){
   const u=x-.832+j*.064;
   d(u,1.24,z+1.135,u+.061,1.284,z+1.42,39);
   if(j%7!==2&&j%7!==6)d(u+.036,1.284,z+1.152,u+.078,1.339,z+1.294,29);
  }
  d(x+1.061,.324,z+1.51,x+1.093,1.922,z+1.542,54);
  d(x+1.025,1.922,z+1.496,x+1.136,2.046,z+1.72,56);
  send('Piano stage',d,'fixture');
  // A golden sunset above the piano, in front of the velvet curtains.
  if(f.use==='jazz'||doorway(f,i)){
   for(let j=0;j<14;j++){
    const r=.702*Math.sqrt(1-((j+.5)/14)**2);
    d(x-r,1.933+j*.06,z+.097,x+r,1.979+j*.06,z+.139,j<5?52:18);
   }
   for(let j=0;j<3;j++)d(x-.85+j*.087,1.876-.078*j,z+.097,x+.85-j*.087,1.915-.078*j,z+.143,55);
   send('Sundown',d,'fixture');
  }
  if(!doorway(f,i)){
   if(f.use==='jazz')cocktailPair(w,1.895);
   else{roundtop(d,x,1.885);chair(w.r,-x,-2.722,38);send('Jazz table');send('Jazz chair',w.r);}
  }
 }
}
function vault({d,x,b,send}){
 const z=-b+2.6;
 d(x-1.913,0,z-.41,x+1.913,3.375,z,6);
 d(x-1.384,0,z,x+1.384,2.781,z+.17,11);
 for(let j=0;j<22;j++){
  const v=(j+.5)/11-1,h=Math.sqrt(1-v*v)*1.186;
  d(x-h,.234+j*.107,z+.17,x+h,.234+(j+1)*.107,z+.25,54);
 }
 for(let j=0;j<16;j++){
  const t=Math.PI*j/8,a=x+.67*Math.cos(t),y=1.415+.67*Math.sin(t);
  d(a-.069,y-.069,z+.25,a+.069,y+.069,z+.37,55);
 }
 d(x-.074,.998,z+.25,x+.074,1.864,z+.44,56);
 for(const e of [-1,1])d(x+e*.28-.206,1.353,z+.31,x+e*.28+.206,1.496,z+.44,56);
 send('Safe door',d,'wall');
 table(d,x,1.14,3.361,1.1,45);screen(d,x,1.1,1.123,.632,.479);
 for(let e of [-1,1])for(let j=0;j<5;j++)d(x+.885*e-.28,1.1+.064*j,.948,x+.885*e+.28,1.162+.064*j,1.228,23);
 send('Bullion counter');
}
function boardroom({d,x,k,b,f,i,send}){
 // Two brass trestles with a walnut raceway and six water glasses.
 for(const e of [-1,1]){
  const z=e*1.31;
  d(x-.555,0,z-.098,x+.555,.042,z+.098,55);
  d(x-.397,.042,z-.051,x+.397,.711,z+.051,40);
 }
 d(x-.682,.711,-2.086,x+.682,.802,2.086,k%2?9:40);
 d(x-.063,.802,-1.901,x+.063,.823,1.901,55);
 for(let j=-1;j<=1;j++)for(const e of [-1,1]){
  const u=x+e*.427,z=j*1.305,paper=j||e<0?57:63;
  d(u-.164,.802,z-.187,u+.164,.823,z+.187,paper);
  d(u-.115,.823,z-.084,u+.115,.84,z-.06,33);
  cocktail(d,u,.802,z+.339,62);
 }
 send('Conference table');
 for(const e of [-1,1]){
  const side=floorPen(f,i,e<0?1:3);
  for(let j=-1;j<=1;j++)chair(side,j*1.305,-e*x-1.084,k%3?43:46,.714);
  send('Executive seats',side);
 }
 const z=-b+1.473;
 d(x-1.641,0,z-.193,x+1.641,2.979,z-.065,40);
 screen(d,x,.897,z,3.114,1.756);
 for(let j=0;j<15;j++){
  const a=x-1.352+j*.185;
  const high=1.274+.054*j+.239*Math.sin((k+j)*.931);
  d(a,1.078,z+.013,a+.124,Math.max(1.164,high),z+.038,j%5===1?27:62);
 }
 d(x-1.423,1.03,z+.013,x+1.425,1.067,z+.042,41);
 send('Financial display',d,'fixture');
}
function workplace({d,x,k,b,send,r},broadcast=false){
 for(let j of [-1,1]){
  const z=j*b*.426;
  desk(d,x,z,broadcast||j===1,k+j+1);send('Workstation');
  chair(r,-x,-z-.811,46);send('Office chair',r);
 }
 if(broadcast){
  for(const e of [-1,1])d(x+e*1.085-.05,0,-b+1.013,x+e*1.085+.05,1.29,-b+1.12,54);
  screen(d,x,1.29,-b+1.12,2.97,1.6);send('Studio monitor',d,'fixture');
  for(let j=0;j<4;j++){
   const u=x-1.31+j*.85;
   d(u-.295,0,-.176,u+.295,1.329,.18,56);
   for(let a=0;a<5;a++)d(u-.214,.284+a*.191,.18,u+.205,.328+a*.191,.204,a%2?53:50);
  }
  send('Sound rack');
 }else{
  table(d,x,-.313,2.27,.845,34);
  for(let i=-2;i<=2;i++)d(x-.116+i*.377,.845,-.452,x+.116+i*.377,.86+.031*((k+i)%4),-.104,i===0?63:57);
  send('Proof table');
 }
}
function suite(w){
 const {d,r,x,k,b,e,a,send}=w;
 // Recessed entrance with a real gap from the hall and a separate
 // bathroom. The hotel linen is independent of the concrete and glass.
 const u=e*2.55,opening=.695,edge=b-.85-(w.f.floors>12?.325:w.f.floors>7?.2875:.2375);
 d(u-.064,0,-edge,u+.064,3.375,-opening-.075,49);
 d(u-.064,0,opening+.075,u+.064,3.375,edge,49);
 d(u-.064,2.397,-opening-.075,u+.064,3.375,opening+.075,49);
 for(const side of [-1,1]){
  const z=side*(opening+.0375);
  d(u-.097,0,z-.0375,u+.097,2.397,z+.0375,8);
 }
 send('Suite entrance',d,'wall');
 const z=b-2.357;
 bed(d,x,z,k);
 art(d,x,1.293,z-.98,1.83,w.f.paint,k);send('King bed');
 // Two arrangements at the back. The partition ends before the aisle.
 if(k%3!==0){
  washroom(d,x,-b+1.682,e,k);send('En suite',d,'wall');
  d(x-1.469,0,-b+2.791,x+.327,2.71,-b+2.931,49);
  d(x+.327,2.24,-b+2.791,x+1.512,2.71,-b+2.931,49);
  send('Bath partition',d,'wall');
 }else{
  desk(d,x,-b+1.484,false,(k/3)|0);chair(r,-x,b-2.281,46);
  send('Writing table');send('Desk chair',r);
 }
 if(b>5.3){
  const v=x+e*(a*.5-1.961);
  d(v-.328,0,-1.204,v+.328,2.362,.829,8);
  for(let j=0;j<3;j++)d(v-e*.353-.025,.109,-1.144+j*.64,v-e*.353+.025,2.258,-.545+j*.64,9);
  send('Built-in closet');
  table(d,x,.19,1.41,.684,k%2?40:9);
  if(k%3===1){
   // A leather folio, its sheet of hotel stationery and a pen.
   d(x-.282,.684,.038,x+.181,.719,.347,60);
   d(x-.264,.719,.059,x+.155,.734,.328,57);
   d(x+.083,.734,.097,x+.105,.751,.263,55);
  }else{
   cocktail(d,x+.218,.684,.191,k%2?23:35);
   d(x-.254,.684,.088,x-.081,.715,.294,57);
  }
  send('Tea tray');
 }
}
function apartment(w){
 const {d,x,send,b}=w;
 const z=-b+1.604;
 d(x-1.81,0,z-.36,x+1.81,.897,z+.36,9);
 d(x-1.88,.897,z-.38,x+1.88,.968,z+.39,45);
 d(x-1.81,.968,z-.331,x+1.81,1.561,z-.268,34);
 for(let j=0;j<4;j++){
  const u=x-1.309+j*.865;
  d(u-.416,1.561,z-.331,u+.416,2.45,z+.111,41);
  d(u-.095,1.644,z+.111,u+.11,1.681,z+.145,55);
  d(u-.416,.083,z+.36,u+.416,.818,z+.389,40);
 }
 d(x-.512,.968,z-.234,x+.164,1.017,z+.313,56);
 bottle(d,x+1.15,.968,z,35);bottle(d,x+.973,.968,z+.032,62);send('Kitchen');
 lounge(w,.48);
}
function cocktailPair({d,x,f,i,k,send},z){
 roundtop(d,x,z);send('Cocktail coupe');
 // Rotate the leather seats onto the table's axis, looking across the
 // drinks to one another. One of the guests left a striped towel.
 for(const e of [-1,1]){
  const side=floorPen(f,i,e<0?1:3);
  armchair(side,e*z,-e*x-1.098,k%2?9:46,e<0);
  send('Leather armchair',side);
 }
}
// The finish travels with the material when a piece breaks loose.
// Ivory terrazzo on the counters, saddle leather on the cushions.
function clubFinish(d){
 return (...args)=>{
  const piece=d(...args);
  if(piece[6]===12||piece[6]===46)piece[10]=5;
  return piece;
 };
}
function poolWindow({f,d,i,s,b}){
 // A laminated guard clamped into a continuous brass shoe. The clear
 // return meets the doorway. Keep the same open rectangle above it
 // for shots at the pool, and the same glass height against a fall.
 const door=3.44,l=door+.075,r=door+(f.a-door)/3-.0375;
 d(door-.05,0,b-.18,r,.0375,b,55)[10]=6;
 d(l,.0375,b-.1,r,.975,b-.075,10);
 d(door-.05,.0375,b-.1,l,3.1125,b-.075,10);
 d(door,3.17,b-.18,r,3.375,b,f.paint);
 d(door,3.1125,b-.1375,r,3.17,b-.0375,55)[10]=6;
 fit(s,f,d,i,'sash','Pool overlook',2);
 // Stack the linen beside the bar, beyond the fixed glass joint.
 // The track and its folds stay on the soffit during a collapse.
 d(l,3.325,b-.388,r+.91,3.375,b-.225,55)[10]=6;
 for(let j=0;j<3;j++){
  const x=r+.60+.075*j,z=b-.28125-.05*(j%2);
  drape(d(x,.05+.0125*j,z-.03125,x+.075,3.325,z+.03125,39));
 }
 fit(s,f,d,i+1,'fixture','Sheer curtain',2);
}
// Glazed bottle-green wall and bronze framing. Leave some air
// between the groups of bottles so the shelf lights reach the bar.
function clubShelf(d,x,z,r,shift=0){
 d(x-r,0,z-.1125,x+r,3.375,z,35);
 d(x-r,0,z,x+r,.9,z+.55,40);
 d(x-r-.0375,.9,z,x+r+.0375,.9625,z+.6,55);
 for(const e of [-1,1]){
  const u=x+(r-.05)*e;
  d(u-.05,.9625,z,u+.05,3.375,z+.3625,55);
 }
 // The tighter east inscription is clear of the pool door from both lounges.
 type(d,'SAIL',x+shift,2.565,z,shift?.35:.413,18,shift?.125:.224);
 for(let j=0;j<3;j++){
  const h=.9625+.49*j;
  d(x-r+.1,h,z,x+r-.1,h+.0625,z+.3375,9);
  shade(d(x-r+.1,h,z+.3375,x+r-.1,h+.0375,z+.3625,18));
  for(let k=0;k<5;k++){
   const u=x+(k-2)*(r-.525)*.5+.094*((k+j)%3-1);
   bottle(d,u,h+.0625,z+.19,[35,63,33,35,34,32][(j*3+k)%6]);
  }
 }
}
// Each lamp, bottle and glass is made in sections. Ends that have been
// broken off revert independently to their remaining physical material.
function readingLamp(d,die,x,y,z){
 const foot=die.fit(d,x,y,z,turned(8,[[.113,0,-12,55],[.112,.021,26,55],
  [.026,.043,49,55],[.013,.061,0,55],[.013,.414,0,55]]));
 cylinder(foot,x,y,z,.1125,.025,55,5);
 foot(x-.036,y+.025,z-.036,x+.036,y+.0625,z+.036,55);
 foot(x-.016,y+.0625,z-.016,x+.016,y+.4125,z+.016,55);
 // The opal diffuser comes just proud of the brass shade so its
 // warm lip stays visible from the higher, standing viewpoint.
 const lamp=die.fit(d,x,y,z,turned(20,[[.16,.4125,-38,18,4],[.18,.444,-24,55],
  [.188,.454,0,55],[.173,.511,26,55],[.132,.56,48,55],[.067,.593,72,55],[.021,.6,86,55]]));
 cylinder((...v)=>shade(lamp(...v)),x,y+.4125,z,.156,.0375,18,5);
 for(let j=0;j<3;j++){
  const r=[.186,.157,.102][j];
  cylinder((...v)=>{lamp(...v)[8]=.056;},x,y+.45+.05*j,z,r,.05,55,5);
 }
}
function crystal(d,die,x,y,z,amber){
 // Leave real transparent crystal between the foot and the open rim.
 // The outer lip turns the sky reflection over the glass. A dark pour
 // gets a thinner foot and a second band of honey colour at its surface.
 const fill=amber?.064:.013,h=amber?.133:.159;
 const base=die.fit(d,x,y,z,turned(8,amber?
  [[.066,0,-14,55],[.066,.012,50,55],[.041,.014,30,24],[.042,.05,0,31],[.044,fill,38,23]]:
  [[.057,0,-4,55],[.057,fill,24,55]]));
 base(x-.05,y,z-.05,x+.05,y+.013,z+.05,55);
 if(amber)base(x-.042,y+.013,z-.042,x+.042,y+fill,z+.042,23);
 cylinder(d,x,y+fill,z,.043,h-fill-.0125,10,3);
 const rim=die.fit(d,x,y,z,turned(10,[[.046,h-.0125,-16,54],[.046,h,31,54],
  [.043,h,112,54]],0,0,true));
 rim(x-.044,y+h-.0125,z-.044,x+.044,y+h,z+.044,54)[8]=.035;
}
function decanter(d,die,x,y,z,m){
 const cut=die.fit(d,x,y,z,turned(6,[[.054,0,-14,m],[.057,.069,0,57],
  [.057,.151,0,m],[.055,.201,22,m],[.024,.235,47,m],
  [.021,.306,0,55],[.026,.337,15,55]]));
 bottle(cut,x,y,z,m);
}
function sundries(d,die){
 readingLamp(d,die,6.275,1.1,-6.4125);
 const vase=die.fit(d,6.74,1.1,-6.8625,turned(10,[[.123,0,-28,35],
  [.177,.192,-6,35],[.154,.372,19,55],[.167,.413,21,35]]));
 paradise((...a)=>(a[6]===35||a[6]===55?vase:d)(...a),6.74,1.1,-6.8625,.925,4);
 crystal(d,die,6.59,1.1,-6.4375,true);
 crystal(d,die,5.92,1.1,-6.45,false);
 decanter(d,die,6.46,1.1,-6.6125,35);
 decanter(d,die,6.117,1.1,-6.627,40);
}
function cocktailPedestal(d,die){
 const x=6.65,z=-4.25;
 const base=die.fit(d,x,0,z,turned(8,[[.231,0,-5,55],[.224,.042,52,55],
  [.064,.068,55,55],[.035,.104,2,55],[.028,.641,0,55],[.115,.692,-55,55]]));
 base(x-.2125,0,z-.2125,x+.2125,.05,z+.2125,55);
 base(x-.04,.05,z-.0375,x+.04,.6875,z+.0375,55);
 // The brass band is spun into the edge beneath the polished slab.
 const top=die.fit(d,x,0,z,turned(28,[[.389,.6875,-38,55],[.422,.705,-6,55],
  [.427,.746,3,12,5],[.422,.768,46,12,5],[.412,.7735,84,12,5]]));
 cylinder(top,x,.6875,z,.418,.04,55,7);
 cylinder(clubFinish(top),x,.7275,z,.427,.046,12,9);
 crystal(d,die,x-.09,.7735,z-.199,true);
 crystal(d,die,x+.065,.7735,z+.043,false);
 const cup=die.fit(d,x-.0875,.7735,z+.225,turned(8,[[.078,0,-38,55],
  [.097,.052,-3,55],[.092,.06,79,55],[.084,.055,155,55],[.068,.018,129,55]]));
 cylinder(cup,x-.0875,.7735,z+.225,.096,.0625,55,5);
}
function westBar(w){
 const {f,i,send}=w;
 // The rounded end of the counter, lamp and leaves frame the first
 // shot at the glass. The long face runs parallel to the pool.
 const d=floorPen(f,i,3),finish=clubFinish(d),die=fittings(w.s,f,i,3);
 const x=4.0625,z=-6.875;
 clubShelf(d,x,-9.25,2.5);
 send('Back bar',d);
 // Stop the wood flutes against the two bronze bands. The last six
 // wrap around the window end, where the stone projects over them.
 d(1.45,0,z-.4625,6.2625,1.025,z+.4625,40);
 for(let j=0;j<37;j++){
  const a=1.4875+j*.13;
  d(a,.075,z+.4625,a+.0625,.9625,z+.5,9);
 }
 for(let j=0;j<6;j++){
  const a=6.2625+j*.08125,k=.4625*Math.sqrt(1-((j+.5)/6)**2);
  d(a,0,z-k,a+.08125,1.025,z+k,40);
  d(a+.0125,.075,z+k,a+.0625,.9625,z+k+.0375,9);
 }
 d(1.45,.0125,z+.4625,6.2625,.075,z+.5125,55);
 d(1.45,.9625,z+.4625,6.2625,1.025,z+.525,55);
 shade(d(1.45,.9875,z+.525,6.2625,1.025,z+.55,18));
 const slab=die.fit(finish,x+.1,1.025,z,turned(20,[[.534,0,-38,55],
  [.5575,.0225,0,12,5],[.552,.07,41,12,5],[.539,.075,79,12,5]],2.31125,.0675));
 bullnose(slab,x+.1,1.025,z,5.7375,.075,1.25,.5575,12,7);
 d(1.65,.2,z+.6375,6.125,.2375,z+.675,55);
 for(const u of [1.725,5.975])d(u,.2,z+.5,u+.05,.2375,z+.6375,55);
 sundries(d,die);
 die.mount(send('Marble bar',d));
 for(const u of [1.875,2.9125,3.95]){
  const v=-5.74;
  cylinder(d,u,0,v,.196,.051,55,5);
  d(u-.039,.051,v-.039,u+.039,.678,v+.039,55);
  cylinder(d,u,.678,v,.243,.049,55,5);
  cylinder(finish,u,.727,v,.232,.075,46,5);
 }
 send('Brass stools',d);
 // A striped towel over the near arm and two drinks on a small
 // pedestal at the window. The pair leave a path to the gallery.
 const seat=fittings(w.s,f,i);
 windowSeat(clubFinish(w.d),seat,3.475,5.96);
 seat.mount(send('Leather armchair'));
 cocktailPedestal(d,die);
 die.mount(send('Cocktail coupe',d));
 poolWindow(w);
}
// A low ivory settee looks into the glass end of the pool. The brass
// legs and soft wash under the seat are clear of the landing aisle.
function windowBooth({d,x,send},z){
 sofa(d,x,z,39,3.1125);
 shade(d(x-1.2625,.105,z+.3225,x+1.2625,.145,z+.39,18));
 send('Ivory banquette');
 const a=z+1.28;
 for(const e of [-1,1]){
  const u=x+e*.675;
  d(u-.051,0,a-.234,u+.051,.41,a+.234,55);
 }
 bullnose(clubFinish(d),x,.41,a,1.975,.0625,.7125,.275,12,4);
 cocktail(d,x+.4125,.4725,a+.082,23);
 d(x-.5375,.4725,a-.1125,x-.15,.513,a+.144,35);
 d(x-.525,.513,a-.1,x-.1625,.535,a+.131,57);
 send('Cocktail table');
}
function skyClub(w){
 const {d,x,e,b,k,send,s,f,i}=w;
 if(e<0){
  stage(w,false);
  lounge(w,.127);
  if(f.side===3)windowBooth(w,b-2.8125);
  else cocktailPair(w,b-1.54);
 }else if(f.side===1){
  westBar(w);
  windowBooth(w,-b+1.875);
 }else{
  bar(w,b-3.564);
  cocktailPair(w,-b+2.963);
 }
 // Garden columns frame the glass, leaving the bridge entrance open.
 for(const a of [-1,1]){
  if(e>0&&f.side===1&&a<0)continue;
  const u=x+2.547*a,z=e<0?b-2.389:f.side===1?.47:b-3.891;
  paradise(d,u,0,z,1.878,k+(a<0?1:0));send('Poolside palm');
  d(u-.039,2.959,z-.039,u+.039,3.375,z+.039,55);
  d(u-.196,2.885,z-.196,u+.196,2.959,z+.196,55);
  d(u-.153,2.847,z-.153,u+.153,2.885,z+.153,18);
  fit(s,f,d,i+1,'fixture','Gallery light',e+1);
 }
}
function arrival({d,x,b,send,f,s}){
 if(f.style==='villa')return;
 const z=b-2.106;
 bellCart(d,x,z,f.canopy);
 send('Bell cart');
 // Tiered opal and brass halo, clear of both the door and the stairs.
 for(const e of [-1,1])d(e*.596-.019,2.986,z-.019,e*.596+.019,3.375,z+.019,55);
 cylinder(d,0,2.912,z,.707,.074,55,15,.518);
 cylinder(d,0,2.824,z,.676,.088,18,15,.541);
 cylinder(d,0,2.78,z,.661,.044,55,15,.549);
 fit(s,f,d,1,'fixture','Opal chandelier');
}
function ground(w){
 const {f,e}=w;
 switch(f.use){
  case 'bank':return e<0?vault(w):workplace(w);
  case 'studio':return e<0?stage(w,false):workplace(w,true);
  case 'cinema':return e<0?stage(w,true):bar(w);
  case 'jazz':return e<0?stage(w,false):bar(w);
  case 'spa':return e<0?salon(w):reception(w);
  case 'cafe':return e<0?dining(w):bar(w);
  case 'market':case 'boutique':case 'surf':case 'art':case 'gelato':
   return e<0?market(w,f.use):f.use==='gelato'?dining(w):reception(w);
  default:if(e<0){reception(w);arrival(w);}else lounge(w);
 }
}
export function furnish(s,f,i){
 lights(s,f,i);
 for(const e of [-1,1]){
  const w=wing(s,f,i,e);
  if(!i){
   ground(w);
   if(f.style==='deco'||f.style==='villa')dining(w,true);
  }else if(doorway(f,i))skyClub(w);
  else if(f.style==='glass'){
   if(i%4===2)e===1?lounge(w):boardroom(w);
   else workplace(w,f.use==='studio'&&i%3===1);
  }
  else if(f.style==='theatre')e<0?stage(w,true):lounge(w);
  else if(f.style==='loft')i%2&&e>0?workplace(w):apartment(w);
  else if(i===f.floors-1&&f.floors>=4||f.style==='villa'||f.style==='sail'&&i%4===3)e<0?apartment(w):lounge(w);
  else suite(w);
 }
}
