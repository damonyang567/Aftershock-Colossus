// Sweet Hollow Volunteer Firehouse #4. +Z runs from the court into the
// station. The town plants a willow 4.2 m south of the lot marker.
// Leave its entire crown outside the bays, stair and pole well.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,dims,merge} from '../../solid/runs.js';
import {doubleHungWindow} from '../../solid/windowKit.js';
import {raised} from '../../solid/signmaker.js';
import {mountTitle} from '../../solid/clockwork.js';
import {slateProfile} from '../../solid/slate.js';
import {works,register} from '../../solid/coach.js';
import {discWheel} from '../../solid/boxVan.js';
import {sheet,compact,wheel} from '../../solid/saloon.js';
import {pitchedRoof} from './pitchedRoof.js';
import {kitchenSet,livingRoomSet} from './furnishings.js';
import {coffeeMaker,coffeeCup,fridgeNotes,fruitBowl,shoreStudy} from './interiorDetails.js';

const front=16.25,ground=.3,soffit=5.025,upper=5.3,ceiling=8.65,roof=8.9;
const X=[-7.5,-1.5,4.5,7.5],Z=[0,6.5,13],lanes=[-4.5,1.5],hands=[-1,1];
const stairL=5,stairR=7,toe=2.4,tread=.3,rise=.2,landing=toe+24*tread;
const poleX=2.8,poleZ=5.325,well=.825;
const snap=v=>cell(v)*S;
const meets=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];

// Keep joints disjoint even where several castings return into a wall.
// These are the original arrays, never the scratch rows lent by peek().
function site(s,ox,oz){
 const f=s.frame('Sweet Hollow Volunteer Firehouse #4'),parts=[];
 f.x=snap(ox);f.z=snap(oz);f.fitted=true;
 const at=(x=0,y=0,z=0,side=0)=>pen(f.x+x,y,f.z+front+z,side);
 function keep(runs){parts.push({runs,bounds:dims(runs)});}
 function add(runs,kind,seat,bay,tag,options={}){
  keep(runs);
  return s.add(kind,runs,f,seat,{bay,tag,...options});
 }
 function fit(d,kind,seat,bay,tag,holes=[],options){
  const runs=gauges(d.take(),kind),b=dims(runs),cuts=holes.slice();
  for(const a of runs){
   if(a[6]===55&&a[10]==null)a[10]=6; // polished brass
   if(a[6]===18)a[10]=4; // warm opal glass
  }
  for(const p of parts)if(meets(p.bounds,b))for(const r of p.runs)if(meets(r,b))cuts.push(r);
  const rows=stock(runs,cuts);
  if(rows.length)return add(merge(rows),kind,seat,bay,tag,options);
 }
 return {at,fit,add,keep,s,f};
}

function apron({s,at,fit}){
 const d=at();
 // Keep the two court landings between the original fence returns.
 // Split the apron around the willow lawn. A full-width turnout spans
 // the three metres between the town subgrade and Main Street's curb.
 d(-14,-1.875,-8.5,-11,.15,-.225,2);
 d(-14,.15,-8.5,7.75,.225,-.225,5);
 d(-7.75,.15,-26.375,-1.55,.225,-8.5,5);
 d(1.175,.15,-28.375,7.75,.225,-19.5,5);
 d(-1.55,.15,-19.5,7.75,.225,-15.625,5);
 d(4.875,.15,-15.625,7.75,.225,-8.5,5);
 d(1.175,.15,-29.375,2.375,.2,-28.375,21);
 for(const z of [-8.125,-.625])d(-14,.225,z,-7.425,.2375,z+.1,23);
 for(const z of [-15.625,-8.65])d(-1.55,.15,z,4.875,.275,z+.15,20);
 for(const x of [-1.55,4.725])d(x,.15,-15.475,x+.15,.275,-8.65,20);
 for(const x of lanes){
  for(const sign of hands){
   const u=x+sign*2.275;
   d(u-.05,.225,-7.875,u+.05,.2375,-.25,23);
  }
  // A slotted catch basin across each sill, with a dark recessed bed.
  d(x-2.3,.225,-.75,x+2.3,.2375,-.475,29);
  for(let i=0;i<36;i++){
   const u=x-2.25+i*.125;
   d(u,.2375,-.7375,u+.05,.25,-.4875,36);
  }
 }
 for(let j=1;j<=15;j++){
  const z=-1.875*j;
  d(5,.225,z,7.6,.2375,z+.025,20);
  d(4.875,.225,z,5,.2375,Math.min(z+1.65,-.425),22);
 }
 s.add('road',merge(stock(d.take())),null,0,{tag:'Station apron and grates',pinned:true});
 // The low monument identifies the station from the court even with
 // the canopy in leaf. The sign stands on the lawn, off both drives.
 const sign=at(1.9,.15,-15,2);
 sign(-2.075,0,-.3875,2.075,.2,.3875,20);
 sign(-2,.2,-.3125,2,1.475,.3125,7);
 sign(-2.075,1.475,-.375,2.075,1.5875,.375,28);
 sign(-2.125,1.5875,-.4,2.125,1.6375,.4,24)[8]=.035;
 sign(-1.7,.375,.3125,1.7,1.325,.375,35)[8]=.06;
 for(const y of [.4125,1.25])sign(-1.625,y,.375,1.625,y+.0375,.4,55);
 letters(sign,'HOLLOW',0,.9625,.375,.025,55,4,.025);
 letters(sign,'FIRE CO 4',0,.5875,.375,.0375,18,2,.025);
 for(const k of hands){
  const x=k*1.4125;
  // Echo the flared arms of the company's Maltese cross.
  for(const j of hands)for(let i=0;i<3;i++){
   const u=j*(.05+i*.0625),w=.05+i*.025;
   sign(x+u-.0375,.85-w,.375,x+u+.0375,.85+w,.425,32);
   sign(x-w,.85+u-.0375,.375,x+w,.85+u+.0375,.425,32);
  }
  sign(x-.05,.8,.375,x+.05,.9,.4375,55);
 }
 fit(sign,'prop',0,1,'Sweet Hollow Fire 4 • illuminated entrance monument');
 for(const x of [-7.325,-1.5,4.325]){
  for(const [b,h,r,m] of [[.225,.3,.175,29],[.3,.875,.1125,31],[.875,.9625,.1125,34],
   [.9625,1.075,.1125,31],[1.075,1.15,.1125,34],[1.15,1.2125,.1125,31],[1.2125,1.25,.0875,31]])
   cylinder(d,x,b,-1.125,r,h-b,m,8);
  fit(d,'prop',0,x< -2?0:1,'Reflective bay bollard').surface=.0375;
 }
}

// Each upper deck has six independently punchable plates. Perimeter
// masonry and the interior columns land on solid stock at both ends.
// The light belfry has its own reactions on the east roof bay.
function structure({at,fit}){
 const d=at();
 // Effective MPa by column line, north to south. The sign and tower
 // concentrate load at the front, the stair removes it on the east.
 const strength=[
  [2.25,2.35,2.05,1.9, 2.1,1.75,1.55,1.65, 2,1.9,1.7,1.55],
  [.9,1,1.2,1.2, .9,.9,.9,.9, .9,.9,.75,.65]
 ];
 for(let k=0;k<2;k++)for(const [j,z] of Z.entries())for(const [i,x] of X.entries()){
  const b=k?upper:ground,t=k?ceiling:soffit,r=k?.175:.225;
  const bay=Math.min(i,2)+3*Math.min(j,1),inside=j===1&&(i===1||i===2);
  d(x-r,b,z-r,x+r,b+.225,z+r,inside?29:20);
  d(x-r,b+.225,z-r,x+r,t-.15,z+r,inside?8:7);
  d(x-r,t-.15,z-r,x+r,t,z+r,inside?8:28);
  fit(d,'post',k,bay,inside?'Heavy timber bent':'Bonded brick pier',[],{strength:strength[k][4*j+i]*1e6});
 }
 // Through openings also remove the plaster and finish. The landing
 // makes the 25th rise. All four sides of the pole shaft are cut.
 d(stairL,soffit,toe,stairR,upper,landing,1);
 d(poleX-well,soffit,poleZ-well,poleX+well,upper,poleZ+well,1);
 const holes=d.take();
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  const bay=3*j+i,x=i?X[i]:-7.725,z=j?6.5:-.225;
  const r=i===2?7.725:X[i+1],t=j?13.225:6.5;
  d(x,.15,z,r,.275,t,5);
  // Inlay the lane paint into the wearing course. Six tyre contacts
  // and the foot of the pole see exactly the same finished elevation.
  if(i<2)for(const k of hands){
   const a=lanes[i]+k*1.925;
   d(a-.05,.275,z,a+.05,ground,Math.min(t,11.65),23);
   if(j)d(a-.3,.275,11.55,a+.3,ground,11.65,23);
  }
  d(x,.275,z,r,ground,t,21);
  fit(d,'slab',0,bay,'Apparatus floor and parking guides');
  d(x,soffit,z,r,soffit+.025,t,12);
  d(x,soffit+.025,z,r,upper-.05,t,8)[8]=.38;
  d(x,upper-.05,z,r,upper,t,i===2||bay===4?45:9);
  fit(d,'slab',1,bay,'Crew floor • framed stair and pole wells',holes);
  d(x,ceiling,z,r,ceiling+.025,t,12);
  d(x,ceiling+.025,z,r,roof-.05,t,8)[8]=.33;
  d(x,roof-.05,z,r,roof,t,44)[8]=.64;
  fit(d,'slab',2,bay,'Firehouse roof joists and gravel');
 }
 for(const x of [4.75,7.25])for(const z of [.2,2.7]){
  d(x-.1375,roof,z-.1375,x+.1375,12.025,z+.1375,41);
  fit(d,'post',2,2,'Belfry timber upright',[],{strength:.21e6});
 }
 d(4.45,12.025,-.1,7.55,12.175,3,8)[8]=.52;
 fit(d,'slab',3,2,'Belfry tie beams');
}

// A struck segmental arch. Loft each voussoir between its radial joints
// in the same horizontal courses used for collision. A missing piece
// interrupts the fitted face at the cut, including inside the reveal.
function arch({at,add,f},x,bay){
 const d=at(x),spring=3.55,rise=1,span=2.45,R=(span*span+rise*rise)/(2*rise);
 const centre=spring+rise-R,angle=Math.asin(span/R);
 const runs=[],bands=[];
 function polygon(points,z,Z,m){
  const ys=[...new Set(points.map(p=>p[1]))].sort((a,b)=>a-b);
  for(let i=1;i<ys.length;i++){
   const y=ys[i-1],Y=ys[i],middle=(y+Y)/2;
   const edges=[];
   for(let j=0;j<points.length;j++){
    const [u,b]=points[j],[v,t]=points[(j+1)%points.length];
    if(Math.min(b,t)<middle&&Math.max(b,t)>middle)edges.push(h=>u+(v-u)*(h-b)/(t-b));
   }
   edges.sort((a,b)=>a(middle)-b(middle));
   const [l,r]=edges,n=cell((Y-y)*.5),first=runs.length;
   for(let j=0;j<n;j++){
    const h=y+j*.025;
    d(l(h+.0125),h,z,r(h+.0125),h+.025,Z,m);
   }
   const rows=d.take();if(!rows.length)continue;
   runs.push(...rows);
   const edge=h=>[f.x+x+l(h),h,f.z+front+z,f.x+x+r(h),f.z+front+Z];
   bands.push({first,end:runs.length,low:edge(y),high:edge(Y)});
  }
 }
 const segment=(i,r)=>{
  const a=angle*(i/25*2-1);
  return [snap(Math.sin(a)*r),Math.round((centre+Math.cos(a)*r)*40)/40];
 };
 for(let i=0;i<25;i++){
  const a=segment(i,R),b=segment(i+1,R),key=i===12;
  const c=segment(i+1,R+.2625),e=segment(i,R+.2625);
  polygon([a,b,c,e],key?-.425:i%2?-.375:-.35,-.225,key?28:i%3?51:28);
 }
 // Broad red spandrels above the curved soffit. Keep the two halves
 // separate up to the crown and seat a continuous header above them.
 for(const k of hands)for(let i=0;i<12;i++){
  const a=segment(i,R),b=segment(i+1,R);
  polygon([[k*a[0],a[1]],[k*b[0],b[1]],[k*-2.775,b[1]],[k*-2.775,a[1]]],-.225,.175,7);
 }
 const part=add(runs,'wall',1,bay,'Segmental brick arch • radial stone voussoirs');
 part.stock=true;part.surface=slateProfile(part,{bands});
}

