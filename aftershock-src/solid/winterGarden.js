import {sign,hang} from './signFittings.js';
import {mountVault} from './glasshouse.js';
import {pen,cylinder,gauges,stock,bench} from './kit.js';
import {tree} from './arbor.js';
import {sine,cosine} from './scalar.js';
import {mountDial,mountTitle} from './clockwork.js';
import {courtPieces} from './armillary.js';
import {slateProfile} from './slate.js';
import {S} from './runs.js';

function fitted(s,d,kind,f,seat,bay,tag=''){
 return s.add(kind,stock(gauges(d.take(),kind)),f,seat,{bay,tag});
}
function shell(s,name,x,z){
 const f=s.frame(name);
 f.x=x;f.z=z;f.fitted=true;return f;
}
// The inner three principal bows carry a second rolled chord. Keep
// the web plates on the near face. They lap both ribs without cutting
// the glass, and the hangers seat the tension rod clear of the trees.
function bowstring(d,rise,bay){
 const lower=u=>5.55+4.9*Math.sqrt(Math.max(0,1-u*u/72.25));
 const iron=(x,y,z,X,Y,Z,m=29,g=.13)=>{d(x,y,z,X,Y,Z,m)[8]=g;};
 for(const side of [-1,1])for(const u of [1.375,4.375,7.375]){
  const h=Math.min(rise(u)+.09,rise(u+.125)+.115),q=side*u;
  iron(q-.025,h-.075,.15,q+.025,h,bay===3?4.35:4.2875);
 }
 if(bay===3)return;
 // The bottom chord has a 100 mm web on the same quarter-metre
 // stations as the original arch. Keep each cut independently usable.
 for(let i=-34;i<34;i++){
  const a=i*.25,b=a+.25,l=lower(a),h=lower(b);
  iron(a,Math.max(5.55,Math.min(l,h)-.0625),4.35,b,Math.max(l,h)+.0625,4.45,35,.084);
 }
 for(const side of [-1,1]){
  const span=(l,b,k,r,t,f,m,g)=>side>0?iron(l,b,k,r,t,f,m,g):iron(-r,b,k,-l,t,f,m,g);
  span(8.175,5.475,4.3,8.7,5.55,4.5);
  span(8.3125,5.3625,4.275,8.5375,5.475,4.475,55,.15);
  for(const u of [1.375,2.875,4.375,5.875,7.375]){
   const a=lower(u),b=rise(u),drop=u===2.875||u===5.875,w=drop||u===7.375?.0875:.0625;
   span(u-w,a-.0875,4.2875,u+w,b+.09,4.35);
   for(const h of [a,b-.1125])span(u-.0375,h-.0375,4.25,u+.0375,h+.0375,4.2875,55,.56);
   if(drop){
    span(u-.025,8.1,4.3,u+.025,a-.0875,4.3375,11,.65);
    span(u-.0875,8,4.275,u+.0875,8.1,4.35,55,.21);
   }
  }
  // Removable threaded sleeve and shoulders on the tie.
  span(.2125,7.95,4.3,3.95,8,4.35,11,.76);
  span(3.95,7.9125,4.2625,4.3125,8.0375,4.35,29,.2);
  span(4.3125,7.95,4.3,7.2875,8,4.35,11,.76);
  for(const u of [3.975,4.2375])span(u,7.925,4.2375,u+.05,8.025,4.2625,55,.35);
 }
 // A forged fork under the crown and the centre shackle at the tie.
 iron(-.1875,10.325,4.2875,.1875,11.2625,4.35);
 iron(-.0375,8.1375,4.2875,.0375,10.325,4.35,11,.45);
 iron(-.2125,7.825,4.25,.2125,8.1375,4.35);
 iron(-.0875,7.8875,4.2,.0875,8.0625,4.25,55,.25);
 for(const y of [10.45,11.15])iron(-.0875,y-.05,4.2375,.0875,y+.05,4.2875,55,.23);
}
// Folded copper birds under the two middle ties. Each pin meets its
// tie and each wing has its own thin, cuttable sheet of stock. The
// flight lines cross at different heights to read from both entrances.
function swifts(d,bay){
 if(bay!==1&&bay!==2)return;
 const line=bay===1?
  [[-3.9,6.53,.425,.31,62],[-2.71,6.02,.575,.21,31],[-1.64,5.61,.375,-.16,34],
   [-.625,5.50,.45,.13,33],[.44,5.79,.525,.37,32],[1.51,6.29,.35,-.17,31],[2.39,6.86,.45,.27,62]]:
  [[-2.33,7.06,.4,-.11,31],[-1.53,6.49,.325,.25,34],[-.62,6.16,.475,.43,62],
   [.78,5.61,.425,.16,34],[1.89,5.72,.55,-.22,32],[3.09,5.94,.45,.18,31],[4.54,6.53,.51,.39,33]];
 const sheets=[];
 for(const [i,[x,h,span,lift,m]] of line.entries()){
  // The suspension runs on the underside of the horizontal tie.
  const z=4.325;
  d(x-.0125,h-.075,z-.0125,x+.0125,7.95,z+.0125,55)[8]=.26;
  for(const side of [-1,1]){
   const half=span*(1.+side*(i%3-1)*.14);
   const tip=h+lift+(i%2?.081:-.083)*side;
   const x0=x+side*.0125,x1=x+side*half;
   const row=d(Math.min(x0,x1),Math.min(h-.0625,tip-.025),z-.144,Math.max(x0,x1),
    Math.max(h+.075,tip+.05),z+.15,m);
   row[8]=.0075;
   sheets.push({row,side,h:h+.15,tip:tip+.15,sweep:(i%3-1)*.09});
  }
 }
 return sheets;
}
// Individual iron bows, connecting purlins and clear glass. Each
// change in pitch has a vertical return, including at the ridge.
// Each roof section bears on the two matching pairs of columns.
function vault(s,f,x,z){
 const rise=u=>5.55+5.65*Math.sqrt(Math.max(0,1-u*u/81));
 for(let bay=0;bay<4;bay++){
  const d=pen(x,.15,z-9+bay*4.5);
  for(let i=0;i<72;i++){
   const a=i*.25-9,b=a+.25,y=rise(a+.125);
   const lo=Math.min(y,rise(a)),hi=Math.max(y,rise(b));
   const l=Math.min(lo,rise(b)),h=Math.max(hi,rise(a));
   for(const v of [0,4.35])d(a,l,v,b,h+.21,v+.15,35);
   d(a,y+.09,.15,b,y+.115,4.35,i%12===0||i===71?35:10);
   if(i<71){
    const next=rise(b+.125);
    d(b-.025,Math.min(y,next)+.115,.15,b,Math.max(y,next)+.09,4.35,10);
   }
   for(const v of [1.46,2.96])d(a,l+.115,v,b,h+.175,v+.05,35);
  }
  for(const u of [-9,9]){
   d(u-.3,5.3,0,u+.3,5.55,4.5,35);
   d(u-.35,5.41,0,u+.35,5.48,4.5,55);
  }
  d(-.16,11.4,0,.16,11.55,4.5,24);
  bowstring(d,rise,bay);
  const birds=swifts(d,bay);
  mountVault(s,fitted(s,d,'slab',f,1,bay),x,birds);
 }
 for(const side of [0,2]){
  const d=pen(x,.15,z+(side?-9:9),side),bay=side?0:3;
  for(let j=0;j<72;j++){
   const a=j*.25-9,y=rise(a+.125);
   d(a,5.55,.025,a+.25,y,.075,10);
   if(j%4===0)d(a,5.55,.075,a+.085,y+.055,.17,35);
   d(a,y,.075,a+.25,y+.17,.24,55);
  }
  d(-9,5.3,-.07,9,5.55,.22,35);
  for(const y of [6.4,7.8,9.2,10.6]){
   const w=Math.sqrt(1-((y-5.55)/5.65)**2)*9-.13;
   d(-w,y,.075,w,y+.08,.18,35);
  }
  mountVault(s,fitted(s,d,'trim',f,1,bay),x);
  // A central clear door and two smaller exits under the transom.
  for(let i=-4;i<=4;i++){
   const u=i*1.91,open=i===0||Math.abs(i)===1;
   d(u-.955,open?3.2:.86,-.05,u+.955,5.3,.0125,10);
   if(!open)d(u-.955,0,-.15,u+.955,.86,.15,7);
   if(i!==4)d(u+.9,0,-.125,u+1.01,5.3,.125,35);
   d(u-.955,3.1,.0125,u+.955,3.23,.16,35);
   if(!open)d(u-.955,.79,.15,u+.955,.93,.25,28);
  }
  for(const u of [-8.6875,8.6875])d(u-.092,0,-.1,u+.092,5.3,.11,35);
  fitted(s,d,'sash',f,0,bay);
  d(-6.24,3.66,.16,6.24,5.03,.32,35);
  for(const h of [3.72,4.91])d(-6.18,h,.32,6.18,h+.055,.36,55);
  const title=sign(d,'WINTER GARDEN',0,3.94,.32,.115,41,2);
  d(-3.61,2.93,.16,3.61,3.1,1.7,35);
  d(-3.66,3.1,.16,3.66,3.18,1.76,55);
  for(const a of [-2.7,0,2.7])d(a-.49,2.88,1.35,a+.49,2.93,1.51,18);
  hang(s,fitted(s,d,'awning',f,1,bay,'brass canopy'),side,title);
 }
}
function plantHouse(s,f,x,z){
 for(const sign of [-1,1]){
  const a=x+sign*9;
  for(let i=0;i<=4;i++){
   const d=pen(a,.15,z-9+i*4.5),bay=Math.min(i,3);
   d(-.21,0,-.21,.21,5.3,.21,35);
   d.send(s,'post',f,0,bay,{strength:11e6});
   for(const [y,h,w,m] of [[0,.51,.34,20],[.51,.14,.37,28],[.65,.13,.26,55],[4.81,.125,.27,55],[4.935,.2,.32,35],[5.135,.165,.4,28]]){
    d(-w,y,-w,w,y+h,w,m);
   }
   s.add('trim',stock(gauges(d.take(),'trim'),f.nodes[f.nodes.length-1].runs),f,0,{bay});
   if(i===4)break;
   continueBay(s,f,a,z-9+i*4.5,i);
  }
 }
}
function continueBay(s,f,x,z,i){
 const d=pen(x,.15,z);
 d(-.155,0,.21,.155,.79,4.29,7);
 d(-.24,.79,.21,.24,.93,4.29,28);
 for(let j=0;j<4;j++){
  const v=.21+1.02*j;
  d(-.025,.93,v,.025,5.3,v+1.02,10);
  if(j)d(-.08,.93,v-.04,.08,5.3,v+.04,35);
 }
 for(const y of [2.21,4.47])d(-.09,y,.21,.09,y+.09,4.29,35);
 fitted(s,d,'sash',f,0,i);
}
// One sloped cap per side. Three courses per tread keep even this
// long flight joined by two full cells. Centre the courses on the pitch
// and seat each picket on the lower face of the middle course.
function galleryFlight(s,f,x,z){
 const d=pen(x,.15,z),bands=[],ends=[-.95,.95],steps=19,courses=3*steps;
 const y=i=>1.0625+3.3625*Math.max(0,Math.min(1,(i-.5)/(courses-1)));
 for(const u of ends)for(let j=0;j<courses;j++)
  d(u-.0375,y(j),j*.1,u+.0375,y(j+1),j*.1+.125,55)[8]=.17;
 const caps=d.take();
 for(let i=0;i<steps;i++){
  const h=(i+1)*3.41/steps,v=i*.3,seat=y(3*i+1);
  d(-1,h-.18,v,1,h,v+.3,9);
  // Seat each tread on a ledge at the back of the one below.
  // The wood carries the stair even after both brass rails are cut.
  if(i)d(-1,h-.24,v,1,h-.18,v+.14,8);
  for(const u of ends){
   const newel=i%6===0,r=newel?.0375:.025;
   if(newel){
    d(u-.05,h,v+.1125,u+.05,h+.0875,v+.2125,55)[8]=.15;
    d(u-.0375,seat-.05,v+.1375,u+.0375,seat,v+.2,55)[8]=.18;
   }
   d(u-r,h+(newel?.0875:0),v+.1375,u+r,seat-(newel?.05:0),v+.2,35)[8]=newel?.32:.42;
  }
 }
 for(const u of ends){
  // A heel below the first course and a socket over the last one.
  // The socket butts against the horizontal gallery rail at z + 5.75.
  d(u-.05,.975,0,u+.05,1.0625,.1375,55)[8]=.22;
  d(u-.05,4.425,5.6,u+.05,4.5125,5.75,55)[8]=.22;
 }
 const rows=caps.concat(stock(gauges(d.take(),'stair'),caps));
 const part=s.add('stair',rows,f,0,{bay:3});
 const edge=(a,i)=>[a[0]*S,a[i]*S,a[2]*S,a[3]*S,a[5]*S];
 for(let first=0;first<caps.length;first+=courses){
  const end=first+courses;
  bands.push({first,end,low:edge(caps[first],1),high:edge(caps[end-1],4)});
 }
 part.stock=true;part.surface=slateProfile(part,{bands});
}
// The two inner sockets turn into the original front balustrade.
// The outer ones return along the landing and meet the rear rail.
function gallery(s,f,x,z){
 const back=pen(x,.15,z);
 back(-8.7,3.21,6,8.7,3.41,8.72,8);
 for(const a of [-8.4,-4.2,0,4.2,8.4])for(const v of [6.18,8.43])back(a-.085,0,v-.085,a+.085,3.21,v+.085,35);
 for(const v of [6.1,8.6]){
  const w=v<7?6.19:8.65;
  back(-w,4.42,v-.05,w,4.51,v+.05,55);
  for(let i=-16;i<=16;i++){
   const a=w*i/16;back(a-.026,3.41,v-.026,a+.026,4.42,v+.026,35);
  }
 }
 for(const side of [-1,1]){
  const inner=6.475*side,outer=8.375*side;
  back(side<0?-6.525:6.19,4.425,6.05,side<0?-6.19:6.525,4.5125,6.15,55)[8]=.17;
  back(outer-.05,4.425,6.05,outer+.05,4.5125,8.55,55)[8]=.17;
  for(const a of [inner,outer])for(const v of a===inner?[6.1]:[6.1,7.3,8.5])
   back(a-.0375,3.4125,v-.0375,a+.0375,4.425,v+.0375,35)[8]=.32;
 }
 fitted(s,back,'stair',f,0,3);
 for(const a of [-7.43,7.43])galleryFlight(s,f,x+a,z+.3);
}
function orrery(s,x,z){
 const d=pen(x,.15,z);
 cylinder(d,0,0,0,1.82,.17,20,36);
 cylinder(d,0,.17,0,1.64,.24,28,32);
 cylinder(d,0,.41,0,1.49,.06,35,32);
 cylinder(d,0,.47,0,.48,.16,55,16);
 cylinder(d,0,.63,0,.31,1.29,35,16);
 for(let h=0;h<18;h++){
  const w=.55*Math.sqrt(1-((h-8.5)/9)**2);
  cylinder(d,0,1.91+.061*h,0,w,.061,55,14);
 }
 for(let k=0;k<3;k++)for(let i=0;i<100;i++){
  const a=i*.062831853,b=(i+1)*.062831853,r=1.07+k*.21;
  const at=t=>[r*cosine(t),2.46+r*sine(t)*[1,.46,-.38][k],r*sine(t)*[0,.89,.925][k]];
  const p=at(a),q=at(b);
  d(Math.min(p[0],q[0])-.023,Math.min(p[1],q[1])-.023,Math.min(p[2],q[2])-.023,
   Math.max(p[0],q[0])+.023,Math.max(p[1],q[1])+.023,Math.max(p[2],q[2])+.023,k===1?24:55);
  if(i===k*26+4)cylinder(d,p[0],p[1]-.125,p[2],.125,.25,[62,18,32][k],8);
 }
 // The two inclined orbits meet the meridian on a transverse axle.
 // Machine the four links as separate stock so cutting a pivot can
 // release a ring. Earlier metal owns every cell inside the bearings.
 for(const side of [-1,1])for(const r of [1.07,1.28]){
  const u=side*(r+.105);
  d(u-.105,2.437,-.024,u+.105,2.483,.024,55)[8]=.72;
 }
 const runs=stock(d.take());
 for(const a of runs)if(a[6]===55||a[6]===35)a[8]??=.082;
 const globe=s.add('prop',runs,null,0,{tag:'Solar orrery'});
 mountTitle(s,globe,0,[],courtPieces(globe,x,z));
}
export function winterGarden(s,x,z){
 const f=shell(s,'Winter Garden',x,z);
 plantHouse(s,f,x,z);vault(s,f,x,z);gallery(s,f,x,z);
 orrery(s,x,z-1);
 // Offset the two pairs across the aisle. Keep the full stair
 // approaches clear and leave the south doors open between the beds.
 const beds=[[-5.12,-4.8,4121,.91],[-4.51,3.73,4194,1.03],
  [4.14,-5.71,4123,1.04],[4.48,2.03,4196,.89]];
 for(const [i,[a,v,seed,size]] of beds.entries()){
  const u=x+a,d=pen(u,.15,z+v);
  cylinder(d,0,0,0,1.45,.39,7,22,1.28);
  cylinder(d,0,.39,0,1.52,.12,28,22,1.24);
  cylinder(d,0,.05,0,1.27,.31,2,22,.45);
  // Drifts of tall and short foliage. Roots meet the soil at .36.
  // The flowers still occupy separate angular sectors on the rim.
  for(let k=0;k<24;k++){
   const phase=1.76*i+.75*k,clump=sine(phase);
   const angle=(k+.216*sine(3.9*phase))*.2617994;
   const r=.871+.113*clump+.041*cosine(1.721*k+i);
   const b=cosine(angle)*r,c=sine(angle)*r;
   const w=.134+.021*sine(7.3*phase);
   const top=.667+.11*clump+.053*sine(4.2*phase);
   d(b-w,.36,c-w,b+w,top,c+w,clump>.1?14:i%2?58:42);
   if(k%2)d(b-.068,top,c-.068,b+.068,top+.123+.04*cosine(phase),c+.068,k%3?38:39);
  }
  const bed=fitted(s,d,'prop',f,0,v<0?0:2);
  mountTitle(s,bed,0,[],courtPieces(bed,u,z+v,true));
  tree(s,u,z+v,seed,size);
  if(i%2){
   const seat=i===1?pen(x-4.86,.15,z-.32,1):pen(x+4.3875,.15,z-2.0625,2);
   bench(seat,0,0,0,i===1?2.54:1.83);fitted(s,seat,'furniture',f,0,1);
  }
 }
}

