import {bayGardens} from './bayGardens.js';
import {bayQuay} from './bayQuay.js';
import {baySigns} from './baySigns.js';
import {bayInlays} from './bayInlays.js';
import {pen,stock,gauges} from './kit.js';
import {merge} from './runs.js';
import {sine,cosine} from './scalar.js';

function prop(s,runs,tag){
 gauges(runs,'prop');
 // Thin castings, spun shades and hollow enamel pots. Keep the outside
 // profile for impacts without giving the flood a solid iron lamp post.
 for(const a of runs){
  if(a[6]===29||a[6]===35||a[6]===33||a[6]===55)a[8]=.16;
  if(a[6]===18)a[8]=.045;
 }
 s.add('prop',runs,null,0,{tag});
}
function palm(s,x,z,phase){
 // Two specimens on the east quay reach over the neighbouring pines.
 const crownLift=x>0&&(z===-36||z===62)?1.28:0;
 const d=pen(x,.15,z),h=6.16+crownLift+1.58*cosine(phase)+.39*sine(phase*1.9),tilt=crownLift?.35:.82*sine(phase);
 // Slotted cast tree wells. The opening follows the root flare, and the
 // brass ties sit on the grating instead of bridging empty space.
 for(let j=-7;j<=7;j++){
  const v=j*.075,w=Math.sqrt(.57*.57-v*v);
  const hole=Math.sqrt(Math.max(0,.3625*.3625-v*v));
  if(!hole)d(-w,0,v-.03125,w,.0375,v+.03125,29);
  else for(const e of [-1,1]){
   const c=e*(w+hole)/2;
   d(c-(w-hole)/2,0,v-.03125,c+(w-hole)/2,.0375,v+.03125,29);
  }
 }
 for(const e of [-1,1])d(.4*e-.01875,.0375,-.3375,.4*e+.01875,.05,.3375,55);
 d.send(s,'road',null,0,-1,{pinned:true});
 // The shear stored with the bark lets the renderer bend each
 // section along the trunk while the cut grid stays axis-aligned.
 const bend=t=>tilt*t*t+.21*sine(3.141593*t)*cosine(phase);
 for(let j=0;j<23;j++){
  const t=j/23,y=h*t,k=bend(t),l=bend((j+1)/23),r=.182-.081*t+.068*(1-t)**12;
  const arm=d(-r,y+.0375,Math.min(k,l)-r,r,(j+1)*h/23,Math.max(k,l)+r,15);
  arm[10]=2048+256+128+8+Math.max(-7,Math.min(7,Math.round((l-k)*80)));
  d(-r-.0125,y,k-r-.0125,r+.0125,y+.0375,k+r+.0125,j%5===1?40:8);
 }
 // Date palms carry individual feathers, with sunlight through the
 // gaps. The longest leaves reach toward the water. The three youngest
 // stay vertical and the mature lower whorl curls beneath the crown.
 for(let i=0;i<11;i++){
  const a=phase+i*2.399963,v=cosine(a),w=sine(a),rise=i/10;
  const reach=(2.92-1.57*rise**4)*(.94+.06*sine(4*a));
  const sweep=.35*sine(phase*2+i*1.3),lift=.19*cosine(i*4.1+phase);
  let X=0,Y=h-.17,Z=tilt;
  const steps=rise>.7?14:17;
  for(let j=1;j<=steps;j++){
   const t=j/steps,r=reach*t,curl=sweep*t*t,dx=v*r-w*curl,dz=tilt+w*r+v*curl;
   const dy=h-.17+(2.6+1.62*rise+lift)*t-(4.03-1.64*rise)*t*t;
   const width=.012+.041*sine(3.14159*t),u=.015+Math.abs(w)*width,b=.015+Math.abs(v)*width;
   const shade=j<3||i<3?42:i<7||j===steps?14:58;
   d(Math.min(dx,X)-u,Math.min(dy,Y)-.014,Math.min(dz,Z)-b,
     Math.max(dx,X)+u,Math.max(dy,Y)+.014,Math.max(dz,Z)+b,shade);
   if(j>3&&j<steps-1){
    const e=j%2?1:-1,f=(.21+.036*sine(a+j*1.7))*sine(3.14159*t),drop=f*(1.26+.35*sine(phase+e*2+j));
    const p=dx+e*w*f+.049*v,q=dz-e*v*f+.049*w;
    d(Math.min(p,dx)-.016,dy-drop,Math.min(q,dz)-.016,
      Math.max(p,dx)+.016,dy+.015,Math.max(q,dz)+.016,i<4?42:i<9?14:58);
   }
   X=dx;Y=dy;Z=dz;
  }
 }
 // Old leaf bases and a few hanging bunches beneath the crown.
 for(let i=0;i<7;i++){
  const a=phase+i*.8976,u=.149*cosine(a),v=tilt+.149*sine(a);
  d(u-.072,h-.41+.11*sine(a*3),v-.072,u+.072,h-.063,v+.072,15);
  if(i%2===0)d(u*1.5-.059,h-.54,tilt+(v-tilt)*1.5-.064,u*1.5+.059,h-.3,tilt+(v-tilt)*1.5+.064,9);
 }
 d.send(s,'tree');
}
function lantern(s,x,z){
 const d=pen(x,.15,z);
 for(const [y,t,w,m] of [[0,.075,.225,29],[.075,.2,.1625,35],
  [.2,.675,.1,35],[.675,.725,.125,55],[.725,3.45,.0375,35],[3.45,3.5,.075,55],
  [3.5,3.6125,.1,35],[3.6125,3.6875,.1625,29],[3.6875,3.7375,.25,35],
  [4.275,4.3125,.275,55],[4.3125,4.375,.3,35],[4.375,4.45,.225,35],
  [4.45,4.5125,.15,35],[4.5125,4.5625,.0375,29],[4.5625,4.625,.1125,35],
  [4.625,4.7125,.0375,55]])d(-w,y,-w,w,t,w,m);
 // A ribbed opal lens inside an open cage, under a vented enamel cap.
 d(-.175,3.7375,-.175,.175,4.275,.175,18)[10]=3;
 for(const a of [-.2,.2])for(const b of [-.2,.2])d(a-.025,3.7375,b-.025,a+.025,4.275,b+.025,29);
 prop(s,d.take(),'Marina lantern');
}
function seat(s,x,z,side){
 const d=pen(x,.15,z,side);
 for(const e of [-1,1]){
  const u=e*.7125;
  for(const v of [-.175,.175])d(u-.0375,0,v-.0375,u+.0375,.375,v+.0375,29);
  d(u-.05,.375,-.25,u+.05,.425,.225,35);
  d(u-.0375,.425,-.2375,u+.0375,.9375,-.175,29);
  d(u-.025,.475,.1375,u+.025,.6625,.1875,35);
  d(u-.0375,.6625,-.125,u+.0375,.7,.2375,9);
  d(u-.025,.6625,-.175,u+.025,.6875,-.125,55);
 }
 for(let i=0;i<4;i++)d(-.9,.425,i*.1-.175,.9,.475,i*.1-.0875,i===3?9:8);
 for(let i=0;i<3;i++)d(-.9,.55+i*.1375,-.175,.9,.6625+i*.1375,-.125,i===2?9:8);
 prop(s,d.take(),'Seafront bench');
}
function planter(s,x,z,phase){
 const d=pen(x,.15,z);
 const glaze=phase%3===1?33:35;
 for(const [y,t,w,m] of [[0,.0625,.2375,28],[.0625,.175,.25,glaze],[.175,.4,.2875,glaze],
  [.4,.425,.3,55],[.425,.475,.3375,28],[.475,.5,.3,glaze],[.5,.525,.275,2]])d(-w,y,-w,w,t,w,m);
 for(let i=0;i<8;i++){
  const a=i*2.4+phase,r=.102*Math.sqrt(i),u=r*cosine(a),v=r*sine(a),h=.94-.032*i+.076*sine(phase+i);
  d(u-.0875,.525,v-.0875,u+.0875,h,v+.0875,i>4?42:14);
  const bloom=phase%4===1?39:38,b=u+.045*cosine(a),c=v+.045*sine(a);
  const w=i%2?.0375:.075,l=i%2?.075:.0375;
  d(b-w,h,c-l,b+w,h+.0625,c+l,bloom);
  d(b-.0375,h+.0625,c-.0375,b+.0375,h+.1125,c+.0375,i%3?bloom:39);
 }
 prop(s,stock(d.take()),'Bougainvillea');
}
// Pressings meet at their edges. The sill, wheel arch and door share no
// hidden stock, so a bore through a panel opens onto the actual cabin.
function coupe(s,x,z,side,m){
 const d=pen(x,0,z,side);
 // Measures across the car are mirrored around the centreline.
 const flank=(k,l,y,a,r,t,b,mat)=>d(k<0?-r:l,y,a,k<0?-l:r,t,b,mat);
 d(-.6,.2,-1.6,.6,.3125,1.6,11);
 for(const k of [-1,1]){
  for(const a of [-1.05,1.05]){
   // Flatten the contact patch. A stepped alloy rim sits proud of the
   // sidewall, with a recessed dark boss and a separate centre cap.
   for(let j=-6;j<=6;j++){
    const y=j*.05+.3,r=Math.sqrt(.3125**2-(j*.05)**2);
    flank(k,.6,Math.max(0,y-.025),a-r,.8,y+.025,a+r,37)[8]=.47;
    if(Math.abs(j)>3)continue;
    const rim=Math.sqrt(.175**2-(j*.05)**2);
    flank(k,.8,y-.025,a-rim,.825,y+.025,a+rim,54);
   }
   flank(k,.825,.225,a-.075,.8375,.375,a+.075,29)[8]=.24;
   flank(k,.8375,.2625,a-.0375,.85,.3375,a+.0375,54);
  }
  flank(k,.6,.2625,-.725,.7875,.3625,.725,11);
  flank(k,.6,.3625,-.725,.7875,.65,.725,m);
  flank(k,.7875,.3625,-.725,.8,.4125,.725,54);
  for(const a of [-1.4875,1.4875])flank(k,.6,.3125,a-.1125,.7875,.65,a+.1125,m);
  // The compact rear engine carries more steel than the front luggage
  // well. Keep the centre of mass over the original flood sample.
  const lo=k>0?.8875:-1.6,hi=k>0?1.6:-1.15;
  d(-.6,.3125,lo,.6,.65,hi,11)[8]=k>0?.052:.104;
  d(-.7875,.65,lo,.7875,.7625,hi,m);
  d(-.675,.7625,lo,.675,.825,hi,m);
  flank(k,.6,.65,-1.15,.7875,.825,.8875,m);
  flank(k,.7875,.7,-1.5125,.8,.7375,1.5125,54);
  for(const v of [-.55,.575])flank(k,.7875,.4125,v,.8,.7,v+.0125,56)[8]=.045;
  flank(k,.7875,.7625,-.475,.8125,.8,-.3,54);
  flank(k,.55,.825,.9125,.5875,.85,1.5,54);
  flank(k,.625,.825,-1.15,.75,.8625,.8875,56)[8]=.042;
  // Upholstery, head restraints and chromed wing mirrors on stems.
  flank(k,.1,.3125,-.45,.5625,.5,.2,40);
  flank(k,.1,.5,-.45,.5625,1.0875,-.3125,46);
  flank(k,.225,1.0875,-.45,.45,1.225,-.325,40);
  flank(k,.725,.925,.6875,.8375,.9625,.7875,54);
  flank(k,.8375,.9125,.625,.9125,1.0125,.7375,m);
  flank(k,.8375,.925,.6125,.9,1,.625,54);
  // The two bumpers wrap over the lower valances.
  const face=1.625*k;
  d(-.775,.3125,face-.025,.775,k>0?.5625:.55,face+.025,m);
  d(-.775,.3875,k*1.675-.025,.775,.4625,k*1.675+.025,54);
  d(-.2,.475,k*1.6625-.0125,.2,.5625,k*1.6625+.0125,34);
  flank(k,.425,.5625,1.6,.75,.7625,1.6625,54);
  flank(k,.45,.5875,1.6625,.7,.7375,1.6875,18)[8]=.14;
  flank(k,.425,.55,-1.675,.7375,.7,-1.6,32)[8]=.12;
  flank(k,.625,.7,-1.675,.7375,.75,-1.6,31)[8]=.12;
 }
 d(-.425,.55,-1.65,.425,.7625,-1.6,m);
 d(-.425,.5625,1.6,.425,.7625,1.6625,29)[8]=.085;
 for(let i=0;i<3;i++)d(-.35,.5875+i*.0625,1.6625,.35,.6125+i*.0625,1.675,54);
 d(-.575,.625,.55,.575,.825,.8875,40);
 d(-.625,.825,-1.15,.625,.8625,-.7875,56)[8]=.042;
 d(-.625,.825,.55,.625,.8625,.8875,56)[8]=.042;
 // Leave the side lights in their frame openings. All the raked
 // courses overlap in projection, with no open seams between panes.
 for(let i=0;i<8;i++){
  const w=.7375-.0125*i,f=.8875-.0625*i,b=-1.15+.0375*i,y=.8625+i*.0625;
  const r=w-.0625;
  d(-r,y,b,r,y+.0625,b+.05,47);
  d(-r,y,f-.075,r,y+.0625,f,47);
  for(const k of [-1,1]){
   flank(k,r,y,b,w,y+.0625,b+.1125,m);
   if(i%2===0)flank(k,r-.0125,y,-.325,w,y+.125,-.25,56)[8]=.08;
   flank(k,r,y,f-.0875,w,y+.0625,f,m);
   flank(k,w-.0375,y,b+.1125,w-.0125,y+.0625,-.325,47);
   flank(k,w-.0375,y,-.25,w-.0125,y+.0625,f-.0875,47);
  }
 }
 d(-.675,1.3625,-.925,.675,1.3875,.4625,54);
 const roof=m===34?35:41;
 d(-.6625,1.3875,-.9125,.6625,1.4375,.45,roof)[8]=.1;
 d(-.6,1.4375,-.8625,.6,1.475,.4,roof)[8]=.1;
 const runs=gauges(d.take(),'prop');
 for(const a of runs)if(a[6]===m&&a[8]==null)a[8]=.064;
 // The broad centre chords of a tyre can round to the same width.
 s.add('prop',merge(runs),null,0,{tag:'Marina coupe'});
}