function overhead({at,fit},x,bay){
 const d=at(x);
 // Both sectional doors are fully raised. The bottom seal has just
 // turned the corner. The glazed lites are real holes in the leaf.
 for(const k of hands){
  const a=k*2.475;
  d(a-.05,ground,.225,a+.05,4.075,.325,11);
  for(let j=0;j<7;j++){
   const t=j*Math.PI/14,h=4+.3875*Math.sin(t),z=.65-.375*Math.cos(t);
   d(a-.05,h-.0625,z-.05,a+.05,h+.0625,z+.0625,54);
  }
  d(a-.05,4.325,.65,a+.05,4.425,4.6,54);
  for(const z of [1.05,4.4])d(a-.05,4.425,z,a+.05,soffit,z+.075,11);
 }
 d(-2.45,4.1375,.3,2.45,4.375,.425,32);
 d(-2.45,4.1,.3,2.45,4.1375,.425,37);
 for(let j=0;j<7;j++){
  const z=.425+j*.55;
  d(-2.45,4.3625,z,2.45,4.4125,z+.0375,11);
  for(let i=0;i<5;i++){
   const a=-2.45+i*.98;
   d(a,4.35,z+.0375,a+.0875,4.425,z+.55,32);
   d(a+.0875,4.35,z+.0375,a+.98,4.425,z+.1,32);
   d(a+.0875,4.35,z+.4875,a+.98,4.425,z+.55,32);
   d(a+.0875,4.375,z+.1,a+.98,4.4125,z+.4875,j===1?10:32);
  }
 }
 d(-.075,4.625,.875,.075,4.7125,4.75,11);
 d(-.075,4.425,1,.075,4.625,1.1,36);
 d(-.3,4.525,4.475,.3,soffit,4.9875,32)[8]=.05;
 d(-.225,4.4875,4.525,.225,4.525,4.95,18);
 fit(d,'awning',1,bay,'Raised red overhead door • tracks, panels and opener');
}

function bayFront(h){
 const {at,fit,s}=h,d=at();
 for(const [bay,x] of lanes.entries()){
  arch(h,x,bay);
  for(const k of hands){
   const a=x+k*2.6125;
   d(a-.1625,ground,-.225,a+.1625,3.55,.175,7);
   d(a-.1625,ground,-.275,a+.1625,.875,-.225,26);
   fit(d,'wall',0,bay,'Engine bay jamb');
  }
  d(x-2.775,4.55,-.225,x+2.775,soffit,.175,7);
  fit(d,'wall',1,bay,'Engine bay header');
  overhead(h,x,bay);
 }
 for(const [i,x] of X.entries()){
  const bay=Math.min(i,2),w=i===3?.275:.4875;
  d(x-w,.225,-.375,x+w,.475,-.225,20);
  d(x-w,.475,-.35,x+w,.9,-.225,26);
  d(x-w,.9,-.4,x+w,1,-.225,28);
  d(x-w+.0625,1,-.3,x+w-.0625,3.4125,-.225,7);
  d(x-w,3.4125,-.4125,x+w,3.55,-.225,28);
  for(let j=0;j<5;j++)d(x-w+.0625,1.125+.45*j,-.325,x+w-.0625,1.2+.45*j,-.3,26);
  fit(d,'trim',0,bay,'Clinker plinth and limestone springer');
  // Carriage lamps on the outer piers and both sides of the front door.
  d(x-.0875,2.475,-.475,x+.0875,2.875,-.3,29);
  d(x-.1625,2.4,-.7125,x+.1625,2.4875,-.4,29);
  d(x-.1125,2.4875,-.675,x+.1125,2.85,-.45,18);
  for(const u of [-.125,.1])d(x+u,2.4875,-.6875,x+u+.025,2.85,-.6625,29);
  d(x-.1875,2.85,-.7375,x+.1875,2.925,-.3875,29);
  d(x-.1125,2.925,-.6625,x+.1125,3,-.4625,55);
  fit(d,'fixture',0,bay,'Bronze carriage lantern');
 }
 // The cast lettering is cuttable down to the individual serifs.
 const sign=at(-1.5,0,0,2);
 sign(-6.0625,4.975,.175,6.0625,5.775,.3375,35)[8]=.067;
 for(const y of [4.95,5.775])sign(-6.2,y,.175,6.2,y+.075,.45,28);
 for(const y of [5.075,5.675])sign(-5.95,y,.3375,5.95,y+.025,.3625,55);
 for(const x of [-5.95,5.925])sign(x,5.1,.3375,x+.025,5.675,.3625,55);
 const title=raised(sign,'SWEET HOLLOW VOLUNTEER FIREHOUSE',0,5.1875,.3375,.3875,.21,true);
 const board=fit(sign,'trim',1,1,'Sweet Hollow Volunteer Firehouse • cast inscription');
 mountTitle(s,board,2,title);
}

// A bay pen faces outwards. Leave clear reveals through both the
// stretcher bond and the interior plaster, including the rear exit.
function elevation({fit},d,w,k,bay,windows,door=false){
 const b=k?upper:ground,t=k?ceiling:soffit;
 const sill=k?5.975:1.825,top=k?8.1:3.925;
 for(const [x,width,lift] of windows){
  const l=x-width/2,r=x+width/2;
  doubleHungWindow(d,l,sill,r,top,.175,1,{dressing:'blinds',openRatio:lift,
   tilt:bay%2?-.34:.56,casingMat:35,frameMat:41,headerMat:28,slatMat:41});
  fit(d,'sash',k,bay,'Six-over-one sash • Venetian blinds');
  d(l-.1125,top-.1375,.175,r+.1125,top,.225,28);
  d(l-.0875,sill-.0625,.175,r+.0875,sill,.275,28);
  if(k){
   for(const u of [l,r-.125])d(u,sill-.2125,.175,u+.125,sill-.0625,.2375,51);
  }
  fit(d,'trim',k,bay,'Projecting sill and stone hood');
 }
 for(const [x,width] of windows)d(x-width/2,sill,-.2,x+width/2,top,.2,1);
 if(door)d(-.9375,b,-.2,.9375,b+2.5625,.25,1);
 const holes=d.take();
 d(-w,b,-.1375,w,t,.175,7);
 d(-w,b,-.175,w,b+.15,-.1375,40);
 d(-w,b+.15,-.175,w,t,-.1375,12);
 if(!k){
  d(-w,ground,.175,w,.875,.2125,26);
  d(-w,.875,.175,w,.95,.25,28);
 }
 fit(d,'wall',k,bay,'Red brick with plaster lining',holes);
 if(door){
  for(const x of [-.9375,.8375])d(x,b,-.175,x+.1,b+2.5625,.25,35);
  d(-.8375,b+2.4375,-.175,.8375,b+2.5625,.25,35);
  // An outward opening leaf with kick plate, wired light and push bar.
  d(-.9,b+.025,.25,-.825,b+1.15,1.9125,35);
  d(-.9,b+1.15,.25,-.825,b+2.275,.475,35);
  d(-.9,b+1.15,1.6875,-.825,b+2.275,1.9125,35);
  d(-.875,b+1.15,.475,-.85,b+2.275,1.6875,10);
  d(-.9,b+2.275,.25,-.825,b+2.4125,1.9125,35);
  d(-.825,b+.1,.3,-.8125,b+.325,1.875,54);
  d(-.825,b+.925,.4,-.75,b+1.025,1.775,54);
  fit(d,'sash',0,bay,'Open yard door');
  d(-.525,3,-.25,.525,3.35,-.175,35);
  const reverse=(l,y,z,r,Y,Z,m)=>d(-r,y,-Z,-l,Y,-z,m);
  letters(reverse,'EXIT',0,3.0875,.25,.025,50,3,.0125);
  fit(d,'fixture',0,bay,'Illuminated yard exit');
 }
}

function walls(h){
 const {at,fit}=h;
 for(let k=0;k<2;k++){
  const margin=k?.175:.225;
  const pair=[[ -1.325,1.425,.38],[1.325,1.425,.61]];
  if(k)for(const [i,x] of lanes.entries())elevation(h,at(x,0,0,2),3-margin,k,i,pair);
  for(const [i,x] of [...lanes,6].entries()){
   const lights=i===2?[[0,1.3,.55]]:i===1?k?[]:[[-1.8,1.075,.73],[1.8,1.075,.61]]:pair;
   elevation(h,at(x,0,13),(i===2?1.5:3)-margin,k,3+i,lights,!k&&i===1);
  }
  for(const hand of hands)for(let j=0;j<2;j++){
   const bay=(hand<0?0:2)+3*j,z=j?9.75:3.25;
   const lights=hand<0||k?pair:[[j?-1.8:1.575,1.5,.58]];
   elevation(h,at(hand*7.5,0,z,hand<0?3:1),3.25-margin,k,bay,lights);
  }
 }
 const d=at();
 for(const x of X){
  d(x-.2625,upper,-.25,x+.2625,ceiling,-.175,7);
  d(x-.3375,8.2375,-.325,x+.3375,8.4,-.175,28);
  fit(d,'trim',1,Math.min(X.indexOf(x),2),'Brick pilaster');
 }
 // Soldier course, modillions, projecting cornice and zinc weather cap.
 // Split the continuous outline at the same joints as the roof plates.
 for(let side=0;side<4;side++){
  const end=side%2===1;
  for(let i=0;i<(end?2:3);i++){
   const bay=side===0?3+i:side===2?i:3*i+(side===1?2:0);
   const x=end?(side===1?7.5:-7.5):(X[i]+X[i+1])/2;
   const z=end?3.25+6.5*i:side===0?13:0;
   const a=at(x,0,z,side),w=end?3.25:(X[i+1]-X[i])/2;
   if(side!==2){
    a(-w,4.95,.175,w,5.375,.25,26);
    a(-w,5.375,.175,w,5.4625,.3125,28);
    fit(a,'trim',1,bay,'Masonry belt course');
   }
   a(-w,8.3375,.175,w,8.45,.3375,28);
   a(-w,8.45,.175,w,8.65,.2625,26);
   const n=Math.round(w*4);
   for(let j=0;j<n;j++){
    const u=w*((j+.5)*2/n-1);
    a(u-.1125,8.45,.2625,u+.1125,8.65,.4125,28);
   }
   a(-w,8.65,.225,w,8.825,.5,28);
   a(-w,8.825,.225,w,8.9,.575,36)[8]=.075;
   a(-w,roof,.025,w,9.2375,.225,7);
   a(-w,9.2375,-.0125,w,9.325,.275,28);
   fit(a,'roof',2,bay,'Brick parapet • dentil cornice');
  }
 }
 // Return the mouldings around each corner. The copings overlap in
 // plan, but each mitre has a single owner in the lattice.
 for(const x of [-7.5,7.5])for(const z of [0,13]){
  const a=at(x,0,z),bay=(x>0?2:0)+(z?3:0);
  a(-.25,4.95,-.25,.25,5.375,.25,26);
  a(-.3125,5.375,-.3125,.3125,5.4625,.3125,28);
  fit(a,'trim',1,bay,'Belt course return');
  for(const [b,t,r,m] of [[8.3375,8.45,.3375,28],[8.45,8.65,.4125,28],
   [8.65,8.825,.5,28],[8.825,8.9,.575,36],[8.9,9.2375,.225,7],[9.2375,9.325,.275,28]])
   a(-r,b,-r,r,t,r,m)[8]=m===36?.075:1;
  fit(a,'roof',2,bay,'Corner modillion and cap');
 }
}