// Four enamel clock faces, cast bezels and a stepped copper lantern.
function dial(d){
 for(let k=0;k<60;k++){
  const y=(k-30)*.05,u=y+.025,r=Math.sqrt(2.25-u*u);
  const inner=Math.sqrt(Math.max(0,1.32*1.32-u*u));
  d(-r,y,2.41,-inner,y+.05,2.57,55);
  d(inner,y,2.41,r,y+.05,2.57,55);
  if(inner)d(-inner,y,2.41,inner,y+.05,2.51,39);
 }
 for(let i=0;i<60;i++){
  const t=i*.104719755,a=sine(t),b=cosine(t),size=i%5?.024:.055;
  for(let j=0;j<(i%5?1:4);j++){
   const r=1.22-j*.064;
   d(a*r-size,b*r-size,2.51,a*r+size,b*r+size,2.55,29);
  }
 }
 for(const [t,n] of [[-1.02,16],[.94,22]])for(let i=0;i<n;i++){
  const a=.05*i*sine(t),b=.05*i*cosine(t);
  d(a-.046,b-.046,2.55,a+.046,b+.046,2.61,29);
 }
 d(-.11,-.11,2.61,.11,.11,2.68,55);
 // Seat the hands on the movement, not on the nearest hour marker.
 d(-.0375,-.0375,2.51,.0375,.0375,2.55,55);
}
export function clockTower(s,x,z){
 const f=shell(s,'Southgate Clock',x,z);
 for(let floor=0;floor<5;floor++){
  const y=.15+4.2*floor;
  for(const a of [-2.09,2.09])for(const b of [-2.09,2.09]){
   const p=pen(x+a,y,z+b);
   p(-.31,0,-.31,.31,3.95,.31,7);
   p.send(s,'post',f,floor,0,{strength:8.4e6});
  }
  const deck=pen(x,y,z);
  deck(-2.5,3.95,-2.5,2.5,4.2,2.5,6);
  deck.send(s,'slab',f,floor+1,0);
  for(let side=0;side<4;side++){
   const d=pen(x,y,z,side);
   if(floor===4){
    d(-1.78,0,2.1,1.78,3.95,2.41,26);
    fitted(s,d,'wall',f,floor,0);
    const face=pen(x,y+1.96,z,side);dial(face);
    const back=193/80;
    mountDial(s,fitted(s,face,'trim',f,floor,0),x+[0,back,0,-back][side],
     Math.round((y+1.96)*80)/80,z+[back,0,-back,0][side],side);
   }else{
    for(const e of [-1,1]){
     const a=e*1.45;
     d(a-.33,0,2.12,a+.33,3.95,2.4,7);
     d(a-.11,0,2.4,a+.11,3.95,2.49,28);
    }
    if(floor){
     d(-1.12,0,2.12,1.12,.78,2.4,7);
     d(-1.17,.78,2.1,1.17,.93,2.54,28);
     for(const a of [-.84,-.28,.28,.84]){
      d(a-.275,.93,2.14,a+.275,3.16,2.18,47);
      d(a-.29,.93,2.18,a-.225,3.16,2.33,35);
     }
    }
    d(-1.12,3.16,2.12,1.12,3.95,2.4,7);
    for(let i=-9;i<=9;i++){
     const a=i*.125,h=.48*(1-a*a/1.4);
     d(a-.0625,2.89+h,2.4,a+.0625,3.12+h,2.52,28);
     d(a-.0625,2.89+h,2.14,a+.0625,3.17+h,2.4,7);
    }
    fitted(s,d,'wall',f,floor,0);
   }
   d(-2.5,3.82,2.5,2.5,4.13,2.64,28);
   d(-2.5,4.13,2.5,2.5,4.2,2.73,35);
   for(let j=-8;j<=8;j++)d(j*.28-.085,3.66,2.4,j*.28+.085,3.82,2.56,28);
   fitted(s,d,'trim',f,floor+1,0);
  }
 }
 const d=pen(x,21.15,z);
 for(let j=0;j<16;j++){
  const w=2.73-j*.09;
  d(-w,j*.16,-w,w,j*.16+.16,w,35);
  for(const side of [-1,1])for(const e of [-1,1]){
   const a=side*w,b=e*w;d(a-.07,j*.16,b-.07,a+.07,j*.16+.18,b+.07,55);
  }
 }
 for(const a of [-1,1])for(const b of [-1,1])d(a-.13,2.56,b-.13,a+.13,4.62,b+.13,35);
 cylinder(d,0,2.56,0,.55,1.82,18,16);
 for(let j=0;j<18;j++)cylinder(d,0,4.62+j*.17,0,1.7-j*.09,.17,35,18);
 cylinder(d,0,7.68,0,.075,1.32,55,8);
 cylinder(d,0,8.7,0,.21,.29,55,10);
 const crown=stock(d.take());for(const a of crown)a[8]=.021;
 s.add('trim',crown,f,5,{bay:0,tag:'Copper lantern'});
}
