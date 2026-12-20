import {mountTitle} from '../solid/clockwork.js';
import {yAt} from './plan.js';
import {heliconia} from './botanical.js';
import {screen} from './craft.js';
import {cylinder} from '../solid/kit.js';
import {mug} from '../solid/suites.js';

// Small groups are sent as separate solids. A bar stool or a bookcase
// can be lifted without taking the upholstery from across the room.
export function chair(d,x,z,m=46,w=.6,y=0,foot=0){
 // The rear stiles carry the back above the seat. The open space below
 // it stays visible between the brass uprights at a distance.
 for(const e of [-1,1]){
  const a=x+e*w*.38;
  d(a-.025,y+foot,z+.175,a+.025,y+.425,z+.225,55);
  d(a-.025,y+foot,z-.27,a+.025,y+.679,z-.22,55);
 }
 d(x-w/2,y+.425,z-.22,x+w/2,y+.529,z+.27,m);
 d(x-w*.455,y+.679,z-.27,x+w*.455,y+.951,z-.182,m);
}
// Bent beech with a woven insert. One continuous linen screen takes the
// light between the rails instead of a picket of bright wooden bars.
export function cafeChair(d,x,z,ink=46,w=.54){
 const r=w/2-.055,tone=ink===39?40:8;
 for(const e of [-1,1]){
  const a=x+r*e;
  for(const j of [-1,1]){
   const u=z+j*.2;
   d(a-.022,0,u-.022,a+.022,.069,u+.022,55);
   d(a-.022,.069,u-.022,a+.022,.425,u+.022,tone);
  }
  d(a-.01875,.151,z-.178,a+.01875,.18,z+.178,9);
  d(a-.021,.505,z-.221,a+.021,.862,z-.179,tone);
 }
 d(x-r+.022,.191,z-.219,x+r-.022,.219,z-.18,9);
 bullnoseSeat(d,x,.425,z,w,.042,.506,tone);
 d(x-w/2+.024,.467,z-.228,x+w/2-.024,.505,z+.228,ink);
 d(x-r+.021,.606,z-.221,x+r-.021,.641,z-.18,tone);
 d(x-r+.021,.641,z-.217,x+r-.021,.862,z-.188,39);
 // Recessed shoulders on the bow leave a small reveal under its crown.
 for(const e of [-1,1]){
  const u=x+e*r*.74;
  d(u-r*.26-.01,.862,z-.221,u+r*.26+.01,.921,z-.178,tone);
 }
 d(x-r*.48+.01,.862,z-.214,x+r*.48-.01,.921,z-.191,39);
 d(x-r*.83,.921,z-.223,x+r*.83,.958,z-.176,tone);
}
export function sofa(d,x,z,m=46,w=2.26,foot=0){
 for(const u of [-1,1]){
  const a=x+u*(w*.5-.105);
  d(a-.078,foot,z-.282,a+.078,.145,z+.282,55);
  d(x+u*(w*.5-.097)-.097,.279,z-.422,x+u*(w*.5-.097)+.097,.71,z+.425,m);
 }
 d(x-w*.5,.145,z-.42,x+w*.5,.279,z+.426,40);
 d(x-w*.5+.195,.279,z-.42,x+w*.5-.195,.906,z-.24,m);
 for(const e of [-1,1]){
  const a=(w-.415)/4,u=x+e*(a+.004);
  d(u-a,.279,z-.237,u+a,.487,z+.436,m);
  d(u-a,.487,z-.234,u+a,.858,z-.093,m);
  d(u+e*a*.65-.135,.487,z-.093,u+e*a*.65+.135,e===1?.803:.733,z+.076,e===1?39:m===60?46:60);
 }
}
export function cocktail(d,x,y,z,mat){
 // A heavy, clear base and a twist on the lip of the glass.
 d(x-.054,y,z-.054,x+.054,y+.0375,z+.054,10);
 d(x-.048,y+.0375,z-.048,x+.048,y+.124,z+.048,mat);
 d(x+.023,y+.124,z-.013,x+.044,y+.178,z+.014,23);
}
export function table(d,x,z,w=1.54,h=.752,m=45,foot=0){
 d(x-w*.32,foot,z-.21,x+w*.32,.052,z+.21,55);
 d(x-.063,.052,z-.063,x+.063,h-.072,z+.063,55);
 d(x-w*.5,h-.072,z-.39,x+w*.5,h,z+.39,m);
}
export function roundtop(d,x,z,m=45,coffee=false){
 d(x-.225,0,z-.225,x+.225,.061,z+.225,29);
 d(x-.049,.061,z-.049,x+.049,.698,z+.049,55);
 const top=m===28?(...v)=>{d(...v)[10]=5;}:d;
 cylinder(top,x,.698,z,.491,.064,m,9);
 if(coffee){
  // A demitasse with an open handle and a glint of coffee in its rim.
  mug(d,x-.026,.762,z-.126);
  d(x+.144,.762,z-.26,x+.163,.783,z-.09,55);
  cocktail(d,x+.19,.762,z+.128,35);
 }else{
  cocktail(d,x,.762,z-.126,23);
  cocktail(d,x+.19,.762,z+.128,m===28?35:32);
 }
}
// The finish is part of the material, so the pleats and backlighting
// stay on the cloth when a cut separates the lamp from its pedestal.
export function shade(row){
 row[10]=4;row[8]=.065;
}
export function drape(row){
 row[10]=7;row[8]=.052;
}
export function bed(d,x,z,k){
 const suite=k%4,runner=[60,46,38,60][suite],head=[46,60,46,39][suite];
 const wood=suite===1||suite===3?8:40;
 d(x-1.45,0,z-1.37,x+1.45,.019,z+1.181,48);
 // A recessed light washes the framed print. Upholstered channels sit
 // above the mattress, with the end panels turned back into the wood.
 d(x-.99,.019,z-1.11,x+.99,2.592,z-.98,wood);
 d(x-1.012,2.592,z-1.12,x+1.012,2.654,z-.841,55);
 shade(d(x-.73,2.562,z-.951,x+.73,2.592,z-.89,18));
 const n=suite%2?3:4;
 for(let j=0;j<n;j++){
  const u=x-.95+1.9*j/n,h=j&&j!==n-1?1.198:1.14;
  d(u+.009,.538,z-.98,u+1.9/n-.009,h,z-.919,head);
 }
 d(x-.91,.019,z-.98,x+.91,.317,z+1.12,wood);
 d(x-.93,.317,z-.98,x+.93,.538,z+1.138,39);
 d(x-.96,.538,z-.352,x+.96,.653,z+1.16,39);
 // A turned sheet, pressed runner and its weighted end. Rooms in use
 // have the throw folded back towards one corner instead.
 d(x-.947,.653,z-.351,x+.947,.701,z-.128,39);
 const edge=suite===2?x+.391:x-.978,hem=suite===2?.19:.586;
 d(edge,.653,z+hem,x+.984,.689,z+.991,runner);
 d(x+.96,.264,z+hem,x+.984,.653,z+.991,runner);
 if(suite!==2)d(x-.978,.318,z+hem,x-.96,.653,z+.991,runner);
 for(const e of [-1,1]){
  const u=x+.459*e,v=x+1.283*e;
  d(u-.376,.538,z-.898,u+.376,.744-(e===1?.038:0),z-.453,39);
  d(v-.256,.019,z-.976,v+.256,.558,z-.491,wood);
  d(v-.207,.231,z-.491,v+.207,.472,z-.446,9);
  d(v-.045,.334,z-.446,v+.045,.378,z-.399,55);
  if(suite===2&&e===1){
   d(v-.115,.558,z-.865,v+.072,.591,z-.595,60);
   d(v-.103,.591,z-.854,v+.063,.636,z-.607,57);
  }else{
   d(v-.114,.558,z-.822,v+.114,.61,z-.601,55);
   d(v-.025,.61,z-.736,v+.025,.948,z-.683,55);
   shade(d(v-.15,.948,z-.865,v+.15,1.181,z-.564,18));
  }
 }
}
export function desk(d,x,z,dual=false,k=0){
 const wood=k%3?40:8;
 d(x-.86,0,z-.368,x-.798,.733,z+.368,wood);
 d(x+.438,0,z-.368,x+.856,.733,z+.368,wood);
 d(x-.894,.733,z-.39,x+.893,.807,z+.39,k%2?9:40);
 // The top pencil drawer and deeper file drawer share a reveal.
 for(const j of [0,1]){
  const h=j?.645:.414;
  d(x+.463,j?.436:.061,z+.368,x+.824,h,z+.385,8);
  d(x+.57,h-.084,z+.385,x+.705,h-.061,z+.416,55);
 }
 if(!dual&&k%3===1){
  // Travel desk with an open laptop and a leather folio.
  d(x-.246,.807,z-.086,x+.19,.834,z+.208,54);
  d(x-.246,.834,z-.086,x+.19,1.119,z-.061,56);
  d(x-.225,.854,z-.061,x+.169,1.098,z-.048,33);
  d(x+.357,.807,z-.164,x+.627,.864,z+.198,8);
  d(x+.376,.864,z-.145,x+.616,.882,z+.182,57);
 }else{
  for(const a of dual?[x-.36,x+.36]:[x]){
   d(a-.12,.807,z-.247,a+.12,.833,z-.056,56);
   d(a-.028,.833,z-.206,a+.028,1.016,z-.137,54);
   screen(d,a,1.016,z-.091,.693,.431);
  }
  d(x-.26,.807,z+.115,x+.26,.85,z+.301,56);
  d(x+.32,.807,z+.14,x+.41,.863,z+.267,34);
 }
 d(x-.674,.807,z+.01,x-.532,.858,z+.21,k%2?57:60);
}
export function bottle(d,x,y,z,m){
 d(x-.056,y,z-.057,x+.056,y+.216,z+.057,m);
 d(x-.029,y+.216,z-.032,x+.029,y+.303,z+.032,m);
 d(x-.031,y+.303,z-.034,x+.031,y+.338,z+.034,55);
 d(x-.046,y+.06,z+.057,x+.046,y+.137,z+.071,57);
}
export function shelves(d,x,z,k,goods=false,w=2.55){
 const end=w/2;
 d(x-end,0,z-.19,x+end,2.14,z-.111,40);
 for(const e of [-1,1])d(x+e*(end-.04)-.04,0,z-.111,x+e*(end-.04)+.04,2.14,z+.214,8);
 for(let j=0;j<5;j++){
  const h=.08+j*.49;
  d(x-end+.08,h,z-.111,x+end-.08,h+.052,z+.214,9);
  if(j===4)continue;
  // Bottles sit in loose pairs. The spaces between them and the
  // occasional stack of folded stock break up the repeating shelving.
  const drinks=goods&&j%2===0,slots=drinks?7:6;
  for(let i=0;i<slots;i++){
   const a=x+((i+.5)/slots-.5)*(w-.24)+(i%2?-.047:.047);
   const seed=(i+3*j+k)%8;
   if(drinks){
    bottle(d,a,h+.052,z+.041+(i%3)*.017,[35,40,34,35,55,33,8,35][seed]);
    continue;
   }
   const m=[46,34,60,39,35,8,38,57][seed],b=.211+.046*((k+i+4*j)%5);
   if(seed===1||seed===4){
    d(a-.142,h+.052,z-.086,a+.142,h+.121,z+.163,m);
    d(a-.132,h+.121,z-.066,a+.126,h+.181,z+.144,39);
   }else{
    d(a-.112,h+.052,z-.096,a+.112,h+b,z+.133,m);
    if(seed%2===0)d(a-.088,h+.111,z+.133,a+.088,h+.148,z+.146,57);
   }
  }
 }
}
// A small edition of coastal prints. The negative space between the
// setting sun, distant headland and foreground is the unprinted paper.
export function art(d,x,y,z,w,m,k){
 const a=w*.5,flip=k%2?1:-1;
 d(x-a,y,z,x+a,y+w*.66,z+.051,55);
 d(x-a+.042,y+.042,z+.051,x+a-.042,y+w*.66-.042,z+.067,57);
 const print=(u,v,b,h,t)=>d(x+w*(flip>0?u:-b),y+w*v,z+.067,x+w*(flip>0?b:-u),y+w*h,z+.084,t);
 const warm=k%3===0||m===27&&k%2===1;
 print(-.432,.067,.432,.161,warm?40:35);
 print(-.432,.161,.432,.204,warm?63:46);
 print(-.432,.204,-.047,.253,warm?46:60);
 print(-.336,.253,-.201,k%3===1?.429:.306,warm?46:60);
 const c=.115+.027*(k%5),r=.096;
 print(c-r,.341,c+r,.431,warm?38:23);
 print(c-.066,.316,c+.066,.341,warm?38:23);
 print(c-.066,.431,c+.066,.461,warm?38:23);
}
export function washroom(d,x,z,e,k){
 // A marble vanity, mirror, chrome tap, tiled walk-in shower and screen.
 d(x-1.29,0,z-1.083,x+1.29,.038,z+1.08,45);
 d(x-1.29,.038,z-1.09,x+1.29,2.7,z-.98,12);
 d(x-1.29,.038,z-.98,x-.085,.836,z-.35,9);
 d(x-1.32,.836,z-.98,x-.06,.923,z-.32,45);
 d(x-.992,.923,z-.774,x-.316,1.01,z-.373,34);
 d(x-.755,.923,z-.912,x-.697,1.19,z-.847,54);
 d(x-.755,1.19,z-.912,x-.697,1.24,z-.66,54);
 d(x-1.134,1.18,z-.98,x-.119,2.37,z-.91,47);
 shade(d(x-1.17,2.37,z-.98,x-.077,2.46,z-.857,18));
 d(x+.106,.038,z-.98,x+.143,2.28,z+.93,10);
 d(x+1.202,.038,z-.98,x+1.27,2.63,z+1.035,k%2?45:35);
 d(x+.637,.038,z-.98,x+.701,2.27,z-.908,54);
 d(x+.637,2.22,z-.908,x+.701,2.27,z-.52,54);
 d(x+.561,2.18,z-.59,x+.79,2.22,z-.369,54);
 // The towel rack bolts to the inner face of the entry partition.
 for(const u of [-1.17,-.27])d(x+u-.026,.86,z+.979,x+u+.026,.91,z+1.109,55);
 d(x-1.22,.86,z+.905,x-.22,.91,z+.979,55);
 d(x-1.03,.39,z+.836,x-.44,.93,z+.905,k%2?39:60);
 d(x-1.03,.91,z+.905,x-.44,.93,z+.979,39);
}
export function deckchair(d,x,z,m){
 for(const e of [-1,1]){
  const a=x+e*.323;
  d(a-.034,0,z-.68,a+.034,.29,z-.61,55);d(a-.034,0,z+.58,a+.034,.29,z+.65,55);
  d(a-.034,.29,z-.97,a+.034,.365,z+.94,55);
 }
 d(x-.289,.29,z-.35,x+.289,.366,z+.93,39);
 for(let j=0;j<9;j++)d(x-.289,.308+j*.061,z-.35-(j+1)*.07,x+.289,.431+j*.061,z-.35-j*.07,39);
 d(x-.294,.366,z+.294,x+.294,.393,z+.626,m);
 for(let j=0;j<3;j++)d(x-.294,.393,z+.326+.12*j,x+.294,.407,z+.35+.12*j,41);
}