function entrance({at,fit}){
 const d=at(6,ground,0,2);
 // A recessed pair of doors held against the returns. The two pulls
 // and the handrails leave a direct line from the court up the stair.
 for(const k of hands){
  const u=k*1.1375;
  d(u-.1375,0,-.175,u+.1375,3,.2,7);
  d(u-.2,0,.2,u+.2,2.9,.325,28);
  d(u-.2375,2.9,.2,u+.2375,3.0625,.4125,28);
  const x=k*.975;
  d(x-.05,0,-.175,x+.05,2.95,.2125,35);
  d(x-.0375,.0125,-1.1,x+.0375,.85,-.175,32);
  d(x-.0375,2.2625,-1.1,x+.0375,2.4,-.175,32);
  for(const z of [-1.1,-.275])d(x-.0375,.85,z,x+.0375,2.2625,z+.1,32);
  d(x-.05,.1375,-1.025,x+.05,.7125,-.275,26);
  d(x-.0125,.85,-1,x+.0125,2.2625,-.275,10);
  d(x-.125,.85,-1.0125,x+.125,1.2,-.9625,55);
 }
 d(-1,2.4,-.1125,1,2.5125,.2125,35);
 for(const x of [-.6125,-.025,.5625])d(x,2.5125,-.0125,x+.05,2.95,.0625,35);
 d(-.925,2.5125,0,.925,2.95,.025,10);
 d(-1.275,2.95,-.175,1.275,soffit-ground,.175,7);
 d(-1.2,3.0625,.175,1.2,3.5375,.35,35);
 letters(d,'CREW',0,3.175,.35,.0375,41,3);
 d(-1.3125,3.5375,.175,1.3125,3.6625,.5375,28);
 fit(d,'wall',0,2,'Recessed crew entrance and transom');
 d(-1.325,upper-ground,-.175,1.325,ceiling-ground,.175,7);
 d(-1.325,soffit-ground,.175,1.325,upper-ground+.25,.3375,28);
 fit(d,'wall',1,2,'Tower breast');
 // The station number in an enamel Maltese cross with a gilded rim.
 const badge=at(6,7.05,0,2);
 for(const [r,z,m,inset] of [[1.1,.175,55,0],[1.025,.2375,32,.05]]){
  for(let i=0;i<24;i++)for(const k of hands){
   const t=(i+.5)/24,a=k<0?-r*(i+1)/24:r*i/24,b=a+r/24;
   const w=Math.min(.2+.4*t*t-inset,Math.sqrt(1-t*t)*1.125);
   badge(-w,a,z,w,b,z+.0625,m)[8]=.075;
   badge(a,-w,z,b,w,z+.0625,m)[8]=.075;
  }
 }
 const upright=(x,z,y,X,Z,Y,m)=>badge(x,y,z,X,Y,Z,m);
 cylinder(upright,0,.3,0,.65,.0625,55,32);
 cylinder(upright,0,.3625,0,.575,.0375,26,32);
 letters(badge,'4',0,-.39375,.4,.1125,41,1,.05);
 fit(badge,'trim',1,2,'Sweet Hollow • Company 4 badge');
}

// The kitchen exhaust and rooftop air handler bear on the back plates.
// Fans, screens and the riser leave with the roof when its supports go.
function roofPlant({at,fit}){
 const d=at(-3.8,roof,9.8);
 for(const x of [-1.2,1])d(x,0,-.8,x+.2,.1625,.8,11)[8]=.09;
 d(-1.325,.1625,-.875,1.325,.25,.875,11)[8]=.04;
 d(-1.275,.25,-.825,1.275,1.075,.825,36)[8]=.016;
 for(const k of hands){
  const a=k<0?-.8625:.825;
  d(-1.2,.3375,a,.55,.975,a+.0375,29);
  for(let j=0;j<8;j++)d(-1.2,.375+j*.075,a-.0125,.55,.4+j*.075,a+.05,54);
  d(.675,.3375,a,1.1875,.975,a+.0375,54);
  d(.7375,.6125,a-.0125,.8,.75,a+.05,11);
 }
 d(-1.325,1.075,-.875,1.325,1.125,.875,54);
 for(const x of [-.625,.625]){
  cylinder(d,x,1.125,0,.5,.05,29,16);
  cylinder(d,x,1.175,0,.125,.05,36,8);
  for(let j=-5;j<=5;j++){
   const z=j*.0875,w=Math.sqrt(.25-z*z);
   d(x-w,1.225,z-.0125,x+w,1.25,z+.0125,54);
  }
  for(const u of [-.3125,0,.3125]){
   const w=u?.375:.5;
   d(x+u-.0125,1.175,-w,x+u+.0125,1.225,w,36);
  }
 }
 fit(d,'fixture',2,3,'Air handler • twin fan guards and intake louvers');
 const vent=at(.7,roof,12.125);
 vent(-.475,0,-.475,.475,.1,.475,11);
 for(const [b,t,r,m] of [[.1,.2,.3625,36],[.2,.875,.25,54],[.875,.95,.375,36],
  [.95,1.125,.3,29],[1.125,1.25,.4125,36],[1.25,1.3,.35,54]])
  cylinder(vent,0,b,0,r,t-b,m,12);
 fit(vent,'fixture',2,4,'Mess exhaust and spun rain cowl').surface=.0625;
}

function belfry(h){
 const {at,fit}=h,d=at(6,0,1.45);
 for(const k of hands){
  const u=k*1.25;
  d(-1.45,roof,u-.15,1.45,9.6125,u+.15,7);
  d(u-.15,roof,-1.25,u+.15,9.6125,1.25,7);
  for(const z of [-1.25,1.25]){
   for(const [r,b,t,m] of [[.2375,9.6,9.875,28],[.2,9.875,9.95,55],[.175,9.95,11.6,35],
    [.2,11.6,11.75,55],[.225,11.75,12.025,41]])
    d(u-r,b,z-r,u+r,t,z+r,m)[8]=m===35||m===55?.057:.5;
  }
 }
 d(-1.525,9.5,-1.525,1.525,9.65,1.525,28)[8]=.55;
 d(-1.575,9.65,-1.575,1.575,9.725,1.575,24)[8]=.03;
 fit(d,'wall',2,2,'Belfry • copper sill and open arcade');
 // Uplights in bronze pots inside the open arches. Keep the middle
 // of the sill clear so the clapper can be seen from the apron.
 for(const k of hands)for(const j of hands){
  const x=k*.875,z=j*.875;
  cylinder(d,x,9.725,z,.1375,.075,29,8);
  cylinder(d,x,9.8,z,.1125,.0375,55,8);
  cylinder(d,x,9.8375,z,.0875,.0375,18,6);
 }
 fit(d,'fixture',2,2,'Belfry • four recessed bell lights');
 const braces=pitchedRoof(h);
 for(const k of hands){
  // Deep curved knee braces under the eaves, on all four faces.
  for(const sign of hands)for(let j=0;j<8;j++){
   const v=j/8,w=(j+1)/8;
   const inner=t=>.45+.575*Math.sqrt(1-t*t);
   const outer=j<2?1.075:j<4?1.05:1.025;
   const edge=(t,side)=>{
    const a=sign<0?-outer:inner(t),b=sign<0?-inner(t):outer;
    const l=k*1.25-.075,r=k*1.25+.075;
    return side?[6+a,front+1.45+l,6+b,front+1.45+r]:[6+l,front+1.45+a,6+r,front+1.45+b];
   };
   for(const side of [0,1])braces.band(11.45+.6*v,Math.min(12.025,11.45+.6*w),j===7?2:3,edge(v,side),edge(w,side),41,1);
  }
 }
 braces.send('trim',3,2,'Fitted belfry knee braces');
 d(-1.625,12.025,-1.625,1.625,12.15,1.625,41);
 d(-1.725,12.15,-1.725,1.725,12.225,1.725,24)[8]=.05;
 d(-1.25,11.6,-.125,1.25,12.025,.125,40);
 d(-.575,11.45,-.1625,.575,11.6,.1625,40);
 d(-.125,11.325,-.125,.125,11.45,.125,29);
 for(const k of hands){
  const x=k*.4125;
  d(x-.05,11.425,-.1875,x+.05,12.025,.1875,29)[8]=.09;
  for(const y of [11.5125,11.8375])for(const j of hands){
   const z=j*.2;
   d(x-.0375,y,z-.0125,x+.0375,y+.0625,z+.0125,55);
  }
 }
 fit(d,'trim',3,2,'Bell yoke • iron stirrups and copper drip');
 // The grooved wheel faces the side arch. Its rope leaves the forward
 // tangent and returns through a fairlead in the sill.
 const wheel=(z,x,y,Z,X,Y,m)=>d(x,y,z,X,Y,Z,m);
 cylinder(wheel,0,.575,11.525,.0875,.45,29,8);
 cylinder(wheel,0,.8,11.525,.4625,.0875,55,26,.4);
 cylinder(wheel,0,.8875,11.525,.1375,.0375,55,10);
 d(.8,11.0875,-.0375,.8875,11.9625,.0375,29);
 d(.8,11.4875,-.4375,.8875,11.5625,.4375,29);
 d(.825,9.725,-.4875,.8625,11.525,-.45,9);
 cylinder(d,.85,9.725,-.4625,.1,.075,55,8);
 fit(d,'fixture',3,2,'Bell • spoked tolling wheel, axle and pull rope');
 // Hollow bronze casting. The mouth turns outward and has its own
 // return, so from below the clapper is visible inside the skirt.
 const rings=[[10.1,.7625],[10.1875,.7875],[10.25,.675],[10.35,.575],
  [10.4125,.55],[10.475,.5],[10.625,.4625],[10.925,.4],[11,.425],
  [11.125,.375],[11.2,.425],[11.275,.3375],[11.3375,.2625]];
 const bronze=(...v)=>{const a=d(...v);a[8]=.19;};
 for(let i=0;i<rings.length-1;i++){
  const [y,r]=rings[i],[Y,R]=rings[i+1],n=Math.ceil((Y-y)/.075);
  const m=y===10.35||y===10.925?24:55;
  for(let j=0;j<n;j++){
   const radius=r+(R-r)*(j+.5)/n;
   cylinder(bronze,0,y+(Y-y)*j/n,0,radius,(Y-y)/n,m,Math.ceil(radius*32),y<11.125?radius-.1125:0);
  }
 }
 const bell=fit(d,'fixture',3,2,'Bronze fire bell');
 bell.surface=.05;bell.stock=true;bell.blend=true;
 cylinder(d,0,10.1875,0,.0375,.9375,29,6);
 for(const [y,r,t] of [[9.875,.0625,.075],[9.95,.125,.15],[10.1,.0875,.0875]])
  cylinder(d,0,y,0,r,t,55,10);
 fit(d,'fixture',3,2,'Cast bell clapper').surface=.0375;
 // Four hollow slate pitches with a kicked eave and a copper finial.
 const cap=pitchedRoof(h);
 for(const [b,t,r,R,n] of [[12.225,12.5,1.7625,1.2625,11],[12.5,14.1,1.2625,.1,32]]){
  for(let side=0;side<4;side++){
   const edge=w=>{
    const a=w-Math.min(.1875,w);
    const [x,z,X,Z]=[[-w,-w,w,-a],[-w,a,w,w],[-w,-a,-a,a],[a,-a,w,a]][side];
    return [6+x,front+1.45+z,6+X,front+1.45+Z];
   };
   cap.band(b,t,n,edge(r),edge(R),43,.25);
   // A folded copper hip tracks the same two pitches as the slate.
   const k=side%2?1:-1,j=side<2?1:-1;
   const hip=w=>{
    const x=6+k*(w+.025),z=front+1.45+j*w;
    return [x-.025,z-.0625,x+.025,z+.0625];
   };
   cap.band(b,t,n,hip(r),hip(R),24,.09);
  }
 }
 cap.send('roof',3,2,'Fitted slate bell tower • flared hip');
 for(const [r,b,t] of [[.1625,14.1,14.2],[.05,14.2,15.025],[.1,14.275,14.5],[.1375,14.325,14.45]])
  cylinder(d,0,b,0,r,t-b,55,8);
 fit(d,'trim',3,2,'Gilt finial').surface=.0375;
 // Arrow vane with a red swallowtail and a brass quill.
 cylinder(d,0,14.6875,0,.1125,.1,55,10);
 d(-1.0375,14.7125,-.025,.975,14.7625,.025,55)[10]=5;
 for(let i=0;i<9;i++){
  const u=.0375*i,v=.025*i;
  d(.9625+u,14.5125+v,-.025,1+u,14.9625-v,.025,55)[10]=5;
  for(const k of hands){
   const y=14.7375+k*(v+.0375);
   d(-.9875-u,y-.025,-.0125,-.65-u,y+.025,.0125,32)[8]=.11;
  }
 }
 fit(d,'trim',3,2,'Company 4 • swallowtail wind vane');
}

