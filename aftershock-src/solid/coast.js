import {Builder} from './frame.js';
import {pen} from './kit.js';
import {seams} from './seams.js';
import {plant,transparent} from './matter.js';
import {mass} from './runs.js';
import {furnish} from './contents.js';
import {architecture} from './ripCity.js';
import {landmarks} from './tideLandmarks.js';
import {marina} from './marina.js';
import {bayStreet} from './bayStreet.js';

// Along the open side of the hotel the road cut used to expose the fill.
// Set each course against the end of its own tile. Leave the road flush
// and give the pale coping a small overhang above the tidal granite.
function seaWall(s,d,x,r,top){
 const n=Math.round((r-x)/2.2),pitch=(r-x)/n;
 d(x,-3,88,r,-1.075,88.1375,20);
 for(let i=0;i<n;i++){
  const a=x+i*pitch,b=x+(i+1)*pitch,u=(a+b)*.5;
  const key=i-x;
  d(a,-1.075,88,b,-.25,88.125,key%5===1?5:20);
  d(a,-.25,88,b,top-.0875,88.15,key%4?28:51);
  d(a,top-.0875,88,b-.0125,top,88.2125,28);
  if(i%2===0){
   // Pitch-dark rubber rub strip, through-bolted to a timber pile.
   const p=pen(u,0,88);
   p(-.15,-2.15,.1375,.15,-1.075,.3625,40);
   p(-.15,-1.075,.125,.15,-.25,.3625,8);
   p(-.15,-.25,.15,.15,top-.0875,.3625,8);
   p(-.175,top-.0875,.2125,.175,top,.4,36)[8]=.08;
   p(-.1125,-1.55,.3625,.1125,-.2875,.4375,37);
   for(const y of [-1.3,-.4625]){
    p(-.15,y,.4375,.15,y+.075,.4625,30);
    for(const k of [-1,1])p(k*.0875-.019,y+.019,.4625,k*.0875+.019,y+.056,.4875,54);
   }
   p.send(s,'fixture',null,0,-1,{tag:'West quay fender'});
  }else if(key%3){
   // A recessed iron grille with a projecting drip sill.
   d(u-.31,-.69,88.125,u+.31,-.375,88.15,29);
   d(u-.35,-.7475,88.125,u+.35,-.69,88.25,51);
   for(let j=-3;j<=3;j++)d(u+j*.0875-.0125,-.69,88.15,u+j*.0875+.0125,-.375,88.2,30);
  }
 }
}

// Local +Z runs down to the water on either bank. The two 400 mm
// returns close the gaps left by bayQuay, outside the clear stair.
function landing(s,sign,z){
 const d=pen(sign*18,0,z+1.8,sign>0?3:1);
 for(let j=0;j<7;j++){
  const a=j*.32,b=(j+1)*.32,y=-.075-j*.225;
  d(-1.8,-3,a,1.8,y-.0875,b,20);
  d(-1.8,y-.0875,a,1.8,y,b-.05,j<4?28:20);
  d(-1.8,y-.0875,b-.05,1.8,y,b,j<4?51:43);
  for(const side of [-1,1]){
   const u=side*2;
   d(u-.2,-3,a,u+.2,y+.1375,b,20);
   d(u-.2,y+.1375,a,u+.2,y+.225,b,j<5?28:20);
  }
 }
 s.add('road',d.take(),null,0,{pinned:true,tag:'Boarding steps'});
 for(const u of [-2,2]){
  // Flared iron mooring heads with worn bronze collars at the top step.
  d(u-.15,.15,.025,u+.15,.2125,.3,29);
  d(u-.1125,.2125,.0625,u+.1125,.275,.2625,30);
  d(u-.075,.275,.0875,u+.075,.525,.2375,29);
  d(u-.0875,.525,.075,u+.0875,.5625,.25,55);
  d(u-.15,.5625,.0375,u+.15,.625,.2875,29);
  d(u-.125,.625,.0625,u+.125,.65,.2625,29);
  d.send(s,'prop',null,0,-1,{tag:'Mooring bollard'});
 }
}

// Keep individual panes for shattering and leaf sprays for rendering.
// The solver chooses a part's impact material by its heaviest run, so
// don't join a panel if doing so would change that choice.
function impactMaterial(runs){
 let heaviest=0,m=0;
 for(const a of runs){
  const kg=mass(a);
  if(kg>heaviest){heaviest=kg;m=a[6];}
 }
 return m;
}
function joinProp(runs){
 if(runs.length<32||runs.some(a=>plant(a[6])))return runs;
 let first=0;
 const packed=[];
 for(let i=0;i<runs.length;i++)if(transparent(runs[i][6])){
  if(i>first)packed.push(...seams(runs.slice(first,i)));
  packed.push(runs[i]);first=i+1;
 }
 if(first)packed.push(...seams(runs.slice(first)));
 const joined=first?packed:seams(runs);
 return joined.length<runs.length&&impactMaterial(joined)===impactMaterial(runs)?joined:runs;
}

export function coast(){
 const s=new Builder(),d=pen();
 s.playArea=[-65,-3.1,-153,65,95,145];s.far=[];
 function tile(x,z,r,f,bed,road){
  if(bed)d(x,-3.5,z,r,-3,f,1);
  else{
   d(x,-3,z,r,-2.55,f,1);
   d(x,-2.55,z,r,-.26,f,2);
   d(x,-.26,z,r,0,f,4);
   if(!road)d(x,0,z,r,.15,f,21);
   if(f===88&&r<0)seaWall(s,d,x,r,road?0:.15);
  }
  s.add('road',d.take(),null,0,{pinned:true});
 }
 for(const sign of [-1,1]){
  const cuts=[18,32,40,52,64];
  for(let i=1;i<cuts.length;i++){
   const x=sign*cuts[i-1],r=sign*cuts[i];
   for(let z=-100;z<88;){
    const f=Math.min(z+16,z<31?31:z<41?41:88);
    tile(Math.min(x,r),z,Math.max(x,r),f,false,i===2||z===31);
    z=f;
   }
  }
  for(const z of [-76,-24,14,63])landing(s,sign,z);
 }
 for(let x=-18;x<18;x+=12)for(let z=-100;z<88;z+=16)tile(x,z,x+12,Math.min(88,z+16),true);
 for(let x=-64;x<64;x+=16)for(let z=88;z<144;z+=14)tile(x,z,x+16,z+14,true);
 // Fit out the rooms before Builder separates the individual pieces of
 // furniture. Join coplanar stock only within a single freestanding prop.
 const quay={
  frame:name=>s.frame(name),
  add(kind,runs,f,seat,opt){
   if(kind==='furniture'&&f)runs=furnish(s,runs,f,seat,opt);
   if(kind==='prop'&&!f)runs=joinProp(runs);
   return s.add(kind,runs,f,seat,opt);
  }
 };
 architecture(quay);landmarks(s);marina(quay);bayStreet(quay);
 return s.ready();
}