// The six sprays have shared root faces on the cane. A projectile can
// take the leaves off the plant without knocking the whole pot over.
export function paradise(d,x,y,z,h,k,urn=false){
 const r=h*.19;
 if(urn){
  // Flared ceramic with a bronze lip and a recessed foot on the
  // principal hotel floors. Keep each frond a single detachable spray.
  cylinder(d,x,y,z,r*.711,h*.095,34,6);
  cylinder(d,x,y+h*.095,z,r*.863,h*.129,34,7);
  cylinder(d,x,y+h*.224,z,r,h*.186,34,8);
  cylinder(d,x,y+h*.41,z,r+.022,h*.036,55,8);
 }else{
  d(x-r,y,z-r,x+r,y+h*.41,z+r,k%4===0?35:34);
  d(x-r-.022,y+h*.41,z-r-.022,x+r+.022,y+h*.446,z+r+.022,55);
 }
 d(x-.027,y+h*.446,z-.027,x+.027,y+h*1.07,z+.027,8);
 const wide=(urn?.326:.255)*h;
 for(const e of [-1,1]){
  const a=x+e*.027,b=x+e*wide;
  const height=.98+.08*e*(k%2?1:-1);
  d(Math.min(a,b),y+h*.61,z-.091,Math.max(a,b),y+h*height,z+.093,14);
  const c=z+(e<0?-.091:.093),u=z+e*wide;
  d(x-.101,y+h*.72,Math.min(c,u),x+.101,y+h*(1.009+.08*e),Math.max(c,u),42);
 }
 d(x-.085,y+h*1.07,z-.083,x+.107,y+h*1.241,z+.084,58);
 d(x-.18,y+h*1.07,z-.047,x-.085,y+h*1.169,z+.066,14);
}