function circulation(h){
 const {at,fit}=h,d=at();
 const rail=pitchedRoof(h);
 for(const k of hands){
  const x=6+k*.925;
  const grip=z=>[x-.05,front+z-.075,x+.05,front+z+.075];
  rail.band(ground+1.075,upper+.875,144,grip(toe),grip(landing),40,.85);
  const gripPart=rail.send('trim',0,2,'Raked walnut handrail');
  h.keep(gripPart.peek().map(a=>a.slice()));
  for(const [y,z] of [[ground,toe],[upper,landing]]){
   d(x-.0625,y,z-.0625,x+.0625,y+1.05,z+.0625,40);
   d(x-.0875,y+1.05,z-.0875,x+.0875,y+1.1125,z+.0875,55);
   fit(d,'trim',y===upper?1:0,y===upper?5:2,'Turned stair newel');
  }
 }
 for(let j=0;j<24;j++){
  const z=toe+tread*j,y=ground+(j+1)*rise;
  d(stairL,y-.05,z,stairR,y,z+tread,9);
  d(stairL,Math.max(ground,y-rise-.075),z,stairR,y-.05,z+.05,41);
  d(stairL,Math.max(ground,y-.275),z+.05,stairR,y-.05,z+tread,8)[8]=.19;
  d(stairL+.1375,y-.05,z-.025,stairR-.1375,y,z,55)[8]=.045;
  for(const k of hands){
   const x=6+k*.925;
   d(x-.025,y,z+.125,x+.025,y+.975,z+.175,29)[8]=.17;
  }
  if(j===11||j===23)fit(d,'stair',0,j<12?2:5,'Oak stair • 200 mm rise, 300 mm going');
 }
 // Guard both long edges upstairs and the open end above the foot.
 function guard(x,z,X,Z,bay){
  const n=Math.round(Math.hypot(X-x,Z-z)/.28);
  for(let i=0;i<=n;i++){
   const a=x+(X-x)*i/n,b=z+(Z-z)*i/n,r=i%5?.01875:.0375;
   d(a-r,upper,b-r,a+r,upper+.975,b+r,29)[8]=.16;
  }
  for(const [y,t,r,m] of [[.075,.1375,.0375,35],[.975,1.05,.05,40]])
   d(x-r,upper+y,z-r,X+r,upper+t,Z+r,m);
  fit(d,'trim',1,bay,'Gallery balustrade');
 }
 for(const x of [stairL-.0625,stairR+.0625])guard(x,toe-.0625,x,landing,5);
 guard(stairL-.0625,toe-.0625,stairR+.0625,toe-.0625,2);
 for(const x of [poleX-.9,poleX+.9])guard(x,poleZ-.9,x,poleZ+.9,1);
 guard(poleX-.9,poleZ-.9,poleX+.9,poleZ-.9,1);
 // Offset the drop to the open side of the rail. There is room to
 // descend alongside the shaft without clipping the lip of the floor.
 const z=poleZ-.1875,p=at(poleX,0,z);
 // A 3 mm wall on a 125 mm tube. Use the turning die while the shaft
 // is intact, and retain the round collision stock when it is cut.
 const r=.0625,gauge=1-(1-.003/r)**2;
 cylinder((...v)=>{p(...v)[8]=gauge;},0,ground,0,r,ceiling-ground,55,10);
 const pole=fit(p,'trim',1,1,'Polished brass fire pole');
 mountTitle(h.s,pole,0,[],[{stock:pole.peek().map(a=>a.slice()),r,m:55,h:ceiling-ground,
  x:h.f.x+poleX,y:ground,z:h.f.z+front+z,lean:0}]);
 for(const k of [0,2]){
  const y=(a,b)=>k?ceiling-b:ground+a;
  for(const [a,b,r,m] of [[0,.0625,.2375,29],[.0625,.0875,.225,55],[.0875,.125,.15,55],
   [.125,.2125,.1125,55],[.2125,.2375,.125,24],[.2375,.2625,.1,55]])
   cylinder((...v)=>{p(...v)[8]=.12;},0,y(a,b),0,r,b-a,m,10,.0625);
  for(const x of hands)for(const w of hands)
   p(x*.125-.025,y(.0875,.1125),w*.125-.025,x*.125+.025,y(.0875,.1125)+.025,w*.125+.025,29);
  fit(p,'trim',k,1,'Pole • bolted bell-mouth brass socket');
 }
 // A single wearing course. Four sets of black chevrons are inlaid
 // flush in the yellow perimeter, clear of the open landing side.
 const pad=(...v)=>{p(...v)[8]=.31;}; // foamed rubber
 for(const k of hands)for(let j=0;j<5;j++){
  const u=.7375+.03125*j,v=.05*j;
  for(const w of hands){
   const x=k*u,z=w*v;
   pad(x-.05,ground,z-.0375,x+.05,ground+.05,z+.0375,37);
   pad(z-.0375,ground,x-.05,z+.0375,ground+.05,x+.05,37);
  }
 }
 // Matching 25 mm chords keep the two colours flush. Stop the mat
 // under the outer edge of the flange, outside the shaft's bore.
 cylinder(pad,0,ground,0,.75,.05,37,60,.2125);
 cylinder(pad,0,ground,0,.95,.05,23,76,.75);
 fit(p,'prop',0,1,'Fire pole landing pad');
 // Face the crew entrance, out from under the raised bay door.
 const fascia=at(poleX+well+.45,soffit,poleZ,1);
 fascia(-.925,-.3375,0,.925,0,.1,35)[8]=.055;
 for(const y of [-.3375,-.0375])fascia(-.925,y,.1,.925,y+.0375,.125,55);
 letters(fascia,'FIRE POLE',0,-.25,.1,.025,41,1,.025);
 for(const k of hands){
  const x=k*.8;
  fascia(x-.0625,-.25,.1,x+.0625,-.0875,.15,29);
  fascia(x-.0375,-.225,.15,x+.0375,-.1125,.175,18);
 }
 fit(fascia,'fixture',1,1,'Fire pole • illuminated drop sign');
}

// Four numbered turnout stations along the back wall. The brass coat
// hooks, retroreflective tape, helmets and paired boots can all shear.
function turnout({at,fit},x,i){
 const d=at(x,ground,12.825,2);
 d(-.4375,0,0,.4375,.125,.675,11)[8]=.05;
 d(-.4375,.125,0,.4375,2.25,.05,32)[8]=.065;
 for(const u of [-.4375,.4])d(u,.125,.05,u+.0375,2.25,.625,32)[8]=.07;
 for(const y of [.125,.6,1.775,2.25])d(-.4375,y,0,.4375,y+.05,.65,32)[8]=.088;
 d(-.4375,2.3,0,.4375,2.5375,.625,35)[8]=.035;
 letters(d,'0'+i,0,2.325,.625,.025,41,1,.0125);
 for(const k of hands){
  const a=k*.1625;
  d(a-.1125,.175,.15,a+.1125,.525,.4125,37)[8]=.19;
  d(a-.1125,.175,.4125,a+.1125,.325,.5625,37)[8]=.26;
  d(a-.1125,.4625,.1375,a+.1125,.525,.15,23);
  d(a-.1125,.4625,.4125,a+.1125,.525,.425,23);
 }
 d(-.025,1.5625,.05,.025,1.7125,.3,55);
 d(-.2375,.7625,.1375,.2375,1.625,.4375,46)[8]=.046;
 d(-.1125,1.625,.225,.1125,1.7,.4,56)[8]=.1;
 for(const k of hands){
  const u=.2875*k;
  d(u-.075,.9375,.2125,u+.075,1.5625,.425,46)[8]=.092;
  for(const y of [.9875,1.0625])d(u-.075,y,.425,u+.075,y+.05,.45,23);
 }
 for(const y of [.8375,1.3125]){
  d(-.2375,y,.4375,.2375,y+.0875,.45,23);
  d(-.2375,y+.025,.45,.2375,y+.0625,.4625,22);
 }
 d(-.025,.7625,.4375,.025,1.625,.4625,29)[8]=.05;
 const m=i===1?34:i%2?31:32;
 cylinder(d,0,1.825,.325,.3,.05,m,8);
 cylinder(d,0,1.875,.325,.2,.15,m,8);
 cylinder(d,0,2.025,.325,.15,.075,m,6);
 d(-.0875,1.875,.525,.0875,2.0875,.5625,56);
 letters(d,'4',0,1.9375,.5625,.0125,23,1,.0125);
 fit(d,'furniture',0,3,'Turnout '+i+' • helmet, coat and boots');
}