// A narrow gutter at each curb with a break in the yellow line for
// the cast drain. The grate bars stand one cell above the dark throat.
function gutter(d,k,a,b){
 const line=(l,r)=>{
  if(l>=r)return;
  const paint=k*3.74375,kerb=k*3.95625;
  d(paint-.04375,0,l,paint+.04375,.0125,r,23);
  d(kerb-.04375,0,l,kerb+.04375,.0125,r,20);
 };
 let start=a;
 for(const z of [-91,-73,-55,-37,-21,-1,17,53,71]){
  if(z<a||z>=b)continue;
  line(start,z);
  const u=k*3.8125;
  d(u-.1875,0,z,u+.1875,.0125,z+.6,29);
  for(let i=0;i<7;i++){
   const h=z+.05+.075*i;
   d(u-.15,.0125,h,u+.15,.025,h+.0375,36);
  }
  for(const e of [-1,1])d(u+e*.16875-.01875,.0125,z,u+e*.16875+.01875,.025,z+.6,11);
  start=z+.6;
 }
 line(start,b);
}
export function bayStreet(s){
 for(const e of [-1,1]){
  const d=pen(e*36,0,0);
  for(const [a,b] of [[-100,27],[45,88]]){
   for(let z=a;z<b;z+=5)d(-.064,0,z,.064,.0125,Math.min(z+2.46,b),22);
   for(const k of [-1,1])gutter(d,k,a,b);
  }
  for(const z of [28,42])for(let i=0;i<10;i++)d(-3.7+.76*i,0,z,-3.29+.76*i,.0125,z+2,22);
  d.send(s,'road',null,0,-1,{pinned:true});
  let i=0;
  for(const z of [-76,-62,-50,-36,-21,-7,5,21,49,62,79]){
   palm(s,e*20,z,++i*3.91+e);
   const k=z+(z===79?-4:4);
   if((e===1&&(k===-46||k===75))||(e===-1&&k===9)||k===25)continue;
   lantern(s,e*21.45,k);
   seat(s,e*21.48,k+1.45,e===1?3:1);
   planter(s,e*21.45,k+2.88,i);
  }
  let j=0;
  for(const z of [-55,-16,8,55])coupe(s,e*38.79,z+e*2,e===1?0:2,[32,35,31,33,62,34][(j+++(e===1?2:0))%6]);
 }
 bayGardens(s);bayQuay(s);baySigns(s);bayInlays(s);
}