// Bronze-rimmed mushroom lamp, with the warm source under the shade.
export function brassLamp(d,x,y,z){
 d(x-.107,y,z-.107,x+.107,y+.036,z+.107,55);
 d(x-.017,y+.036,z-.017,x+.017,y+.417,z+.017,55);
 cylinder(d,x,y+.417,z,.153,.03,18,6);
 for(let j=0;j<4;j++){
  const r=.188*Math.sqrt(1-((j+.38)*.25)**2);
  cylinder(d,x,y+.447+.034*j,z,r,.034,55,6);
 }
}

// Barrel-backed club chair. The thin piping and the folded canvas
// over the arm use the same grid and seams as the seat underneath.
export function armchair(d,x,z,m,towel=false){
 for(const e of [-1,1])for(const a of [-1,1]){
  const u=x+e*.31,v=z+a*.283;
  d(u-.029,0,v-.029,u+.029,.197,v+.029,55);
 }
 bullnoseSeat(d,x,.197,z,.9,.056,.797,55);
 bullnoseSeat(d,x,.253,z,.896,.137,.791,m);
 d(x-.334,.39,z-.216,x+.334,.527,z+.37,m);
 d(x-.345,.39,z-.376,x+.345,.922,z-.216,m);
 for(const e of [-1,1]){
  const u=x+e*.39;
  d(u-.045,.39,z-.28,u+.045,.67,z+.28,m);
  d(u-.045,.67,z-.28,u+.045,.698,z+.28,55);
  d(u-.045,.698,z-.28,u+.045,.761,z+.28,m);
 }
 if(towel)for(let j=0;j<7;j++){
  const a=z-.169+j*.05,shade=j%2===0?39:35;
  d(x+.311,.761,a,x+.493,.786,a+.05,shade);
  d(x+.462,.389+.0125*(j%3),a,x+.493,.761,a+.05,shade);
 }
}
function bullnoseSeat(d,x,y,z,w,h,b,m){
 d(x-w*.5,y,z-b*.34,x+w*.5,y+h,z+b*.34,m);
 for(const e of [-1,1]){
  const a=z+e*b*.42;
  d(x-w*.427,y,a-b*.08,x+w*.427,y+h,a+b*.08,m);
 }
}