function apparatus(h){
 const {at,fit}=h;
 for(let i=0;i<4;i++)turnout(h,-6.6375+i*.925,i+1);
 // A wall-mounted breathing-air rack with spun cylinders and regulators.
 const d=at(7.325,ground,11.3,3);
 d(-1.25,0,0,1.25,.175,.55,35)[8]=.044;
 d(-1.25,.175,0,1.25,1.4,.0625,11)[8]=.067;
 for(let i=-2;i<=2;i++){
  const x=i*.4625;
  for(const [y,r,h,m] of [[.175,.1375,.075,37],[.25,.15,.7875,36],[1.0375,.15,.1125,31],
   [1.15,.1375,.05,36],[1.2,.1,.05,36],[1.25,.0625,.1,55]])
   cylinder(d,x,y,.25,r,h,m,7);
  d(x-.1125,1.35,.2125,x+.1125,1.4,.2875,29);
 }
 for(const y of [.4875,.9])d(-1.25,y,.4,1.25,y+.0625,.45,32);
 fit(d,'furniture',0,5,'Breathing air • five SCBA cylinders');
 // Tuck the workbench under the tall end of the flight so both sides
 // of the truck have a continuous aisle past the pump connections.
 const bench=at(7.325,ground,8.35,3);
 for(const x of [-1.3625,1.2625]){
  for(const z of [.075,.6])bench(x,0,z,x+.1,.925,z+.1,11);
 }
 bench(-1.45,.925,0,1.45,1,.75,9);
 bench(-1.3125,.15,.0625,.15,.9,.6375,32)[8]=.072;
 for(let i=0;i<5;i++){
  const y=.1625+i*.1375;
  bench(-1.3,y,.6375,.1375,y+.125,.6625,26);
  bench(-1.25,y+.075,.6625,.075,y+.1125,.7,54);
 }
 bench(-1.25,1.01,.0875,-.375,1.3625,.4625,56)[8]=.072;
 bench(-1.175,1.175,.4625,-.725,1.2875,.475,62);
 for(let j=0;j<6;j++)bench(-1.1625+j*.125,1.05,.4625,-1.1+j*.125,1.125,.5,54);
 bench(-1.1625,1.3625,.125,-1.1375,1.875,.15,29);
 for(const x of [.35,.8]){
  bench(x,1,.1375,x+.3125,1.25,.55,32)[8]=.045;
  bench(x+.0875,1.25,.275,x+.225,1.3,.325,29);
  bench(x,1.1125,.55,x+.3125,1.15,.575,54);
 }
 fit(bench,'furniture',0,3,'Workshop • band radio and mechanics chest');
 // Twin cold-white strips down the lanes. Clear the door hardware.
 for(const [i,x] of lanes.entries())for(const z of [2.7,7.375,11]){
  for(const k of hands){
   const a=at(x+k*(z<4?2.675:1.65),soffit,z);
   a(-.125,-.1125,-.925,.125,0,.925,54);
   for(const w of [-.0875,.025])a(w,-.15,-.875,w+.0625,-.1125,.875,50);
   fit(a,'fixture',1,i+(z>6.5?3:0),'Bay twin fluorescent');
  }
 }
}

// Two berths per welded bunk, with an end ladder, retainers, a rolled
// blanket at the foot and a reading light over each pillow.
function bunk({at,fit},z,i){
 const d=at(-6.1,upper,z);
 for(const x of [-1.0625,1.0125])for(const u of [-.5375,.4875]){
  d(x,0,u,x+.05,2.15,u+.05,11)[8]=.19;
  d(x-.0125,0,u-.0125,x+.0625,.0875,u+.0625,37);
 }
 for(const y of [.325,1.425]){
  d(-1.0625,y,-.5375,1.0625,y+.075,.5375,11)[8]=.079;
  d(-1.0125,y+.075,-.4875,1.0125,y+.225,.4875,39)[8]=.32;
  d(-.45,y+.225,-.4875,1.0125,y+.3,.4875,33)[8]=.075;
  d(-.525,y+.225,-.4875,-.425,y+.3125,.4875,39);
  d(-.925,y+.225,-.35,-.5625,y+.35,.35,39)[8]=.15;
  d(-.8875,y+.35,-.325,-.6,y+.3875,.325,39)[8]=.15;
  d(.575,y+.3,-.5,.975,y+.3875,.5,38)[8]=.19;
  for(const u of [.625,.85])d(u,y+.3875,-.5,u+.05,y+.4,.5,39);
  d(-1.0625,y+.6375,-.5125,-1.0125,y+.7,.5125,11);
  d(-1.0125,y+.625,-.225,-.9375,y+.725,.225,35);
  d(-1,y+.6,-.1875,-.9375,y+.625,.1875,18);
 }
 for(const u of [-.5125,.4625])d(-1.0125,2.05,u,1.0125,2.1125,u+.05,11);
 for(const u of [-.3125,.2625])d(1.0625,.075,u,1.125,2.05,u+.05,54);
 for(let j=0;j<7;j++)d(1.0625,.1625+j*.2875,-.2625,1.125,.2125+j*.2875,.2625,54);
 fit(d,'furniture',1,3,'Bunk '+i+' • twin berths and reading lamps');
}

function dormitory(h){
 const {at,fit}=h,d=at(0,upper);
 // The two openings line up with the galley aisle and the open end of
 // the bunks, so a crew member can move straight through to the lounge.
 function partition(w,l,r,label){
  for(const [a,b] of [[l,-.9375],[.9375,r]]){
   w(a,0,-.075,b,ceiling-upper,.075,49);
   w(a,0,-.1125,b,.175,.1125,40);
  }
  w(-.9375,2.5125,-.075,.9375,ceiling-upper,.075,49);
  for(const x of [-.9375,.8375])w(x,0,-.1125,x+.1,2.5125,.1125,40);
  w(-.8375,2.4125,-.1125,.8375,2.5125,.1125,40);
  fit(w,'wall',1,3,'Bunkroom partition and cased opening');
  w(-.75,2.6125,.075,.75,2.9875,.125,35);
  letters(w,label,0,2.7125,.125,.025,41,3,.0125);
  fit(w,'trim',1,3,label+' plaque');
 }
 partition(at(-2.75,upper,6.5),-4.575,1.175,'DAY ROOM');
 partition(at(-1.5,upper,11.5,1),-1.325,5,'BUNKS');
 for(let i=0;i<3;i++)bunk(h,7.55+i*2.0875,i+1);
 for(let i=0;i<6;i++){
  const l=at(-1.575,upper,7.2625+.55*i,3);
  l(-.2625,0,0,.2625,.1,.45,29)[8]=.053;
  l(-.2625,.1,0,.2625,2.075,.5,33)[8]=.02;
  l(-.2375,.1375,.5,.2375,2.05,.525,36)[8]=.07;
  for(let j=0;j<4;j++)l(-.15,1.6875+j*.075,.525,.15,1.7125+j*.075,.55,29);
  l(.125,.925,.525,.1875,1.075,.575,11);
  l(-.1,1.4375,.525,.1,1.55,.55,41);
  letters(l,String(i+1),0,1.45,.55,.0125,56,1,.0125);
  fit(l,'furniture',1,3,'Ventilated bunk locker '+(i+1));
 }
 const print=at(-4.525,upper,6.575);
 shoreStudy(print,-.675,1.275,1.35,.8875,1);
 fit(print,'trim',1,3,'Coastal lighthouse print');
}

function mess({at,fit}){
 const d=at();
 // First-due district board on the partition facing the mess. The red
 // pins trace a call from the station around the court to the island.
 const board=at(-1.425,upper,8.575,1);
 board(-1.275,.975,0,1.275,2.5375,.0625,40);
 board(-1.2125,1.0375,.0625,1.2125,2.475,.0875,51);
 board(-1.2125,2.1625,.0875,1.2125,2.475,.1,35);
 letters(board,'FIRST DUE',0,2.2375,.1,.025,41,2,.0125);
 board(-1.125,1.125,.0875,.4125,2.075,.1,57);
 board(-1.125,1.5625,.1,.025,1.6375,.1125,36);
 const plan=(x,z,y,X,Z,Y,m)=>board(x,y,z,X,Y,Z,m);
 cylinder(plan,.1125,.1,1.6,.175,.0125,36,12,.1);
 cylinder(plan,.1125,.1,1.6,.0875,.0125,58,8);
 for(const k of hands)for(let i=0;i<4;i++){
  const x=-1.0375+.2875*i,y=1.6+k*.2625;
  board(x,y-.0875,.1,x+.1625,y+.0875,.1125,i===0&&k<0?32:33);
  board(x+.05,Math.min(1.6,y),.1,x+.1,Math.max(1.6,y),.1125,36);
 }
 for(let i=0;i<6;i++)board(-.9875+.2*i,1.575,.1125,-.9375+.2*i,1.625,.15,32);
 for(const x of [.5125,.825])for(const y of [1.175,1.65]){
  board(x,y,.0875,x+.2625,y+.375,.1,57);
  for(let j=0;j<4;j++)board(x+.0375,y+.0625*j+.0625,.1,x+.2125,y+.0625*j+.075,.1125,46);
  board(x+.1125,y+.3,.1,x+.15,y+.3375,.1375,32);
 }
 fit(board,'trim',1,3,'First due • district map and pinned duty cards');
 // Supply a composing pen so the furniture is carried by this level.
 // Builder separates disconnected items before the first frame solve.
 kitchenSet(d,1.65,upper,12.825,2);
 fit(d,'furniture',1,4,'Mess • fridge, range, shaker cabinets, sink and stools');
 const notes=at(3.1875,upper+1.1125,12.125,2);
 fridgeNotes(notes,0,0,0);
 fit(notes,'trim',1,4,'Shift list and photo strip');
 const brewer=at(1.375,upper+.9125,12.5125,2);
 coffeeMaker(brewer,32);
 coffeeCup(brewer,.3375,0,0,34);
 fit(brewer,'furniture',1,4,'Night watch coffee');
 // A shared oak trestle table with room to circulate on both ends.
 const table=at(1.55,upper,8.075);
 for(const k of hands){
  const u=k*.9375;
  table(u-.1,0,-.45,u+.1,.075,.45,40);
  table(u-.0625,.075,-.2625,u+.0625,.75,.2625,8);
 }
 table(-1,.1875,-.0625,1,.275,.0625,40);
 table(-1.3375,.75,-.5125,1.3375,.8375,.5125,9);
 fruitBowl((x,y,z,X,Y,Z,m)=>table(x,y+.8375,z,X,Y+.8375,Z,m),34);
 for(const k of hands){
  coffeeCup(table,k*.85,.8375,k*.175,k<0?32:35);
  table(k*.525-.1625,.8375,-.1875,k*.525+.1625,.85,.1625,57);
  for(let i=0;i<4;i++)table(k*.525-.125,.85,i*.05-.1375,k*.525+.1,.8625,i*.05-.125,46);
 }
 fit(table,'furniture',1,4,'Mess table • coffee, fruit and duty lists');
 for(const x of [.575,1.55,2.525])for(const k of hands){
  const c=at(x,upper,8.075+k*.8,k<0?0:2);
  for(const u of [-.225,.175])for(const z of [-.225,.175])c(u,0,z,u+.05,z<0?.95:.45,z+.05,40);
  c(-.25,.425,-.2375,.25,.5,.2375,9);
  c(-.2,.7,-.225,.2,.9125,-.175,35);
  fit(c,'furniture',1,4,'Mess chair');
 }
}

