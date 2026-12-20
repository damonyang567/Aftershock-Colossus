import {pen,letters,gauges} from '../../aftershock-src/solid/kit.js';
import {count,mass,V} from '../../aftershock-src/solid/runs.js';

// Small cuttable street props. No additional traffic simulation is required.
const brands=[
  ['DOCK','TIDE','YARD'],['NORTH','CAFE','TRADE'],['BANK','GLASS','PLAZA'],
  ['GROVE','FLOWER','PARK'],['SOUTH','BAKERY','CAFE'],['DEPOT','METRO','SHOP'],
  ['DELI','DINER','NOOK'],['CAFE','BOOKS','RELAY'],['VIEW','HOTEL','LOFT']
];
const colors=[33,32,35,26,60,38,11,63,33];
export function storefront(put,lot,index,x,z,w,d){
  const side=index%2?1:3;
  const sign=pen(x,.15,z,side),paint=colors[(lot.zone+index)%colors.length];
  const a=w+.18,front=a+.925,r=Math.min(5.65,d*.72);
  // Recessed wall and a glazed door, then the awning and its lettering.
  sign(-r,0,w-2.5,r,3.83,w-2.32,27);
  sign(-1.45,0,w-2.32,1.45,2.56,w-2.22,33);
  sign(-.055,0,w-2.22,.055,2.56,w-2.15,54);
  for(const u of [-r*.7,r*.7]){
    sign(u-.94,.42,w-2.32,u+.94,2.3,w-2.23,41);
    sign(u-.79,.58,w-2.23,u+.79,2.12,w-2.18,paint);
  }
  sign(-r,3.38,a,r,3.58,front,paint);
  sign(-r,2.50,front-.10,r,3.58,front,paint);
  sign(-r,2.45,front-.12,r,2.50,front+.055,54);
  if(index%3!==2){
    const text=brands[lot.zone][index%3];
    letters(sign,text,0,2.65,front,.111,41,1,.0375);
  }else{
    for(let j=-5;j<=5;j++)sign(j*.8-.15,2.55,front,j*.8+.15,3.53,front+.05,41);
  }
  put('awning',sign.take(),0);
}
function addProp(site,draw,kind='prop'){
  const n=site.add(kind,gauges(draw.take(),kind));
  n.extended=true;
  return n;
}
// A steel frame and hollow panels. Shell gauges live on each span so a
// severed door keeps its share of the mass. Different paints do not turn
// the same parked sedan into a concrete block.
export function parkedCar(site,x,z,turn,paint,style=0){
  const car=pen(x,.02,z,turn),estate=style===1;
  const h=estate?1.49:1.355,back=estate?-1.75:-1.24;
  // Centre chassis, arches and upper body share faces, never cells.
  car(-.64,.273,-2.125,.64,.56,2.125,paint);
  car(-.863,.56,-2.125,.863,.812,2.125,paint);
  for(const i of [-1,1]){
    const edge=(a,b,z0,z1,y0,y1,m)=>car(i<0?-b:a,y0,z0,i<0?-a:b,y1,z1,m);
    for(const [lo,hi] of [[-2.125,-1.66],[-1.06,1.06],[1.66,2.125]]){
      edge(.64,.863,lo,hi,.273,.56,paint);
    }
    for(const a of [-1.36,1.36]){
      edge(.64,.923,a-.3,a+.3,.095,.465,37);
      edge(.64,.923,a-.191,a+.191,0,.095,37);
      edge(.64,.923,a-.191,a+.191,.465,.56,37);
      edge(.923,.962,a-.146,a+.146,.148,.412,54);
      edge(.962,.986,a-.064,a+.064,.207,.352,11);
    }
    for(const u of [back+.036,-.05,.901]){
      edge(.766,.835,u-.049,u+.049,.86,h,u===-.05?29:paint);
    }
    edge(.766,.835,back-.013,1.2,.812,.86,11);
    edge(.766,.881,.706,.815,.86,.925,29);
    edge(.881,1.087,.646,.845,.91,1.046,paint);
    for(const v of [-.816,.18])edge(.863,.91,v,v+.197,.695,.741,11);
    edge(.46,.81,2.125,2.158,.533,.721,41);
    edge(.466,.815,-2.166,-2.125,.518,.779,32);
  }
  car(-.395,.412,2.125,.395,.66,2.173,29);
  car(-.238,.426,2.173,.238,.539,2.194,55);
  car(-.225,.5,-2.181,.225,.65,-2.125,55);
  car(-.735,.273,-2.174,.735,.338,-2.125,54);
  car(-.71,.273,2.125,.71,.331,2.173,54);
  car(-.793,h,back-.042,.793,h+.088,1.029,paint);
  for(let j=0;j<3;j++){
    const b=.812+(h-.812)*j/3,t=.812+(h-.812)*(j+1)/3;
    car(-.766,b,back-(2-j)*(estate?.057:.135),.766,t,1.069+(2-j)*.158,47);
  }
  const body=car.take();
  // Use a common panel stock for painted metal. Compute coefficients
  // before the solver admits the part so subsequent cuts conserve mass.
  const weights=body.map(r=>r[6]===37?460:r[6]===47?34:286);
  const shell=body.reduce((m,r,i)=>m+count(r)*V*weights[i],0);
  const target=estate?1860:1570;
  for(let i=0;i<body.length;i++){
    const r=body[i];
    r[8]=count(r)*V*weights[i]*target/(shell*mass(r));
  }
  const n=site.add('prop',body);
  n.extended=true;n.parked=true;n.carClass=estate?'estate':'sedan';
  return n;
}
export function streetProps(site,lot){
  const {cx,cz,depth,seed}=lot;
  const n=lot.waterfront?-Math.sign(cx):(seed>>>7)&1?-1:1;
  // The lamps sit just behind the kerb. Parallel parking stays out of
  // junctions and the original railway's swept envelope.
  const x=cx+n*(lot.waterfront?6.2:10.5),z=cz-depth*.5+6;
  const lamp=pen(x,.15,z,n>0?1:3);
  lamp(-.21,0,-.2,.21,.46,.2,11);
  lamp(-.081,.46,-.081,.081,5.68,.081,54);
  lamp(-.081,5.68,-.081,.081,5.86,2.48,54);
  lamp(-.226,5.46,1.73,.226,5.68,2.78,29);
  lamp(-.185,5.38,1.83,.185,5.46,2.69,18);
  if(seed%3===0){
    lamp(-.48,2.1,.081,.48,2.98,.13,33);
    lamp(-.115,2.27,.13,.115,2.81,.16,41);
    lamp(-.38,2.43,.13,.38,2.62,.16,41);
  }
  addProp(site,lamp,'fixture');
  if(seed%5!==2){
    const paint=[31,33,32,34,35,36,43,54,56][seed%9];
    parkedCar(site,cx+n*(lot.waterfront?8.17:13.12),cz+2.6,n>0?2:0,paint,(seed>>>11)%3===0?1:0);
  }
}

// Separate short spans allow one section of handrail to be crushed or
// hit by a flying car without removing the whole waterfront.
export function quayside(site,plan){
  const [,,north,south]=plan.bounds;
  for(const side of [-1,1]){
    const x=side*(plan.width/2-.43);
    for(let z=north+.4;z<south-1;z+=8){
      const rail=pen(x,0,z,0),end=Math.min(7.94,south-z-.1);
      rail(-.33,0,0,.33,.21,end,21);
      for(let j=.22;j<end;j+=1.98)rail(-.075,.21,j-.07,.075,1.24,j+.07,54);
      rail(-.045,.59,0,.045,.67,end,11);
      rail(-.075,1.24,0,.075,1.35,end,33);
      addProp(site,rail,'fixture');
    }
  }
}