export function bellCart(d,x,z,tint){
 // The arch sits on the brass rim. Little black wheels touch the
 // floor, and each packed case has a separate handle and luggage tag.
 for(const e of [-1,1])for(const a of [-1,1]){
  const u=x+e*.441,v=z+.251*a;
  d(u-.068,0,v-.03,u+.068,.131,v+.03,37);
  d(u-.025,.131,v-.026,u+.025,.18,v+.026,55);
 }
 d(x-.597,.18,z-.347,x+.597,.242,z+.347,55);
 d(x-.565,.242,z-.322,x+.565,.273,z+.322,38);
 for(const e of [-1,1]){
  const u=x+e*.528;
  d(u-.026,.273,z-.026,u+.026,1.526,z+.026,55);
  for(let j=0;j<10;j++){
   const a=j/10,b=(j+1)/10;
   const l=x+e*.528*Math.sqrt(1-a*a),r=x+e*.528*Math.sqrt(1-b*b);
   d(e>0&&j===9?x:Math.min(l,r)-.026,1.526+a*.395,z-.026,e<0&&j===9?x:Math.max(l,r)+.026,1.526+b*.395,z+.026,55);
  }
 }
 d(x-.075,1.921,z-.075,x+.075,1.972,z+.075,55);
 d(x-.047,1.972,z-.047,x+.047,2.072,z+.047,55);
 for(const e of [-1,1]){
  const u=x+e*.239,h=e<0?.901:.768;
  d(u-.196,.273,z-.217,u+.196,h,z+.217,e<0?40:tint);
  for(const j of [-1,1]){
   const v=u+j*.118;
   d(v-.017,.273,z+.217,v+.017,h,z+.238,9);
   d(v-.019,h,z-.019,v+.019,h+.066,z+.019,55);
  }
  d(u-.144,h+.066,z-.019,u+.144,h+.107,z+.019,40);
  d(u-.057,h-.149,z+.217,u+.045,h-.082,z+.242,57);
 }
}