function dayRoom({at,fit}){
 const d=at();
 livingRoomSet(d,-5.55,upper,6.3875,2);
 fit(d,'furniture',1,0,'Day room • TV, console, lamp, sectional and books');
 const wall=at(-5.55,upper,6.425,2);
 for(const k of hands)shoreStudy(wall,k*.8125-.5125,1.9125,1.025,.7125,k<0?0:2);
 fit(wall,'trim',1,0,'Station gallery • the Sound');
 // Six recessed pockets, a triangular break and a pair of cues.
 const t=at(.575,upper,2.25);
 for(const x of [-1.125,.95])for(const z of [-.525,.35]){
  t(x-.0375,0,z-.0375,x+.2125,.0875,z+.2125,55)[8]=.04;
  t(x,.0875,z,x+.175,.7,z+.175,40);
 }
 t(-1.325,.6,-.725,1.325,.8,.725,40);
 t(-1.25,.8,-.625,1.25,.8375,.625,60);
 for(const x of [-1.25,0,1.25])for(const z of [-.625,.625]){
  cylinder(t,x,.8,z,.0875,.0875,29,8);
  cylinder(t,x,.8875,z,.0875,.025,55,8,.0625);
 }
 for(const z of [-.75,.625])t(-1.375,.8,z,1.375,.925,z+.125,9);
 for(const x of [-1.375,1.25])t(x,.8,-.625,x+.125,.925,.625,9);
 for(const z of [-.625,.6])t(-1.25,.8,z,1.25,.8875,z+.025,35);
 for(let i=0;i<5;i++)for(let j=0;j<=i;j++){
  const x=.45+i*.0625,z=(j-i*.5)*.075;
  cylinder(t,x,.8375,z,.0375,.0625,[23,32,33,56,34][(i+j)%5],4);
 }
 cylinder(t,-.575,.8375,.1125,.0375,.0625,34,4);
 for(const z of [-.475,-.4]){
  t(-1.1,.8375,z,-.675,.875,z+.025,40);
  t(-.675,.8375,z,.6,.8625,z+.025,9);
 }
 fit(t,'furniture',1,1,'Recreation • six-pocket pool table and cues');
 for(const [x,z,bay] of [[.575,2.25,1],[1.55,8.075,4],[-4.3,3.5,0],[-4,9.725,3],[5.9125,10.95,5],[1.55,11.375,4]]){
  const a=at(x,ceiling,z),drop=bay===1||z===8.075?.825:.1875;
  for(const u of [-.45,.45])a(u-.025,-drop,-.025,u+.025,0,.025,55);
  a(-.7125,-drop-.075,-.1875,.7125,-drop,.1875,35);
  a(-.7625,-drop-.1375,-.225,.7625,-drop-.075,.225,55);
  a(-.7,-drop-.175,-.1625,.7,-drop-.1375,.1625,18);
  fit(a,'fixture',2,bay,'Warm opal pendant');
 }
}

// Hook & Ladder 4. Work in coach coordinates, +X towards the grille,
// +Z towards the passenger mirror, Y measured off the tyre contact.
const ladderTruck={paint:32,axles:[-3.6,-2.275,3.45],track:1.0625,r:.5125};
const flank=(d,k)=>(x,y,z,X,Y,Z,...args)=>d(x,y,k<0?-Z:z,X,Y,k<0?-z:Z,...args);
const face=(d,k)=>(x,y,z,X,Y,Z,...args)=>d(k>0?z:-Z,y,k>0?-X:x,k>0?Z:-z,Y,k>0?-x:X,...args);

// coachFit uses an exact stock match per pressing. The low five bits
// retain the engine's finish conventions, bundles distinguish the six
// wheels. A hole in one fender leaves even its own wheel fitted.
function truckGroup(a,c){
 const tag=a[10]&31;
 if(tag===4)return 1;
 if(tag===5)return 2;
 if(tag===6)return 3;
 if(tag===12||tag===28)return 3+a[9];
 const x=c.z-(a[2]+a[5])/160,right=(a[0]+a[3])/160>c.x;
 if(tag===21)return 10+2*(x< -2.9375?0:x<0?1:2)+right;
 if(tag===19)return 16+right;
 if(tag===22)return 18+right;
 if(tag===23||tag===24)return 20+2*(tag-23)+right;
 if(tag===25)return 24+right;
 return 0;
}
const warp=v=>1-.055*v**8;
const brow=(x,z)=>2.925-.0625*x**6-.0875*z**8;
const nose=z=>5.025-.175*z**8;
const bumper=z=>5.3125-.1875*z**8;
const rake=t=>4.975-.175*t-.05*t*t;
// Inside and outside stations on the glass, blade height and stand-off.
const wipers=[[.125,.9625,1.8875,2.0625,.0375,.05,37],[.5375,.8625,1.9875,1.7875,.0375,.075,56]];
const screenX=y=>rake((y-1.8)/.9375);
function truckShapes(c){
 const forms=[];
 const put=(i,q)=>{forms[i-1]=compact(q);};
 const across=[-1,-.975,-.925,-.85,-.75,-.5,0,.5,.75,.85,.925,.975,1];
 const crown=across.map(u=>across.map(v=>[3.2375+1.6125*u*warp(v),brow(u,v),1.25*v]));
 put(1,sheet(crown,[0,-.125,0],4));
 // A return below the rubbing strip, a shallow crown and a rolled
 // upper edge. Normals follow the whole sweep around both corners.
 const bars=[[.3625,-.075],[.375,-.025],[.4,-.0125],[.425,-.0125],[.45,0],
  [.625,0],[.675,-.00625],[.7,-.01875],[.71875,-.04375],[.725,-.0875]];
 put(2,sheet(across.map(v=>bars.map(([y,a])=>[bumper(v)+a,y,1.3*v])),
  [-.225,0,0],5,(i,j)=>j===2?29:54,null,{rolled:true}));
 const lip=[[.675,-.0375],[.75,0],[1.5,0],[1.725,-.0125],[1.8,-.05]];
 put(3,sheet(across.map(v=>lip.map(([y,a])=>[nose(v)+a,y,1.2375*v])),[-.1125,0,0],6));
 for(const [j,x] of c.axles.entries())for(const [i,k] of hands.entries()){
  const q=wheel({W:c.track+.113},x,k,false,10),scale=c.r/.327;
  for(const p of q.points){
   p[0]=x+scale*(p[0]-x);p[1]*=scale;
   p[2]=k*c.track+(p[2]-k*c.track)*1.325;
  }
  put(4+j*2+i,q);
  const rows=[];
  for(let v=0;v<=24;v++){
   const angle=v*Math.PI/24,a=Math.cos(angle),b=Math.sin(angle);
   const edge=(r,z)=>[x-r*a,c.r+r*b,k*z];
   rows.push([edge(.575,1.225),edge(.582,1.275),edge(.618,1.2875),edge(.6375,1.25),
    [x-.6375*a,1.1875,k*1.2375],[x-.6375*a,1.25,k*1.2375]]);
  }
  put(10+2*j+i,sheet(rows,[0,0,-k*.1],21,(a,b)=>b<3?54:32));
 }
 for(const [i,k] of hands.entries()){
  const rows=[0,.25,.5,.75,.95,1].map(t=>[[-.1,1.2],[-.0625,1.2375],[.0125,1.2125],[.0375,1.1375],[.0375,1.0875]]
   .map(([u,w])=>[rake(t)+u,1.8+.9375*t,k*(w-.0375*t)]));
  put(16+i,sheet(rows,[-.045,0,-.05*k],19));
  const web={points:[],quads:[]};
  for(let j=0;j<16;j++){
   const a=-4.425+j*.5;
   const rows=[0,1].map(t=>[0,.0875].map(w=>
    [a+(.5*8/9)*t+w,3.125+.525*(j%2?1-t:t),k*.5875]));
   const brace=sheet(rows,[0,0,-k*.05],10,()=>54),start=web.points.length;
   web.points.push(...brace.points);
   for(const [a,b,c,d,m,t] of brace.quads)web.quads.push([a+start,b+start,c+start,d+start,m,t]);
  }
  put(18+i,web);
  for(const [j,[z,Z,y,Y,h,a,m]] of wipers.entries()){
   const blade=[0,.5,1].map(t=>[0,h].map(v=>{
    const b=y+(Y-y)*t+v;
    return [screenX(b)+a,b,k*(z+(Z-z)*t)];
   }));
   put(20+2*j+i,sheet(blade,[-.025,0,0],10,()=>m));
  }
  const rail=[-4.45,3.55].map(x=>[[3.65,.5625],[3.6625,.5875],[3.6875,.6],
   [3.7125,.6],[3.73125,.5875],[3.7375,.5625]].map(([y,z])=>[x,y,k*z]));
  put(24+i,sheet(rail,[0,0,-k*.05],10,()=>54,null,{rolled:true}));
 }
 return forms;
}

function runningGear(d,c){
 // Deep boxed ladder frame, crossmembers, spring packs and a cast
 // power unit. The diesel tank is actual reactive fuel stock.
 for(const k of hands){
  const p=flank(d,k);
  p(-5,.4625,.4125,5,.8,.5875,11,428);
  p(-5,.8,.3875,5,.875,.6125,11,116);
 }
 for(const x of [-4.925,-2.95,-1.25,.3,1.7,3.5,4.825])d(x-.0625,.525,-.4125,x+.0625,.8,.4125,11,132);
 const motor=d(2.65,.85,-.45,4.1,1.4875,.45,29);
 d.weigh([motor],1380);
 for(let i=0;i<5;i++)d(2.75+i*.25,1.4875,-.35,2.8375+i*.25,1.5625,.35,36,93);
 d(-1.15,.4375,-.4,-.15,.8125,.4,17,320);
 let n=0;
 for(const x of c.axles){
  d(x-.1125,.4,-.7875,x+.1125,.625,.7875,29,387);
  for(const k of hands){
   const p=flank(d,k),z=c.track*k;
   // The same lathe stations as the fitted fleet wheel, scaled about
   // its spindle. Keep the spindle itself in raw cast-iron stock.
   const disc=(a,b,l,A,B,L,m)=>d(x+(a-x)*1.15,b*1.15,z+(l-z)*1.15,
    x+(A-x)*1.15,B*1.15,z+(L-z)*1.15,m,0,m===29?0:m===37?12:28);
   disc.bundle=d.bundle;disc.weigh=d.weigh;
   discWheel(disc,x,z,n++);
   p(x-.55,.625,.5875,x+.55,.7125,.7375,11,119);
   p(x-.6375,.5125,.875,x+.6375,1.2125,.9,37,13);
   // The moulding returns over the tyre with a genuine air gap.
   for(let j=0;j<12;j++){
    const h=j*.05,H=h+.05,span=Math.sqrt(Math.max(0,.575**2-(h+.025)**2));
    const lip=Math.sqrt(.6375**2-(h+.025)**2);
    for(const a of hands){
     const u=x+span*a,v=x+.6375*a,w=x+lip*a;
     p(Math.min(u,v),.5125+h,1.1375,Math.max(u,v),.5125+H,1.2375,32,21,21);
     p(Math.min(w,u),.5125+h,1.2375,Math.max(w,u),.5125+H,1.275,54,10,21);
    }
   }
   p(x-.6375,1.1125,1.1375,x+.6375,1.25,1.2375,32,21,21);
   p(x-.1375,1.1125,1.2375,x+.1375,1.15,1.275,54,10,21);
   p(x-.6625,.225,.85,x-.625,.6,1.2125,37);
  }
 }
}

