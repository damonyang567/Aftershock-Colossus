// Outer districts only. Local +Z faces the front parapet. Each kit belongs
// to the building's existing roof Part, so its cut or fall follows the slab.
import {pen,stock} from '../../aftershock-src/solid/kit.js';
import {S} from '../../aftershock-src/solid/runs.js';

const styles=[
  ['factory','factory','gable','solar'],['solar','relay','factory','solar'],
  ['solar','solar','garden','relay'],['garden','glasshouse','gable','garden'],
  ['relay','garden','solar','gable'],['factory','gable','solar','relay'],
  ['gable','garden','glasshouse','gable'],['garden','relay','solar','glasshouse'],
  ['solar','garden','glasshouse','solar']
];
function styleFor(lot,high){
  const key=Math.imul(lot.seed^0xb421,0x7feb352d)>>>0;
  if(high)return 'relay';
  if(lot.waterfront)return key%3===1?'factory':'gable';
  return styles[lot.zone][(key>>>16)%4];
}

// Mass in a[8] is the existing engine fraction for hollow and thin pieces.
// Cut pieces inherit it. Large rooms below consist of four walls and a cap.
function plate(d,x,y,z,X,Y,Z,material,skin){
  const a=d(x,y,z,X,Y,Z,material);
  if(a&&skin){
    const width=Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2])*S;
    a[8]=Math.min(1,skin/width);
  }
  return a;
}
function room(d,x,z,w,l,h,color){
  for(const sign of [-1,1]){
    const a=x+sign*(w-.073),b=z+sign*(l-.073);
    plate(d,a-.073,0,z-l,a+.073,h,z+l,color,.042);
    plate(d,x-w+.146,0,b-.073,x+w-.146,h,b+.073,color,.042);
  }
  plate(d,x-w-.21,h,z-l-.18,x+w+.21,h+.155,z+l+.18,43,.042);
  plate(d,x-.57,0,z+l,x+.57,Math.min(2.13,h-.04),z+l+.063,33,.014);
  plate(d,x-.65,h-.29,z+l,x+.65,h-.18,z+l+.23,18,.008);
}
function flue(d,x,z,h,c){
  plate(d,x-.56,0,z-.56,x+.56,h,z+.56,c,.028);
  plate(d,x-.7,h,z-.7,x+.7,h+.18,z+.7,54,.019);
  plate(d,x-.52,h+.18,z-.52,x+.52,h+.24,z+.52,56,.012);
}
function pad(d,w,l){
  const u=Math.min(w,l)*.914,t=u*.071;
  plate(d,-u,0,-u,u,.106,u,35,.017);
  const paint=(x,z,X,Z,m=23)=>plate(d,x,.106,z,X,.13,Z,m,.0028);
  for(const side of [-1,1]){
    const x=side*u*.29;
    paint(x-t,-.423*u,x+t,.423*u,22);
    for(const a of [-1,1]){
      const px=side*u*.847,pz=a*u*.847;
      paint(Math.min(px,px-side*u*.265),pz-.36*t,Math.max(px,px-side*u*.265),pz+.36*t);
      paint(px-.36*t,Math.min(pz,pz-a*u*.265),px+.36*t,Math.max(pz,pz-a*u*.265));
      const x=side*u*.955,z=a*u*.955;
      plate(d,x-.136,.106,z-.136,x+.136,.39,z+.136,11,.018);
      plate(d,x-.15,.39,z-.15,x+.15,.58,z+.15,52,.013);
    }
  }
  // Equal-width cross sections of an annulus. Consecutive strips share
  // lattice boundaries and remain cuttable along with the landing deck.
  const outer=.701*u,inside=.628*u,step=outer/28;
  for(let i=-28;i<28;i++){
    const z=(i+.5)*step;
    const limit=Math.sqrt(outer*outer-z*z);
    const slot=Math.sqrt(Math.max(0,inside*inside-z*z));
    if(slot){
      paint(-limit,i*step,-slot,(i+1)*step,22);
      paint(slot,i*step,limit,(i+1)*step,22);
    }else paint(-limit,i*step,limit,(i+1)*step,22);
  }
  paint(-u*.29+t,-t,u*.29-t,t,22);
}
function solar(d,w,l){
  const r=w*.795;
  for(let i=-1;i<=1;i++){
    const z=i*l*.592,half=l*.219;
    for(const side of [-1,1]){
      const x=side*r*.65;
      plate(d,x-.092,0,z-half,x+.092,.55,z+half,11,.018);
    }
    plate(d,-r,.55,z-half,r,.656,z+half,54,.006);
    for(let j=0;j<5;j++){
      const x=r*(.4*j-1);
      plate(d,x+.071,.656,z-half+.071,x+.4*r-.071,.73,z+half-.071,33,.012);
    }
    plate(d,-r,.73,z-.037,r,.785,z+.037,54,.004);
  }
}
function garden(d,w,l){
  const width=w*.63,b=l*.5;
  plate(d,-width,0,-b,width,.138,b,9,.042);
  for(const side of [-1,1]){
    const x=w*.82*side;
    const end=l*.753*side;
    plate(d,-width*.87,0,end-.589,width*.87,.42,end+.589,8,.079);
    d(-width*.81,.42,end-.42,width*.81,.64,end+.42,59);
    for(let j=-2;j<=2;j++){
      const u=j*width*.285;
      d(u-.31,.64,end-.22,u+.31,.914,end+.22,j%2?3:60);
      plate(d,u-.185,.914,end-.176,u+.185,1.09,end+.176,j%2?38:39,.018);
    }
    plate(d,x-.59,0,-l*.84,x+.59,.61,l*.84,25,.12);
    d(x-.42,.61,-l*.8,x+.42,1.22,l*.8,59);
    for(let j=-3;j<=3;j++){
      const z=l*j*.214;
      d(x-.31,1.22,z-.304,x+.31,1.39,z+.304,j%2?59:3);
    }
    for(const s of [-1,1]){
      const z=b*.84*s,u=width*.86*side;
      d(u-.087,.138,z-.087,u+.087,2.82,z+.087,8);
      d(x-.51,1.22,z-.48,x+.51,1.86,z+.48,59);
      d(x-.332,1.86,z-.31,x+.332,2.12,z+.31,3);
    }
    const z=b*.4*side;
    d(-width*.6,.138,z-.27,width*.6,.58,z+.27,8);
  }
  for(let j=0;j<7;j++){
    const x=width*(j*2/7-1);
    plate(d,x,2.82,-b-.08,x+width*2/7,2.94,b+.08,j%2?39:60,.014);
  }
}
function gable(d,w,l,color){
  // Rows of overlapping eaves rise toward a narrow ridge. Each tread
  // rests on the one below. The gable ends close the attic, leaving it hollow.
  const dz=l*.94,r=w*.96,step=r/8,h=.28125;
  for(let i=0;i<8;i++){
    const y=h*i,a=r-i*step,k=Math.max(0,a-step-.1375);
    for(const side of [-1,1]){
      const x=side>0?k:-a,z=side>0?dz-.17:-dz;
      plate(d,x,y,-dz,x+(a-k),y+h,dz,13,.046);
      if(k>0)plate(d,-k,y,z,k,y+h,z+.17,color,.052);
    }
  }
  plate(d,-.246,8*h,-dz,.246,8*h+.148,dz,26,.046);
  const u=r*.51,z=dz*.46;
  plate(d,u-.42,0,z-.42,u+.42,3.11,z+.42,7,.17);
  plate(d,u-.492,3.11,z-.492,u+.492,3.3,z+.492,43,.061);
}
function glasshouse(d,w,l){
  const r=w*.636,b=l*.7,h=2.34;
  for(const side of [-1,1]){
    const x=r*side,z=b*side;
    plate(d,x-.096,0,-b,x+.096,.37,b,54,.019);
    plate(d,-r,0,z-.096,r,.37,z+.096,54,.019);
    plate(d,x-.119,.37,-.091,x+.119,h,.091,35,.019);
    plate(d,-.091,.37,z-.119,.091,h,z+.119,35,.019);
    plate(d,x-.075,0,-b,x+.075,h,b,10,.011);
    plate(d,-r,0,z-.075,r,h,z+.075,10,.011);
    for(const a of [-1,1]){
      const z=a*b;
      plate(d,x-.11,0,z-.11,x+.11,h,z+.11,35,.013);
    }
    const u=x*.56;
    plate(d,u-.56,0,-b+.51,u+.56,.65,b-.51,8,.14);
    d(u-.48,.65,-b+.65,u+.48,1.17,b-.65,59);
    for(let j=-2;j<=2;j++){
      const z=j*b*.321;
      d(u-.34,1.17,z-.24,u+.34,1.48,z+.24,3);
    }
    plate(d,u-.062,h-.093,-b+.18,u+.062,h,b-.18,18,.008);
  }
  for(let j=-2;j<=2;j++){
    const z=b*j*.5;
    plate(d,-r-.21,h,z-.08,r+.21,h+.16,z+.08,35,.013);
  }
  for(let j=0;j<4;j++){
    const z=b*(j*.5-1);
    plate(d,-r-.18,h,z+.08,r+.18,h+.104,z+b*.5-.08,10,.01);
  }
  for(const a of [-1,0,1]){
    const x=r*a;
    plate(d,x-.096,h+.104,-b-.08,x+.096,h+.236,b+.08,35,.014);
  }
}
function factory(d,w,l){
  room(d,-w*.28,-l*.25,w*.41,l*.44,2.86,36);
  for(const sign of [-1,1]){
    const z=l*.41*sign,x=w*.61;
    flue(d,x,z,sign<0?5.91:4.87,sign<0?30:11);
    plate(d,w*.13,.89,z-.29,x-.56,1.54,z+.29,36,.018);
    for(const y of [2.6,3.9])plate(d,x-.66,y,z-.66,x+.66,y+.21,z+.66,54,.018);
    plate(d,x-.08,1.38,z+.56,x+.08,4.74,z+.77,36,.017);
  }
  plate(d,w*.13,0,l*.41-.29,w*.13+.28,.89,l*.41+.29,11,.022);
  for(let i=-1;i<=1;i++){
    const x=-w*.28+i*w*.198;
    plate(d,x-.29,3.015,-l*.62,x+.29,3.43,l*.12,33,.018);
  }
}
function relay(d,w,l,high){
  const x=-.196*w,z=-.147*l,h=high?3.74:2.52;
  room(d,x,z,2.24,1.88,h,36);
  for(let j=-1;j<2;j++){
    const u=w*.64,v=j*l*.53;
    plate(d,u-.95,0,v-.84,u+.95,.89,v+.84,54,.049);
    plate(d,u-.68,.89,v-.64,u+.68,.991,v+.64,29,.016);
  }
  plate(d,x-.56,h+.155,z-.56,x+.56,h+1.25,z+.56,6,.088);
  const step=high?2.24:1.37;
  for(let i=0;i<4;i++){
    const a=h+1.25+i*step,r=.212-i*.031;
    plate(d,x-r,a,z-r,x+r,a+step,z+r,i%2?41:32,.032);
  }
  const t=h+1.25+step*4;
  plate(d,x-.2,t,z-.2,x+.2,t+.35,z+.2,52,.0125);
}
const designs={solar,pad,garden,glasshouse,gable,factory,relay};
export function rooftop(lot,x,y,z,w,l,high,skin,parapet,landing=false){
  const type=landing?'pad':styleFor(lot,high);
  const turn=((lot.seed>>>11)&2)+(w>=l?0:1);
  const d=pen(x,y,z,turn);
  const width=Math.max(w,l)-.45,depth=Math.min(w,l)-.45;
  designs[type](d,width,depth,type==='gable'?skin:high);
  const runs=stock(d.take(),parapet);
  return {type,turn,runs:parapet.concat(runs)};
}
