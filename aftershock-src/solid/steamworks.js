// King Street steam plant. The existing freight gate opens directly into
// the middle aisle. Local +Z faces east, local +X runs north up the yard.
import {sign,hang} from './signFittings.js';
import {pen,stock,gauges,cylinder} from './kit.js';

function install(s,d,tag){
 return s.add('prop',stock(gauges(d.take(),'prop')),null,0,{tag});
}

// Hollow freestanding flues. The stripe and the coping replace whole
// courses of brick so the rim and the inside bore are exposed on a cut.
function flue(s,x,height){
 const d=pen(x,.15,-54.9);
 d(-1.94,0,-1.94,1.94,.51,1.94,5);
 d(-1.7,.51,-1.7,1.7,2.23,1.7,7);
 d(-1.81,2.23,-1.81,1.81,2.56,1.81,28);
 let y=2.56;
 for(const [top,r,m] of [[6,1.48,7],[10,1.34,25],[height-4,1.18,7],
  [height-3,1.18,41],[height-2,1.18,32],[height-1,1.18,41],
  [height-.32,1.18,32],[height,1.29,29]]){
  cylinder(d,0,y,0,r,top-y,m,14,r-.225);y=top;
 }
 // Cast access covers on the street side.
 d(1.7,.51,-.57,1.79,1.84,.57,29);
 d(1.79,.77,-.39,1.85,1.59,.39,11);
 for(let i=0;i<4;i++)d(1.85,.87+.16*i,-.27,1.91,.94+.16*i,.27,54);
 install(s,d,'Steam chimney');
}

function boiler(s,u){
 const d=pen(-52.2,.15,-43.5,1);
 cylinder(d,u,0,-1,1.39,.34,5,12);
 cylinder(d,u,.34,-1,1.17,3.07,36,12);
 for(const y of [.64,2.84])cylinder(d,u,y,-1,1.24,.16,29,12,1.13);
 cylinder(d,u,3.41,-1,.96,.29,54,10);
 cylinder(d,u,3.7,-1,.31,.83,30,8);
 d(u-.24,4.53,-1.24,u+.24,4.96,1.21,30);
 d(u-.24,.44,.73,u+.24,4.53,1.21,30);
 d(u-.44,0,.57,u+.44,.44,1.37,5);
 d(u-.09,1.21,1.21,u+.09,1.39,1.51,11);
 for(const a of [-.29,.29]){
  d(u+a-.04,1.05,1.51,u+a+.04,1.55,1.59,32);
  d(u-.33,1.3+a-.04,1.51,u+.33,1.3+a+.04,1.59,32);
 }
 d(u-.25,1.26,1.51,u+.25,1.34,1.59,32);
 install(s,d,'Steam accumulator');
}

export function steamworks(s){
 const d=pen(-52.2,.15,-43.5,1);
 for(const sign of [-1,1]){
  const z=sign*5.7;
  for(const u of [-6.3,-2.1,2.1,6.3]){
   d(u-.225,0,z-.225,u+.225,7.14,z+.225,7);
   d(u-.29,0,z-.29,u+.29,.55,z+.29,20);
   d(u-.3,6.82,z-.3,u+.3,7.14,z+.3,28);
  }
  // Walk straight through either portal. Tall divided lights on each
  // side leave room to see the pressure vessels from the street.
  for(const u of [-4.2,4.2]){
   d(u-1.875,0,z-.15,u+1.875,1.23,z+.15,25);
   d(u-1.875,1.23,z-.21,u+1.875,1.39,z+.21,28);
   for(const x of [-.94,0,.94])d(u+x-.04,1.39,z-.075,u+x+.04,5.26,z+.075,11);
   for(const y of [2.78,4.16])d(u-1.875,y,z-.075,u+1.875,y+.075,z+.075,11);
   d(u-1.875,1.39,z-.025,u+1.875,5.26,z+.025,10);
  }
  d(-6.075,5.26,z-.15,6.075,7.14,z+.15,7);
  d(-1.875,4.34,z-.15,1.875,5.26,z+.15,29);
  for(let i=0;i<5;i++)d(-1.875,4.38+.17*i,z+.15,1.875,4.42+.17*i,z+.205,54);
  const x=sign*6.3;
  for(let j=0;j<3;j++){
   const v=-5.475+j*3.65;
   d(x-.14,0,v,x+.14,2.61,v+3.65,25);
   d(x-.14,5.26,v,x+.14,7.14,v+3.65,7);
   d(x-.09,2.61,v,x+.09,5.26,v+.15,11);
   d(x-.09,2.61,v+1.87,x+.09,5.26,v+1.96,11);
   d(x-.025,2.61,v+.15,x+.025,5.26,v+3.65,10);
  }
 }
 d(-6.76,7.14,-6.05,6.76,7.37,6.05,29);
 d(-5.06,5.47,5.85,5.06,6.85,6.01,35);
 const title=sign(d,'STEAM WORKS',0,5.72,6.01,.125,41);
 d(-2.69,4.17,5.91,2.69,4.34,7.38,11);
 d(-2.69,4.14,7.38,2.69,4.36,7.46,23);
 for(const x of [-1.43,1.43])d(x-.59,4.1,6.76,x+.59,4.17,6.91,18);
 // Raised glazed roof monitor with a zinc drip edge and narrow ribs.
 for(const side of [-1,1]){
  const x=side*2.02,z=side*4.65;
  d(x-.065,7.37,-4.58,x+.065,8.85,4.58,47);
  for(let i=-2;i<=2;i++)d(x-.14,7.37,2*i-.06,x+.14,8.85,2*i+.06,29);
  d(-2.1,7.37,z-.07,2.1,8.85,z+.07,36);
 }
 d(-2.35,8.85,-4.96,2.35,9.03,4.96,54);
 hang(s,install(s,d,'King Street Steam Works'),1,title);
 boiler(s,-4.2);boiler(s,4.2);
 flue(s,-56.1,23);flue(s,-48.3,18);
}