function engineCab(d){
 const front=face(d,1);
 // Rolled chrome bumper and wrap-around enamel fascia. Preserve the
 // sweep in the collision packet too, including the outer corners.
 for(let j=-24;j<24;j++){
  const v=(j+.5)/24,a=nose(v),b=bumper(v);
  d(a-.1125,.675,j*1.2375/24,a,1.8,(j+1)*1.2375/24,32,31,6);
  const z=j*1.3/24,Z=(j+1)*1.3/24;
  d(b-.275,.3625,z,b-.0125,.4,Z,54,14,5);
  d(b-.275,.4,z,b-.0125,.425,Z,29,12,5);
  d(b-.275,.425,z,b,.725,Z,54,61,5);
 }
 d(4.7,.4625,-1.075,5.175,.6625,1.075,11,120);
 d(1.6375,.8375,-.8875,4.925,1.0625,.8875,11,66);
 d(1.65,1.0625,-1.2375,1.7625,2.8,1.2375,32,20);
 for(let j=-10;j<10;j++){
  const v=(j+.5)/10;
  d(3.2375-1.6125*warp(v),brow(.75,v)-.125,j*.125,3.2375+1.6125*warp(v),brow(.75,v),(j+1)*.125,32,25,4);
 }
 // The seals, two raked windscreens and fixed quarter-lights are
 // distinct from both door skins. Glass always stays in the pane pass.
 for(let j=0;j<15;j++){
  const t=(j+.5)/15,u=rake(t),y=1.8+j*.0625;
  for(const k of hands){
   const p=flank(d,k);
   p(u-.0375,y,.0375,u+.0125,y+.0625,1.1125-.0375*t,47,13,17);
   p(u-.15,y,1.0625-.0375*t,u+.025,y+.0625,1.2375-.0375*t,32,23,19);
   p(3.3,y,1.15-.0375*t,u-.1,y+.0625,1.2-.0375*t,47,12,18);
  }
  d(u-.05,y,-.0375,u+.025,y+.0625,.0375,37);
 }
 d(4.1375,1.0625,-1.1,4.925,1.8125,1.1,56,31);
 d(4.05,1.6875,-1.125,4.9125,1.7875,1.125,37);
 d(2.125,1.0625,-1.125,2.6125,1.25,1.125,11,43);
 for(const k of hands){
  const p=flank(d,k);
  // The wiper arms stand proud of the rubber blades. Keep the
  // windshields separate so a lost arm never restores broken glass.
  for(const [j,[z,Z,y,Y,h,a,m]] of wipers.entries())for(let i=0;i<12;i++){
   const t=(i+.5)/12,b=y+(Y-y)*t,x=screenX(b+h*.5)+a;
   p(x-.025,b,z+(Z-z)*i/12,x,b+h,z+(Z-z)*(i+1)/12,m,8,23+j);
  }
  p(4.9625,1.7625,.8125,5.0625,1.8375,.9,29);
  p(5.0625,1.7875,.8375,5.075,1.8125,.875,54);
  // Front and rear doors, step wells, chrome belt and gold pinlines.
  for(const [a,A] of [[1.65,2.8125],[4.0875,4.825]]){
   p(a,.5125,1.125,A,1.25,1.2375,32,29);
   for(const y of [.425,.7625]){
    p(a,y,.5875,A,y+.0875,1.3,54,34);
    p(a,y+.0875,1.2375,A,y+.1125,1.3,37);
   }
  }
  p(1.65,1.25,1.1125,4.85,1.8,1.2375,32,24);
  p(1.65,1.75,1.2375,4.85,1.8,1.2625,54);
  for(const [y,m,h] of [[1.3375,23,.025],[1.4,34,.1],[1.5375,23,.025]])
   p(1.65,y,1.2375,4.85,y+h,1.25,m);
  for(const x of [1.7625,3.125]){
   p(x,1.8,1.1125,x+.175,2.8,1.225,32,20);
   p(x+.025,1.575,1.2375,x+.225,1.6625,1.275,56);
   p(x+.05,1.6,1.275,x+.2,1.6375,1.3,54);
   p(x,1.25,1.25,x+.025,1.75,1.2625,29);
  }
  p(1.9375,1.8,1.15,3.125,2.7375,1.2,47,12,18);
  p(1.7625,2.7375,1.0625,4.75,2.8125,1.2125,32,22);
  p(2.0875,.85,1.2375,2.1125,1.3125,1.3,54);
  const crest=(x,z,y,X,Z,Y,m)=>p(x,y,z,X,Y,Z,m);
  cylinder(crest,2.4625,1.2375,1.1,.2,.025,55,12);
  cylinder(crest,2.4625,1.2625,1.1,.1625,.0125,26,12);
  letters((x,y,z,X,Y,Z,m)=>p(2.4625+(k<0?-X:x),y,z,2.4625+(k<0?-x:X),Y,Z,m),
   '4',0,1.0125,1.275,.025,41,1,.0125);
  p(4.625,1.775,1.2,4.6875,2.475,1.2875,54);
  for(const y of [1.9,2.4])p(4.6125,y,1.2625,4.6875,y+.05,1.55,54);
  p(4.55,1.8125,1.4375,4.675,2.525,1.6375,56);
  p(4.525,1.85,1.45,4.55,2.4875,1.625,54);
  // Cabin behind the glass, four seats, equipment backs and grab rails.
  for(const a of [2,3.3875]){
   p(a,1.0625,.425,a+.4,1.3375,1,11,26);
   p(a,1.3375,.4,a+.5,1.4625,1.025,46);
   p(a,1.4625,.4,a+.1375,2.1375,1.025,37);
   p(a+.0125,2.1375,.5,a+.1625,2.325,.925,46);
  }
  // Chrome headlamp surrounds, amber indicators and paired sealed beams.
  p(4.95,.8375,.675,5.05,1.4,1.1375,54,14);
  for(const b of [.8875,1.1]){
   p(5.05,b,.7125,5.075,b+.175,1.1,56);
   p(5.075,b+.025,.7375,5.1,b+.15,1.075,b>1?52:50);
  }
  p(5.05,1.3,.7125,5.0875,1.375,1.1,31);
  // Rubber overriders in polished shoes, and two open recovery eyes
  // bolted through the channel on either side of the number plate.
  p(5.2375,.3875,.825,5.35,.675,1.075,54,17);
  p(5.35,.4125,.85,5.3875,.65,1.05,37,16);
  for(const y of [.45,.5875])p(5.3875,y,.925,5.4,y+.025,.975,54);
  p(5.3,.425,.4875,5.35,.6375,.725,29,14);
  for(let i=0;i<4;i++)p(5.35,.45+.05*i,.5,5.3625,.475+.05*i,.7125,54);
  const horn=(z,x,y,Z,X,Y,m)=>p(x,y,z,X,Y,Z,m);
  p(5.3,.575,.325,5.3875,.65,.425,29);
  cylinder(horn,.375,5.35,.5125,.0875,.0625,32,12,.05);
  p(5.3875,.5875,.35,5.425,.625,.4,54);
  // Twin air horns mounted beside the ladder cradle. The lip is open
  // and the dark throat stays behind the rolled rim when seen head on.
  p(3.425,2.85,.8375,3.5375,3.025,.9625,54);
  for(const [x,X,r,m] of [[3.3,3.5375,.0875,54],[3.5375,4.125,.05,54],
   [4.125,4.2125,.075,54],[4.2125,4.2625,.1125,54],[4.2625,4.2875,.1,56]])
   cylinder(horn,.9,x,3.075,r,X-x,m,8);
  cylinder(horn,.9,4.2625,3.075,.125,.05,54,10,.1);
 }
 // Split chromed grille, raised script, centre medallion and plate.
 front(-.6375,.7375,5.025,.6375,1.4,5.0875,54,24);
 front(-.575,.8,5.0875,.575,1.35,5.1125,56);
 for(let i=-10;i<=10;i++)front(i*.05-.0125,.8,5.1125,i*.05+.0125,1.35,5.15,54);
 for(const y of [.925,1.15])front(-.575,y,5.15,.575,y+.025,5.1625,54);
 front(-.15,.9375,5.1625,.15,1.25,5.1875,32);
 letters(front,'4',0,1.0125,5.1875,.025,34,1,.0125);
 letters(front,'HOLLOW',0,1.475,5.025,.025,23,2,.025);
 front(-.275,.4125,5.3125,.275,.625,5.35,56);
 letters(front,'HL 4',0,.4625,5.35,.0125,22,2,.0125);
 // Steering wheel and column, right behind the driver's windshield.
 d(3.975,1.675,-.75,4.2,1.75,-.675,11);
 cylinder((z,x,y,Z,X,Y,m)=>d(x,y,z,X,Y,Z,m),-.7125,3.925,1.725,.225,.0625,37,12,.175);
 d(3.925,1.7,-.925,3.9875,1.75,-.5,37);
 // Red/clear lightbar on a cast base. Side strobes flank the ladder.
 d(4.425,2.8625,-1.1125,4.7,2.9875,1.1125,54);
 for(let j=-5;j<=5;j++){
  const u=j*.2;
  d(4.4375,2.9875,u-.1,4.6875,3.1375,u+.1,Math.abs(j)===2?50:j===0?54:32);
  if(j&&Math.abs(j)!==2)d(4.6875,3.0125,u-.075,4.7125,3.1125,u+.075,52);
 }
 d(4.425,3.1375,-1.1125,4.7,3.1625,1.1125,54);
 for(const z of [-1,-.225,0,.225,1]){
  d(4.625,2.775,z-.075,4.825,2.85,z+.075,54);
  d(4.825,2.7875,z-.05,4.85,2.8375,z+.05,31);
 }
}

