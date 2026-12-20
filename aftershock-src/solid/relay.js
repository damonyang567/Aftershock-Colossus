// The north yard. A full-height test of the same load path, not a
// playback. All dimensions are in metres. This is a fictional office
// frame sharing the height and storey count of Radio Network House.
import {sign,hang} from './signFittings.js';
import {pen,stock,gauges} from './kit.js';
import {pier} from './relay-grid.js';
import {equipment} from './aerials.js';
import {fitout} from './interior.js';
import {sequence} from './matter.js';
import {islands} from './lattice.js';
import {merge,mass} from './runs.js';
const bay=pier.bay,nx=4,nz=3,drop=.9875;
export const towerX=pier.cx,towerZ=pier.cz;
const x=towerX-bay*nx*.5,z=towerZ-bay*nz*.5;
const topFloor=pier.top;
// Column widths in metres. A corner takes two facade edges but only
// a quarter of a floor bay. The heaviest line follows the stair and
// lift core. All four families step down with the load above them.
// The lower shaft also uses a stronger mix under the greater load.
const strength=[35e6,27e6,22.1e6,22.1e6];
const sections=[
 [.775,.85,1.025,1.10],
 [.675,.725,.90,.975],
 [.55,.60,.75,.80],
 [.45,.50,.60,.65]
];
function postRadius(i,j,l){
 const rim=(i===0||i===nx?1:0)+(j===0||j===nz?1:0);
 const family=rim===2?0:rim===1?1:i===1||i===2?3:2;
 const tier=l<4?0:l<8?1:l<11?2:3;
 return .5*sections[tier][family];
}
const seat=(i,j)=>Math.min(nx-1,i)+nx*Math.min(nz-1,j);
function floor(site,f,x0,y,z0,h,i,j,level){
 const edge=.4375;
 const a=i===0?-edge:0,b=j===0?-edge:0;
 const c=i===nx-1?bay+edge:bay,e=j===nz-1?bay+edge:bay;
 const d=pen(x0,y+h,z0);
 // Two layers of tension steel anchored in the floor. Bars replace
 // concrete cell for cell. Openings end the bar at the shaft wall.
 function pad(u,v,w,t){
  d(u,-.2375,v,w,-.2,t,6);
  for(let axis=0;axis<2;axis++){
   const y=axis?-.1875:-.2,low=axis?v:u,high=axis?t:w;
   const strip=(p,q,m)=>axis?d(u,y,p,w,y+.0125,q,m):d(p,y,v,q,y+.0125,t,m);
   let cursor=low;
   for(let k=Math.ceil((low-.09375)/.3875);;k++){
    const j=.15+k*.3875;
    if(j>high-.05)break;
    strip(cursor,j,6);strip(j,j+.0125,11);cursor=j+.0125;
   }
   if(cursor<high)strip(cursor,high,6);
  }
  d(u,-.175,v,w,-.0375,t,6);
  d(u,-.0375,v,w,0,t,level===13?43:5);
 }
 const core=i===1&&j===1;
 if(core){
  pad(a,b,c,.7875);pad(a,.7875,.6875,e);
  pad(4.525,.7875,c,e);pad(.6875,7.125,4.525,e);
 }else pad(a,b,c,e);
 // A column line has one longitudinal beam. The returning beams
 // terminate at its face. A crossing therefore bears weight once,
 // even along boundaries where two adjacent slabs move separately.
 const left=i===0?.0125:.2,right=i===nx-1?bay-.0125:bay-.2;
 const front=j===0?.0125:.2,back=j===nz-1?bay-.0125:bay-.2;
 d(i?-.2:a,-drop,b,left,-.2375,e,6);
 if(i===nx-1)d(right,-drop,b,c,-.2375,e,6);
 d(left,-drop,j?-.2:b,right,-.2375,front,6);
 if(j===nz-1)d(left,-drop,back,right,-.2375,e,6);
 // Fill only the four returns between crossing webs. Each bay
 // owns its quadrant of the bearing block. Removing a corner of the
 // block now takes away exactly that part of the column's seat.
 for(let u=0;u<2;u++)for(let v=0;v<2;v++){
  const r=postRadius(i+u,j+v,level);
  d(u?bay-r:left,-drop,v?bay-r:front,u?right:r,-.2375,v?back:r,6);
 }
 if(!core)for(let k=1;k<=4;k++){
  const t=bay*k/5;
  d(t-.0625,-.3625,front,t+.0625,-.2375,back,6);
 }
 const node=d.send(site,'slab',f,level+1,seat(i,j));node.girder=drop;
 if(level<topFloor)node.lighting=1+12*level+seat(i,j);
}
function service(site,f,x0,y,z0,h,l){
 const d=pen(x0,y,z0);
 const bays=seat(1,1);
 for(const side of [0,1]){
  const low=side?2.66:.858;
  for(let j=0;j<12;j++){
   const top=h*(j+1+side*12)/24;
   const a=side?6.3-(j+1)*.4125:1.35+j*.4125;
   const rise=h/24;
   d(low,Math.max(0,top-rise-.0875),a,low+1.48,top,a+.4125,5);
   const u=side?low:low+1.43;
   d(u,top+.915,a,u+.046,top+.973,a+.4125,29)[8]=.178;
   if(j){
    const v=side?a+.3625:a;
    d(u,top+.926-rise,v,u+.046,top+.915,v+.05,29)[8]=.178;
   }
   if(!(j%3))d(u,top,a,u+.039,top+.964,a+.055,29)[8]=.19;
  }
 }
 d(.77,h*.5-.225,6.3,4.231,h*.5,6.973,6);
 d(.72,h-.19,.7875,4.525,h,1.35,5);
 d(4.557,0,.603,4.771,h-.2375,6.882,6);
 d(6.73,0,.603,6.875,h-.2375,6.882,6);
 for(const a of [1.019,4.057]){
  d(4.771,0,a,6.73,h-.2375,a+.105,6);
  d(6.875,0,a+.431,6.9,2.46,a+2.692,54);
  d(6.9,0,a+1.529,6.9125,2.46,a+1.55,11);
 }
 d(.47,0,.79,.63,h-.2375,6.912,49);
 // The switchback, lift enclosure and thin fire screen do not
 // lend each other a rigid connection across the clearances.
 for(const part of islands(stock(gauges(d.take(),'stair'))))site.add('stair',part,f,l,{bay:bays});
}
function surround(site,f,y,h,l,r){
 for(let side=0;side<4;side++){
  const count=side%2?nz:nx;
  for(let i=0;i<count;i++){
   const u=side===0?i:side===1?nx:side===2?nx-i:0;
   const v=side===0?nz:side===1?nz-i:side===2?0:i;
   const b=seat(side===0?i:side===1?nx:side===2?nx-i-1:0,side===0?nz:side===1?nz-i-1:side===2?0:i);
   const d=pen(x+u*bay,y,z+v*bay,side);
   // One face owns the corner return. Joints between neighbouring
   // modules and the edge beam have positive clearance for the gasket.
   const a=i===0?-.4375:0,c=i===count-1?bay+.675:bay;
   if(l===topFloor){
    // Light gauge panels above the top ribbon, clipped to a continuous
    // steel channel. Stand-off rails keep the signs off the cladding.
    d(a,0,.4375,c,h-.1875,.5125,34)[10]=7;
    for(let k=0;k<pier.ribs;k++){
     const p=bay*k/pier.ribs;
     d(p,.1875,.5125,p+.0375,h-.1875,.5375,54)[10]=7;
    }
    d(a,h-.1875,.4375,c,h,.6375,54);
    d(a,0,.5125,c,.1875,.6,28);
    if(side===2||side===3){
     d(.83,.661,.5375,bay-.86,h-1.15,.575,29);
     for(let j=0;j<21;j++)d(.83,.724+j*.173,.575,bay-.86,.781+j*.173,.625,11);
    }
    const wall=d.take();
    for(const q of wall)q[8]=q[6]===34?.1:.134;
    site.add('wall',wall,f,l,{bay:b});
    continue;
   }
   // The spandrel is fixed to the edge of its slab. Both the shadow
   // reveal and the small slope on the sill are real cuttable layers.
   const curb=l===0?.1625:pier.curb,head=h-(l===0?pier.lower:pier.head);
   const panel=(low,high,sill,seat)=>{
    const end=sill?high-.0625:high;
    d(a,low,.4375,c,end,.6,6);
    d(a+.0125,low+.025,.6,c-.0125,end,.6375,34)[10]=sill&&low>0?6:5;
    d(a,low,.6,c,low+.025,.65,29)[8]=.107;
    if(sill){
     const cap=d(a,end,.4375,c,high,.65,54);cap[8]=.093;cap[10]=6;
     const lip=d(a,end,.65,c,end+.0375,.675,54);lip[8]=.084;lip[10]=6;
    }
    d.send(site,'wall',f,seat,b);
   };
   if(!l&&(side!==0||i!==2))panel(0,curb,true,0);
   panel(head,l===topFloor-1?h:h+pier.curb,l!==topFloor-1,l+1);
   if(!l)continue;
   // Floor-to-floor ribbons. Set every pane outside the widest column
   // and between the tracks. An empty opening retains the whole sash.
   const bottom=curb+.075,top=head-.1;
   const bar=.0625,pane=bay/5;
   d(a,curb,.4375,c,bottom,.5625,56);
   d(a,top,.4375,c,head,.5625,56);
   if(!i)d(a,bottom,.4625,0,top,.5375,56);
   if(i===count-1)d(bay,bottom,.4625,bay+.5625,top,.5375,56);
   const omit=l<=3?r()>.51:r()>.91;
   for(let k=0;k<5;k++){
    const at=k*pane;
    d(at,bottom,.4375,at+bar,top,.55,29);
    d(at+.0125,bottom,.55,at+.05,top,.5625,11);
    if(!omit){
     if(r()>.826)d(at+bar,top-(.37+r()*1.38),.4375,at+pane,top,.4625,46)[10]=6;
     d(at+bar,bottom,.4875,at+pane,top,.5,47);
    }
   }
   const runs=d.take(),glass=[],sash=[];
   for(const q of runs){
    if(q[6]===47){q[8]=.711;q[10]=6;glass.push(q);}
    else{q[8]=q[6]===46?.34:.086;sash.push(q);}
   }
   site.add('sash',sash,f,l,{bay:b});
   if(glass.length)site.add('glass',glass,f,l,{bay:b});
  }
 }
}
function radio(site,f,y,deck){
 const a=pen(x+bay*nx*.5,y,z+bay*nz,0);
 const b=pen(x+bay*nx,y,z+bay*nz*.5,1);
 for(const [d,k] of [[a,10],[b,7]]){
  d(-7.02,deck-1.59,.552,7.02,deck-.273,.696,34);
  const title=sign(d,'NORTH PIER',0,deck-1.472,.693,.138,29,2,.091);
  if(d===a){
   title.push(...sign(d,'RELAY',-2.514,1.687,.548,.316,29,1,.143));
   title.push(...sign(d,'FM',4.611,1.686,.55,.316,33,1,.145));
   d(-5.3,1.037,.55,4.98,1.297,.704,35);
  }else{
   d(-4.741,1.176,.55,4.741,3.663,.6875,32);
   title.push(...sign(d,'CHANNEL 7',0,1.933,.6875,.156,41,1,.09));
  }
  // Continuous backing and the two hangers between the top and
  // bottom signs. The bracket impulse reaches every letter through them.
  const w=d===a?6.25:4.75;
  d(-w,1.013,.5375,w,3.975,.55,34)[10]=5;
  for(const x of [-4.06,4.06])d(x-.066,3.963,.538,x+.066,deck-1.327,.574,54);
  const q=stock(d.take());let kg=0;for(const r of q)kg+=mass(r);
  for(const r of q)r[8]=Math.min(1,223/Math.max(1,kg));
  const board=site.add('fixture',merge(q),f,13,{bay:k});
  hang(site,board,d===a?0:1,title);
  board.shoes=[];
  for(const offset of [-4.06,0,4.06])for(const h of [1.86,deck-1.26]){
   const point=d===a?[towerX+offset,y+h,z+bay*nz+.517]:[x+bay*nx+.517,y+h,towerZ-offset];
   board.shoes.push({point,strength:11100});
  }
 }
 equipment(site,f,towerX,y+deck,towerZ,bay);
}
export function relay(site){
 const f=site.frame('North Pier • Relay Tower');f.fitted=true;f.x=towerX;f.z=towerZ;
 const rand=sequence(207416);let y=pier.pavement;
 for(let l=0;l<=topFloor;l++){
  const h=l===0?pier.lobby:l===topFloor?pier.plant:pier.rise;
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const d=pen(x+bay*i,y,z+bay*j);
   const tier=l<4?0:l<8?1:l<11?2:3;
   const r=postRadius(i,j,l);
   d(-r,0,-r,r,h-drop,r,6);
   d.send(site,'post',f,l,seat(i,j),{strength:strength[tier]});
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)floor(site,f,x+bay*i,y,z+bay*j,h,i,j,l);
  service(site,f,x+bay,y,z+bay,h,l);
  fitout(site,f,l,x,y,z,bay,h);
  surround(site,f,y,h,l,rand);
  if(l===topFloor)radio(site,f,y,h);
  y+=h;
 }
 return f;
}
