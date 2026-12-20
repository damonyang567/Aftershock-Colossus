import {floorPen,bay,fit} from './craft.js';
import {floorHeight as H,club} from './plan.js';
import {letters} from '../solid/kit.js';

// The same dimensions determine the flight, shaft and opening in the roof.
// Alternating runs share the landing at either end. Both flights are wide
// enough to walk past a player. There is a step-free sidewalk at each end.
export const run=2.65;
const clear=H-.225;
export function shell(s,f,i){
 const d=floorPen(f,i),{a,b,floors}=f;
 const width=a-.85,depth=b-.85;
 const foot=floors>12?.325:floors>7?.2875:.2375;
 const steel=floors>12?34e6:floors>7?23e6:15e6;
 const strength=steel*(1-.24*i/floors);
 for(const x of [-width,-2.55,2.55,width])for(const z of [-depth,depth]){
  d(x-foot,0,z-foot,x+foot,clear,z+foot,6);
  d.send(s,'post',f,i,bay(x),{strength,tag:'Bearing '+(i+1)});
 }
 // The three bays are independent. A shot at an outside column can drop
 // a corner suite even when the opposite stair landing is still carrying.
 for(let j=0;j<3;j++){
  const left=j===0?-a:j===1?-2.55:2.55,right=j===0?-2.55:j===1?2.55:a;
  const finish=i===floors-1?28:f.style==='loft'?9:i%4===0?45:12;
  const plate=(x,z,u,v)=>{
   d(x,clear,z,u,H-.025,v,6);
   const top=d(x,H-.025,z,u,H,v,finish);
   // Bond the polished club finish to the existing slab. The plate
   // keeps its original mass, fracture material and walking height.
   if(f.style==='sail'&&i+1===club)top[10]=5;
  };
  if(j===1){
   plate(left,-b,right,-run);plate(left,run,right,b);
   // The last deck closes the unused half as part of the bearing
   // slab. Breaking the guard can never pull the roof out underneath it.
   const top=i===floors-1;
   plate(-2.55,-run,top&&i%2?0:-1.45,run);
   plate(top&&!(i%2)?0:1.45,-run,2.55,run);
  }else plate(left,-b,right,b);
  const n=d.send(s,'slab',f,i+1,j,{tag:i===floors-1?'Sun deck':'Floor '+(i+2)});
  n.girder=floors>8?.85:.66;
 }
 stairs(s,f,i);
}
// A suspended, backlit level marker faces a player coming up the flight.
// The club entrance is straight ahead from both of the Sail staircases.
const figures=[63,6,91,79,102,109,125,7,127,111];
function directory(s,f,level,dir){
 const pool=f.style==='sail'&&level===club;
 const plate=floorPen(f,level,dir>0?0:2);
 // Centre ordinary signs over the arriving lane. The wider club sign
 // clears the returning flight's rail even five steps below the landing.
 const shift=pool?-.525:-.725;
 const d=(x,y,z,X,Y,Z,m)=>plate(x+shift,y,z,X+shift,Y,Z,m);
 const z=-run-.39,span=pool?1.245:.3875;
 const x=pool?-.813:0,y=2.4525;
 // Brass edge, bronze hangers and dark enamel insert. The tops of the
 // hangers bear against the underside of the next solid slab.
 for(const e of [-1,1]){
  const u=e*(span-.125);
  d(u-.01875,2.85,z-.0625,u+.01875,clear,z-.025,55);
 }
 d(-span,2.325,z-.0875,span,2.85,z,55);
 d(-span+.025,2.35,z,span-.025,2.825,z+.025,35);
 const word=String(level);
 for(let j=0;j<word.length;j++){
  const n=Number(word[j]),bits=figures[n];
  const left=x+(j-(word.length-1)/2)*.2375-.0875-(n===1?.075:0);
  const stroke=(a,b,c,e)=>d(left+.025*a,y+.025*b,z+.025,left+.025*c,y+.025*e,z+.05,18);
  if(bits&1)stroke(0,10,7,11);
  if(bits&8)stroke(0,0,7,1);
  if(bits&64)stroke(1,5,6,6);
  for(const k of [0,1]){
   const lo=bits&(k?4:16),hi=bits&(k?2:32),u=k?6:0;
   if(lo||hi)stroke(u,lo?(bits&8?1:0):5,u+1,hi?(bits&1?10:11):6);
  }
 }
 if(pool){
  d(-.488,2.401,z+.025,-.463,2.774,z+.05,55);
  letters(d,'POOL',.164,2.45,z+.025,.0375,53,1,.025);
  d(.85,2.432,z+.025,.9,2.743,z+.05,53);
  for(let k=0;k<4;k++)for(const sign of [-1,1]){
   const u=sign>0?.9+.0375*k:.85-.0375*(k+1);
   d(u,2.654-.03125*k,z+.025,u+.0375,2.706-.03125*k,z+.05,53);
  }
 }
 fit(s,f,plate,level+1,'fixture',pool?'Sky Pool directory':'Floor number');
}
function stairs(s,f,i){
 const d=floorPen(f,i),dir=i%2?-1:1,center=-.72*dir,step=H/20;
 for(let k=0;k<20;k++){
  const lo=run*(1-k/10),hi=run*(1-(k+1)/10);
  const z=dir>0?hi:-lo,u=dir>0?lo:-hi,y=step*(k+1);
  if(f.zone!=null){
   // One casting with the same nosing, tread depth and rise. The core
   // remains walkable and each tread can fracture separately.
   d(center-.717,!i&&!k?0:y-step-.058,z,center+.717,y,u,f.style==='loft'?43:28);
   continue;
  }
  d(center-.717,!i&&!k?0:y-step-.058,z,center+.717,y-.047,u,28);
  const edge=dir>0?u-.0375:z;
  d(center-.717,y-.047,dir>0?z:z+.0375,center+.717,y,dir>0?edge:u,f.style==='loft'?43:9);
  d(center-.717,y-.047,edge,center+.717,y,edge+.0375,55);
 }
 // Pressed rails run continuously down the pitch of the steps. The
 // profile's high end follows global X, so it reverses at every landing
 // and when a building faces the opposite side of the boulevard.
 const profile=(dir===1)===(f.side===1)?6:5;
 for(const offset of [.05,1.3875]){
  const x=-dir*offset;
  for(let k=0;k<=20;k+=4){
   const z=dir*run*(1-k/10),y=step*(k+1)+.775;
   const u=z+(k===20?dir:-dir)*.03125;
   d(x-.025,step*Math.min(k+1,20),u-.025,x+.025,y+.0375,u+.025,55);
   if(k===20)break;
   const end=dir*run*(1-(k+4)/10);
   const rail=d(x-.0375,y,Math.min(z,end),x+.0375,y+step*4+.075,Math.max(z,end),29);
   rail[10]=profile;
   // The enclosing cells carry the mass of a hollow 3.5 mm tube.
   rail[8]=4*.0035*(.075-.0035)*Math.hypot(run*.4,step*4)/(.075*run*.4*(step*4+.075));
  }
 }
 // Seat the flight on its upper landing. The toe bears on the floor
 // below but cannot suspend a severed stair in the air by itself.
 fit(s,f,d,i+1,'stair','Grand stair');
 const top=i+1===f.floors;
 // Full-height glass protects the drop beside the suite doors. Stop
 // the caps at the return landing so no bar crosses a player's path.
 for(const sign of [-1,1]){
  const x=top&&sign===dir?dir*.0375:sign*1.4875;
  d(x-.0375,H,-run,x+.0375,H+.0625,run,55);
  d(x-.01875,H+.0625,-run,x+.01875,H+1,run,10);
  d(x-.0375,H+1,-run,x+.0375,H+1.0625,run,55);
 }
 // Only the arriving half of the shaft opens onto the roof.
 const z=dir*(run-.0375),left=top&&dir<0?0:-1.45,right=top&&dir>0?0:1.45;
 d(left,H,z-.01875,right,H+1,z+.01875,10);
 d(left,H+1,z-.0375,right,H+1.0625,z+.0375,55);
 fit(s,f,d,i+1,'trim','Stair landing');
 if(!top&&f.floors>=8)directory(s,f,i+1,dir);
}
export function bearings(s,p){
 const f=s.frame(p.name);Object.assign(f,p);
 f.fitted=true;
 for(let i=0;i<f.floors;i++)shell(s,f,i);
 return f;
}
