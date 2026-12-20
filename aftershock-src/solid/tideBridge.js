// Four caissons, twelve deck bays and paired parabolic cable planes.
// Road, pier caps and all the fittings use the same cuttable lattice.
import {pen,letters,stock} from './kit.js';
const red=32;
function finish(s,f,d,kind,bay){
 const parts=stock(d.take());
 for(const a of parts){
  if(a[6]===red)a[8]=.15;
  if(a[6]===11||a[6]===54)a[8]=.22;
 }
 return s.add(kind,parts,f,1,{bay,tag:'Red Span'});
}
// Riveted steel boxes and arch girders stay together on impact. Each
// is still individually cuttable, so a tool can sever one upright or
// header without turning its intact neighbours into masonry chips.
function pier(s,f,x,z,bay){
 const d=pen(x,0,z);
 d(-1.06,-3,-1.06,1.06,-2.27,1.06,20);
 d(-.84,-2.27,-.84,.84,-.58,.84,6);
 d(-.97,-.58,-.97,.97,-.36,.97,20);
 d(-.51,-.36,-.51,.51,-.2125,.51,11);
 d.send(s,'post',f,0,bay,{tag:'Red Span',strength:16e6});
 // Stepped steel box sections with corner angles, vertical cover plates
 // and two rows of raised fasteners on the river-facing flanges.
 for(const [a,b,r] of [[.15,.82,.65],[.82,6.7,.55],[6.7,11.52,.485],[11.52,15.84,.435],[15.84,16.68,.345]]){
  d(-r,a,-r,r,b,r,red);
  for(const h of [-1,1])for(const e of [-1,1]){
   const u=h*r,v=e*r;
   d(u-.068,a,v-.068,u+.068,b,v+.068,red);
  }
  if(b-a<1)continue;
  const n=Math.round((b-a)/.445);
  for(const k of [-1,1]){
   const face=k*r;
   d(-.125,a+.1,face-.035,.125,b-.09,face+.035,red);
   for(const side of [-1,1]){
    const u=side*(r-.122);
    for(let i=0;i<n;i++){
     const y=a+(i+.5)*(b-a)/n;
     d(u-.035,y-.035,face-.045,u+.035,y+.035,face+.045,30);
    }
   }
   // Mid-height splice and thin projecting lip above the joint.
   for(const u of [1/3,2/3]){
    const y=a+(b-a)*u;
    d(-r+.075,y-.05,face-.077,r-.075,y+.05,face+.077,red);
   }
  }
 }
 for(const y of [.82,6.7,11.52,15.84,16.68]){
  const w=y<1?.72:y<10?.635:y<14?.58:.535;
  d(-w,y-.09,-w,w,y+.06,w,red);
  d(-w-.015,y+.06,-w-.015,w+.015,y+.097,w+.015,30);
 }
 d(-.37,16.777,-.37,.37,16.96,.37,red);
 d(-.26,16.96,-.26,.26,17.06,.26,29);
 d(-.126,17.06,-.126,.126,17.325,.126,52);
 d(-.055,17.325,-.055,.055,17.68,.055,54);
 finish(s,f,d,'fixture',bay);
}
function portal(s,f,x,bay){
 for(const h of [-1,1])pier(s,f,x,36+h*4.35,bay);
 for(const y of [6.7,11.52,15.84]){
  const d=pen(x,y,36);
  d(-.315,-.51,-4.04,.315,.14,4.04,red);
  d(-.395,.14,-4.04,.395,.22,4.04,red);
  d(-.36,-.59,-2.2,.36,-.51,2.2,red);
  for(const side of [-1,1])for(let i=-7;i<=7;i++){
   if(y<10&&Math.abs(i)<4)continue;
   const z=i*.465;
   d(side*.342-.027,-.51,z-.032,side*.342+.027,.14,z+.032,red);
  }
  // Arched haunches let vehicles under the full central opening.
  for(const k of [-1,1]){
   for(let i=0;i<25;i++){
    const v=k*(2.15+(i+.5)*.079);
    const drop=1.7*(1-Math.sqrt(1-((i+.5)/25)**2));
    d(-.305,-.51-drop,v-.04,.305,-.51,v+.04,red);
    d(-.353,-.61-drop,v-.04,.353,-.51-drop,v+.04,red);
   }
   d(-.32,-.56,k*2.1-.24,.32,-.51,k*2.1+.24,18);
  }
  if(y<10)for(const side of [1,3]){
   const p=pen(x,y,36,side);
   letters(p,'RED SPAN',0,-.385,.315,.0525,41,2,.025);
   finish(s,f,p,'trim',bay);
  }
  finish(s,f,d,'fixture',bay);
 }
}
function bayDeck(s,f,i){
 const d=pen(-18+i*3,0,36);
 d(0,-.2125,-5,3,.05,5,6);
 d(0,.05,-3.51,3,.15,3.51,4);
 for(const k of [-1,1]){
  d(0,.15,k*.106-.047,3,.1625,k*.106+.047,23);
  d(.04,.15,k*3.27-.067,2.96,.1625,k*3.27+.067,22);
  const z=k*4.255;
  d(0,.05,z-.745,3,.15,z+.745,21);
  d(0,.15,3.58*k-.07,3,.277,3.58*k+.07,20);
 }
 finish(s,f,d,'slab',i);
 for(const k of [-1,1]){
  const v=4.925*k;
  for(const y of [-.76,-.285])d(0,y,v-.075,3,y+.075,v+.075,red);
  for(let j=0;j<4;j++){
   const x=j*.75;
   d(x,-.69,v-.046,x+.065,-.285,v+.046,red);
   for(let t=0;t<9;t++){
    const u=x+t/12,y=-.69+(j%2?8-t:t)*.045;
    d(u,y,v-.039,u+.084,y+.071,v+.039,red);
   }
  }
  // Footway, stanchions, lower kick rail and warm marker lights.
  d(0,.15,v-.071,3,.26,v+.071,red);
  for(let j=0;j<12;j++){
   const x=j*.25,w=j%4?.018:.042;
   d(x,.26,v-w,x+2*w,1.15,v+w,red);
  }
  d(0,1.15,v-.065,3,1.23,v+.065,54);
  d(0,.77,v-.04,3,.825,v+.04,red);
  d(1.39,1.23,v-.065,1.61,1.295,v+.065,18);
 }
 finish(s,f,d,'trim',i);
}
function saddle(x){
 const a=Math.abs(x);
 return a<=12?3.72+12.55*a*a/144:16.27-(a-12)*2.55;
}
function cable(s,f,i,k){
 const left=i*3-18,d=pen(left,0,36+k*4.35);
 for(let j=0;j<51;j++){
  const a=j/17,b=(j+1)/17,h=saddle(left+a),H=saddle(left+b);
  d(a,Math.min(h,H)-.125,-.1375,b,Math.max(h,H)+.125,.1375,red);
 }
 for(const u of [.75,2.25]){
  const y=saddle(left+u);
  for(const side of [-1,1]){
   const z=side*.069;
   d(u-.025,.15,z-.025,u+.025,y-.08,z+.025,red);
  }
  d(u-.092,y-.215,-.172,u+.092,y+.215,.172,30);
  d(u-.077,y-.32,-.119,u+.077,y-.215,.119,red);
  d(u-.084,.15,-.081,u+.084,.51,.081,11);
  d(u-.14,.15,-.14,u+.14,.22,.14,red);
 }
 if(i===0||i===11){
  const u=i===0?.21:2.79;
  d(u-.21,.15,-.34,u+.21,1.12,.34,red);
  d(u-.24,1.12,-.39,u+.24,1.22,.39,11);
 }
 finish(s,f,d,'trim',i);
}
export function bridge(s){
 const f=s.frame('Red Span');f.x=0;f.z=36;f.fitted=true;
 for(let i=0;i<12;i++){
  bayDeck(s,f,i);
  for(const side of [-1,1])cable(s,f,i,side);
 }
 portal(s,f,-12,2);portal(s,f,12,9);
 return f;
}