// Close-up fittings at the observation window and reception get a turned skin.
// Each profile owns the exact opaque stock below it. A strike through a
// shade reveals the cut shade without flattening the lamp or its table.
export function fittings(site,f,i,turn=0){
 const side=(f.side+turn)%4,c=[1,0,-1,0][side],s=[0,1,0,-1][side];
 const base=yAt(i),pieces=[];
 function fit(d,x,y,z,marine){
  const stock=[];
  pieces.push({stock,x:f.x+c*x+s*z,y:base+y,z:f.z-s*x+c*z,marine});
  return (...args)=>{
   const a=d(...args);
   stock.push(a);
   return a;
  };
 }
 function mount(node){
  if(node&&pieces.length)mountTitle(site,node,side,[],pieces);
  pieces.length=0;
 }
 return {fit,mount};
}
// Radius, elevation, normal angle and the surface above this station.
// Parallel legs expand the same die into a rounded rectangle. The
// circular faces keep their flat normals across the polished border.
export function turned(n,profile,along=0,across=0,open=false){
 const points=[],faces=[];
 function ring(r,h,angle){
  const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
  const row=[];
  for(let j=0;j<n;j++){
   const t=(j+.5)*2*Math.PI/n,x=Math.cos(t),z=-Math.sin(t);
   row.push(points.length);
   points.push([r*x+Math.sign(x)*along,h,r*z+Math.sign(z)*across,
    Math.round(x*u*127),Math.round(v*127),Math.round(z*u*127)]);
  }
  return row;
 }
 function cap([r,h,,m,finish=0],angle){
  const edge=ring(r,h,angle);
  if(angle<0)edge.reverse();
  for(let j=1;j<n-2;j+=2)faces.push([edge[0],edge[j],edge[j+1],edge[j+2],m,(m===55?6:finish)<<8]);
 }
 if(!open)cap(profile[0],-90);
 let last;
 for(let j=0;j<profile.length;j++){
  const [r,y,a]=profile[j],row=ring(r,y,a);
  if(last){
   const [,,,m,finish=0]=profile[j-1];
   for(let k=0;k<n;k++){
    const next=(k+1)%n;
    faces.push([last[k],last[next],row[next],row[k],m,(m===55?6:finish)<<8]);
   }
  }
  last=row;
 }
 if(!open)cap(profile[profile.length-1],90);
 return {points,faces};
}
// Sweep the outer roll, brass welt and inside of the saddle around a
// horseshoe plan. The crest rises continuously from armrest to shoulder.
function clubBack(){
 const points=[],faces=[],spine=[[.382,.272,1,0,.743],[.392,.107,1,0,.756]];
 for(let j=0;j<=8;j++){
  const t=j*Math.PI/8,x=Math.cos(t),z=-Math.sin(t);
  spine.push([.392*x,.012+.326*z,x,z,.767+.16*z*z]);
 }
 spine.push([-.392,.107,-1,0,.756],[-.382,.272,-1,0,.743]);
 let previous=0;
 for(let j=0;j<spine.length;j++){
  const [x,z,u,v,h]=spine[j],a=points.length;
  const cut=[[.048,.348,.912,-.411,46],[.061,.642,1,0,55],[.06,.661,1,0,46],
   [.056,h-.051,.981,.192,46],[.038,h-.009,.525,.851,46],[-.017,h,-.293,.956,46],
   [-.063,h-.054,-.97,.243,46],[-.063,.395,-.929,-.37,46]];
  for(let k=0;k<cut.length;k++){
   const [r,y,out,up,m]=cut[k],p=a+k;
   points.push([x+u*r,y,z+v*r,Math.round(127*out*u),Math.round(127*up),Math.round(127*out*v)]);
   if(j){
    const q=a+(k+1)%cut.length;
    faces.push([previous+k,p,q,previous+q-a,m,(m===46?5:6)<<8]);
   }
  }
  previous=a;
  if(!j||j===spine.length-1){
   const side=[];
   for(let k=0;k<cut.length;k++){
    const p=points[a+k];
    side.push(points.length);points.push([p[0],p[1],p[2],0,0,127]);
   }
   if(j)side.reverse();
   for(let k=1;k<side.length-2;k+=2)faces.push([side[0],side[k],side[k+1],side[k+2],46,5<<8]);
  }
 }
 return {points,faces};
}
function poolTowel(){
 const points=[],faces=[];
 const fold=[[.3,.757,-.74,.673],[.35,.792,-.21,.978],[.424,.79,.31,.951],
  [.466,.759,.82,.572],[.481,.697,1,0],[.474,.52,.997,-.084],[.486,.401,.978,-.209]];
 for(let j=0;j<=7;j++){
  const z=-.169+j*.05,crease=.007*Math.cos(2.48*j);
  for(let k=0;k<fold.length;k++){
   const [x,y,u,v]=fold[k],p=points.length;
   points.push([x+u*crease,y+v*crease+(k===6?.013*Math.sin(j*1.64):0),z,
    Math.round(127*u),Math.round(127*v),Math.round(14*Math.sin(2.48*j))]);
   if(j&&k)faces.push([p-fold.length-1,p-1,p,p-fold.length,j%2?39:46]);
  }
 }
 return {points,faces};
}
export function windowSeat(d,die,x,z){
 const seat=die.fit(d,x,0,z,turned(12,[[.15,.197,-28,55],[.178,.25,0,46,5],
  [.173,.358,9,46,5],[.139,.408,66,46,5]],.269,.218));
 const pillow=die.fit(d,x,0,z+.064,turned(12,[[.115,.395,-20,46,5],
  [.132,.479,15,46,5],[.092,.53,69,46,5]],.213,.175));
 const shell=die.fit(d,x,0,z,clubBack()),cloth=die.fit(d,x,0,z,poolTowel());
 // Match each subassembly by its contact height. Keep the feet raw
 // and the hanging towel separate from the rolled leather beneath it.
 armchair((l,b,k,r,t,h,m)=>{
  const pen=b<.197?d:t<=.39?seat:b===.39&&t===.527?pillow:m===39||m===35?cloth:shell;
  return pen(l,b,k,r,t,h,m);
 },x,z,46,true);
}