function pumpBody(d){
 // Water tank between the chassis rails. Cross-lays sit on the tank
 // behind the crew cab and the aerial's slewing ring bears on its deck.
 const tank=d(-4.75,.875,-.825,1.6,1.95,.825,36);
 d.weigh([tank],3250);
 d(-5,.8,-1.1125,1.65,.875,1.1125,11,87);
 d(-5.025,1.95,-1.2375,1.6125,2.05,1.2375,54,36);
 for(const k of hands){
  const p=flank(d,k);
  for(const [a,b] of [[-5,-4.2375],[-1.6375,1.6125]]){
   p(a,.5125,.825,b,1.25,1.2375,32,75);
   p(a,.4125,.7625,b,.5125,1.3125,54,37);
  }
  p(-5,1.25,.825,1.6125,1.95,1.2375,32,46);
  for(const [a,b] of [[-4.9,-4.3],[-4.175,-3.0625],[-2.95,-1.7375],[-1.5625,-.6125]]){
   const y=a< -4.2||a> -1.6?.65:1.3125;
   p(a,y,1.2375,b,1.85,1.25,29);
   p(a+.025,y+.025,1.25,b-.025,1.825,1.275,54);
   for(let h=y+.125;h<1.825;h+=.1125)p(a+.025,h,1.275,b-.025,h+.025,1.2875,36);
   const x=(a+b)/2;
   p(x-.125,y+.05,1.275,x+.125,y+.125,1.3125,56);
   p(x-.075,y+.0625,1.3125,x+.075,y+.1125,1.325,54);
  }
  p(-5,1.8625,1.2375,1.6125,1.9375,1.2625,23);
  p(-4.9,2.05,.9375,-1.6125,2.4,1.1,32,22);
  p(-4.9,2.1,1.1,-1.6125,2.1375,1.1125,23);
  const sign=k===1?d:(a,b,c,A,B,C,m)=>d(-A,b,-C,-a,B,-c,m);
  letters(sign,'LADDER 4',-3.25*k,2.175,1.1,.025,41,2,.0125);
  // Retaining clips, ash shaft and the forged hook of a pike pole.
  for(const a of [-4.5,-2.125])p(a,2,1.075,a+.0625,2.1,1.2,29);
  p(-4.75,2.05,1.1375,-1.95,2.1125,1.1875,9);
  p(-2.0125,2.05,1.125,-1.6375,2.1125,1.2,11);
  p(-1.7375,2.1125,1.125,-1.6875,2.2625,1.2,11);
  p(-1.875,2.2125,1.125,-1.7375,2.2625,1.2,11);
  p(-1.9125,2.1625,1.125,-1.8625,2.2625,1.2,11);
  // Pump operator's panel. A bank of gauges above four valves and
  // two large bronze-capped connections, with individual fitted collars.
  p(-.475,.575,1.2375,1.5,1.8,1.2625,11);
  p(-.4125,.6375,1.2625,1.4375,1.7375,1.2875,36);
  const drum=(x,y,z,r,w,m,n=8,hole=0)=>cylinder((a,b,c,A,B,C,M)=>p(a,c,b,A,C,B,M),x,z,y,r,w,m,n,hole);
  for(let j=0;j<4;j++){
   const x=-.1375+j*.425;
   drum(x,1.5125,1.2875,.1375,.05,29);
   drum(x,1.5125,1.3375,.1,.0125,34);
   p(x-.0125,1.475,1.35,x+.0125,1.5875,1.3625,56);
   p(x-.075,1.1625,1.2875,x+.075,1.2375,1.3625,55);
   p(x-.1125,1.175,1.3625,x+.1125,1.225,1.4125,[32,31,35,33][j]);
  }
  for(const x of [.0625,.925]){
   drum(x,.875,1.2875,.175,.075,29);
   drum(x,.875,1.3625,.1375,.1125,55);
   drum(x,.875,1.475,.1,.025,56);
   p(x-.1375,.825,1.5,x+.1375,.9375,1.525,55);
  }
  // Two hose reels, open outside flange, wound canvas visible behind
  // the spokes. The supply line descends to its holstered brass nozzle.
  const x=.4375,y=2.525;
  for(const u of [x-.3625,x+.2875])p(u,2.05,.7375,u+.075,2.5625,1.0875,11,27);
  drum(x,y,.65,.45,.05,54,16);
  for(let j=0;j<6;j++)drum(x,y,.7+j*.075,.3875,.075,j%2?38:32,14);
  drum(x,y,1.15,.45,.05,54,18,.4);
  drum(x,y,1.15,.125,.1,55,10);
  p(x-.4375,y-.025,1.15,x+.4375,y+.025,1.2,54);
  p(x-.025,y-.4375,1.15,x+.025,y+.4375,1.2,54);
  p(.7125,2.275,.975,1.25,2.3625,1.0625,38);
  p(1.2375,2.2375,.9375,1.5125,2.4,1.1,55,34);
  p(1.275,2.05,.9875,1.375,2.2375,1.05,11);
  // Hydraulic stabilisers are stowed inside the tread width.
  for(const a of [-4.8125,-1.2875]){
   p(a-.1125,.25,.6125,a+.1125,.5875,.8375,54,78);
   p(a-.225,.1875,.5125,a+.225,.25,.925,29,89);
  }
 }
 const rear=face(d,-1);
 rear(-1.225,.5875,4.975,1.225,2.05,5.0875,32,53);
 rear(-1.3,.3875,5,1.3,.5875,5.325,54,82);
 // Swept retroreflective chevrons on the hose-bed tailboard.
 for(let i=0;i<26;i++){
  const x=i*.0375;
  for(let j=0;j<4;j++){
   const y=.65+j*.35+.4*x;
   if(y<1.9625)for(const k of hands){
    const u=k<0?-x-.0375:x;
    rear(u,y,5.0875,u+.0375,Math.min(1.9625,y+.15),5.1125,23);
   }
  }
 }
 for(const k of hands){
  const x=k*1.1;
  rear(x-.1,.75,5.0875,x+.1,1.925,5.15,29);
  for(let i=0;i<4;i++)rear(x-.075,.8+i*.275,5.15,x+.075,1+i*.275,5.1875,[52,31,34,52][i]);
  for(const z of [.6375,.975])rear(k*z-.025,1.05,5.1125,k*z+.025,2.5125,5.175,54);
  for(const y of [1.1,1.45,1.8,2.15,2.4625])rear(x*.73-.175,y,5.1125,x*.73+.175,y+.05,5.175,54);
 }
}

function aerial(d){
 // Turntable, pivot pins, hydraulic lift and the forward travel saddle.
 cylinder(d,-3.325,2.05,0,.8875,.125,29,18);
 cylinder(d,-3.325,2.175,0,.775,.1875,32,16);
 cylinder(d,-3.325,2.3625,0,.8125,.1125,54,16);
 for(const k of hands){
  const p=flank(d,k);
  p(-3.9,2.475,.375,-2.85,2.8875,.6125,32,65);
  p(-3.7125,2.8875,.375,-3.0625,3.15,.6125,32,65);
  cylinder((x,z,y,X,Z,Y,m)=>p(x,y,z,X,Y,Z,m),-3.325,.6125,2.8875,.1875,.125,54,12);
  p(-2.85,2.65,.375,-.95,2.875,.5875,11,85);
  p(-.95,2.6875,.4,.0875,2.8375,.5625,54,53);
  p(-.2,2.05,.3125,.025,3.0625,.525,32,42);
  p(3.425,2.8875,.4125,3.5875,3.075,.6125,29,43);
 }
 // A full-length box truss and two narrower, nested fly sections.
 // The rungs, cross braces and daylight between them are cuttable.
 for(let j=0;j<3;j++){
  const a=-4.45+j*.375,b=3.55+j*.4,w=.6-.1*j,y=3.025+j*.1125;
  for(const k of hands){
   const p=flank(d,k);
   p(a,y,w-.075,b,y+.1,w,j?54:36,34);
   p(a,y+.1,w-.075,a+.0875,3.7,w,54,22);
   p(b-.0875,y+.1,w-.075,b,3.7,w,54,22);
  }
  for(let i=0;i<=26;i++){
   const x=a+.1+(b-a-.25)*i/26;
   d(x,y+.025,.075-w,x+.05,y+.075,w-.075,54,14);
  }
 }
 for(const k of hands){
  const p=flank(d,k);
  p(-4.45,3.65,.525,3.55,3.7375,.6,54,31,25);
  p(-4.075,3.6,.425,3.95,3.6625,.5,54,26);
  p(-3.7,3.6375,.325,4.35,3.7,.4,54,26);
  for(let j=0;j<16;j++)for(let i=0;i<9;i++){
   const x=-4.425+j*.5+.5*i/9,y=3.125+.525*(j%2?8-i:i)/9;
   p(x,y,.5375,x+.0875,y+.525/9,.5875,54,15,22);
  }
  // Extension cable on the exposed side of the truss. Its two runs
  // follow the tangents of the four sheaves, clear of the rungs.
  const roller=(x,z,y,X,Z,Y,m)=>p(x,y,z,X,Y,Z,m);
  for(const a of [-3.6375,-.9,1.85,3.4]){
   const x=a+.05;
   p(a,3.0125,.3,a+.1125,3.3875,.625,32,28);
   cylinder(roller,x,.625,3.2375,.1125,.05,29,8);
   cylinder(roller,x,.675,3.2375,.0875,.025,54,8);
   p(x-.0375,3.2,.7,x+.0375,3.275,.725,55);
   p(a,3.0125,.625,a+.1125,3.0875,.65,23);
  }
  for(const y of [3.1,3.35])p(-3.5875,y,.6375,3.45,y+.025,.6625,29);
  // Red shoes on the sliding fly and recessed sealed-beam work lights.
  p(4.2125,3.2875,.4,4.35,3.7125,.45,32,19);
  p(4.2625,3.35,.2375,4.3625,3.5375,.45,29,18);
  p(4.3625,3.3625,.25,4.3875,3.525,.4375,54);
  p(4.3875,3.3875,.275,4.4125,3.5,.4125,50);
  for(const a of [3.6125,3.725,3.8375])p(a,3.6,.5,a+.05,3.6625,.5125,23);
 }
 d(-4.45,3.65,-.525,-4.3625,3.7375,.525,54,28);
 d(4.2625,3.6375,-.325,4.35,3.7,.325,54,28);
 // Monitor on the fly tip with a hollow, forward-facing nozzle.
 d(4.125,3.35,-.1125,4.3375,3.6375,.1125,32);
 const pipe=(z,x,y,Z,X,Y,m)=>d(x,y,z,X,Y,Z,m);
 cylinder(pipe,0,4.2125,3.4875,.125,.3,32,10);
 cylinder(pipe,0,4.425,3.4875,.15,.05,54,12,.125);
 cylinder(pipe,0,4.5125,3.4875,.09375,.2,55,10,.05);
 cylinder(pipe,0,4.6125,3.4875,.1125,.0375,55,10,.09375);
 cylinder(pipe,0,4.7125,3.4875,.125,.0625,29,10,.075);
}

function hookAndLadder({s,f}){
 const x=f.x+lanes[0],z=f.z+front+5.5625;
 const table=s.finishes??=[],slot=table.length/16;
 const form=slot<32?2048+32*slot:0;
 if(form){
  table.push(x,z,0,-1,1.2375,5.025,-5.0875,ground+2.925,3.45,-3.6,4.75,1.65,ground+1.8,ground+2.7375,1.65,4.975);
  const specs=s.coachSpecs??=new Float32Array(32*4);
  specs.set([ground,ladderTruck.r,.325,.5125],slot*4);
 }
 const draw=works(x,ground,z,1),pieces=[];
 function d(a,b,c,A,B,C,m,kg,key){
  const row=draw(a,b,c,A,B,C,m,kg);
  if(!row)return;
  if(form&&key)row[10]=form+key;
  pieces.push(row);
  return row;
 }
 d.pt=draw.pt;d.bundle=draw.bundle;d.weigh=draw.weigh;
 runningGear(d,ladderTruck);engineCab(d);pumpBody(d);aerial(d);
 d.take=()=>{
  // Establish ownership in drawing order, then coalesce to a fixed
  // point so a remote cut cannot change an intact pressing's packet.
  let runs=stock(pieces),n;
  do{n=runs.length;runs=merge(runs);}while(n>runs.length);
  return runs;
 };
 const engine=register(s,d,1,'Sweet Hollow Hook & Ladder 4 • aerial fire truck',true);
 if(form)engine.coach={model:ladderTruck,make:truckShapes,group:truckGroup};
}

export function firehouse(s,ox=-54,oz=24){
 const h=site(s,ox,oz);
 structure(h);apron(h);bayFront(h);entrance(h);walls(h);
 belfry(h);roofPlant(h);circulation(h);apparatus(h);
 dormitory(h);mess(h);dayRoom(h);hookAndLadder(h);
 return h.f;
}