// The rolled edge shares its normals with the cap, so the highlight
// continues over the lip. Only the opal shade rises to a crown.
function casting(n,profile,along=0,crown=0){
 const cast=turned(n,profile,along,0,true),{points,faces}=cast;
 function end(rim,m,finish=0){
  for(let j=1;j<n-2;j+=2)faces.push([rim[0],rim[j],rim[j+1],rim[j+2],m,(m===55?6:finish)<<8]);
 }
 const lower=Array.from({length:n},(_,k)=>n-1-k);
 const upper=lower.map(k=>points.length-1-k);
 const last=profile[profile.length-1];
 end(lower,profile[0][3],profile[0][4]);
 if(crown){
  const tip=points.push([0,crown,0,0,127,0])-1;
  for(let j=0;j<n;j+=2)
   faces.push([tip,upper[j],upper[j+1],upper[(j+2)%n],last[3],last[4]<<8]);
 }else end(upper,last[3],last[4]);
 return cast;
}

// A pair of hand-thrown planters. The sprayed leaves begin just above
// the soil and overlap the mouth in projection, leaving no bare cane.
export function solanaPalm(d,die,x,z,h,e){
 const r=.164*h,y=.31*h;
 const clay=die.fit(d,x,0,z,turned(16,[
  [r*.687,0,-32,34],[r*.73,.052,-14,28],[r*.997,y-.058,4,28],
  [r,y-.029,12,55],[r*.983,y-.018,52,34],[r*.89,y,79,2]]));
 clay(x-r*.71,0,z-r*.71,x+r*.71,y*.59,z+r*.71,34);
 clay(x-r*.854,y*.59,z-r*.854,x+r*.854,y,z+r*.854,34);
 // The folded blades follow the stalk. Severing it leaves the soil,
 // surrounding sprays and vessel independently destructible.
 const reed=turned(6,[[.021,0,0,8],[.012,h*.847-y,0,8]]);
 const plant=die.fit(d,x,y,z,heliconia(reed,h-y,e));
 plant(x-.019,y,z-.019,x+.019,h*.847,z+.019,8);
 for(const a of [-1,1]){
  const w=h*(e===a?.287:.237),q=x+.019*a,l=x+w*a;
  d(Math.min(l,q),y+.037,z-.13,Math.max(l,q),h*(a===e?.733:.84),z+.13,a<0?42:14);
  const k=z+a*.13,b=z+a*h*.224;
  d(x-.145,y+.109,Math.min(k,b),x+.145,h*(a===e?.72:.86),Math.max(k,b),14);
 }
 d(x-.173,h*.847,z-.128,x+.173,h,z+.128,58);
}

export function solanaDesk(d,die,x){
 // A ribbed walnut carcass, with the lighting in the undercut, and
 // an uninterrupted shell-stone cap. Its returns have no stair steps.
 const z=-.0875;
 d(x-1.36,0,-.55,x+1.36,1.0375,.325,40);
 for(const e of [-1,1]){
  const a=x+e*1.51;
  d(a-.15,0,-.45,a+.15,1.0375,.275,8);
 }
 d(x-1.36,.0375,.325,x+1.36,.1,.3875,55)[10]=6;
 for(let j=-7;j<=7;j++){
  const a=x+j*.178;
  d(a-.048,.1,.325,a+.048,.9875,.375,8);
 }
 shade(d(x-1.35,.9875,.325,x+1.35,1.0125,.375,18));
 d(x-1.36,1.0125,.325,x+1.36,1.0375,.4125,55)[10]=6;
 const stone=die.fit(d,x,0,z,casting(12,[[.55,1.0375,-8,12,5],[.568,1.15,84,12,5]],1.3125));
 stone(x-1.475,1.0375,z-.5375,x+1.475,1.15,z+.5375,12)[10]=5;
 for(const e of [-1,1]){
  const a=x+e*1.625;
  stone(a-.15,1.0375,z-.3875,a+.15,1.15,z+.3875,12)[10]=5;
 }
 // A spun brass base, frosted opal dome and slim neck. A broken
 // lens exposes the cut fitting without disturbing the stone below.
 const u=x-1.175;
 d(u-.106,1.15,-.08,u+.106,1.182,.132,55)[10]=6;
 d(u-.014,1.182,.012,u+.014,1.45,.04,55)[10]=6;
 const lens=die.fit(d,u,0,.025,casting(20,[
  [.177,1.45,-21,55],[.182,1.467,2,18,4],[.166,1.536,25,18,4],
  [.125,1.598,48,18,4],[.066,1.638,69,18,4]],0,1.65));
 shade(lens(u-.15,1.45,-.125,u+.15,1.5875,.175,18));
 shade(lens(u-.092,1.5875,-.067,u+.092,1.65,.117,18));
 // Bound ledger and pen. A small arrangement of glossy greens in
 // smoke glass leaves a clear line between the guests and the desk.
 d(x-.283,1.15,.023,x+.328,1.174,.367,46)[10]=5;
 d(x-.262,1.174,.042,x+.012,1.2,.35,57);
 d(x+.028,1.174,.042,x+.308,1.191,.35,57);
 d(x+.074,1.191,.113,x+.247,1.207,.132,55)[10]=6;
 const v=x+1.275;
 d(v-.081,1.15,-.125,v+.081,1.34,.037,47);
 const neck=turned(12,[[.092,-.025,0,55],[.092,0,0,55]]);
 const vase=die.fit(d,v,1.365,-.044,heliconia(neck,.434,.43,true));
 vase(v-.087,1.34,-.131,v+.087,1.365,.043,55)[10]=6;
 d(v-.169,1.365,-.143,v+.075,1.605,.055,14);
 d(v+.075,1.365,-.131,v+.226,1.558,.049,42);
 d(v-.107,1.605,-.099,v+.013,1.746,.024,58);
}
