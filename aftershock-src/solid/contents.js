import {pen,gauges,stock,cylinder} from './kit.js';
import {S} from './runs.js';
import {islands} from './lattice.js';

// Add a cylindrical load without turning the liquid into wood cells.
// Shift both inertia tensors to the new common centre of mass.
export function carry(m,a){
 const water=a.litres,total=water+m.kg;
 if(!water)return;
 const share=water/total,p=m.kg*share;
 const x=a.x-m.x,y=a.y+.5*a.level-m.y,z=a.z-m.z;
 const R=a.r*a.r*water*.25,H=a.level*a.level*water/12;
 m.Ix+=R+H+p*(y*y+z*z);m.Iy+=2*R+p*(x*x+z*z);m.Iz+=R+H+p*(x*x+y*y);
 m.Ixy-=p*x*y;m.Ixz-=p*x*z;m.Iyz-=p*y*z;
 m.x+=share*x;m.y+=share*y;m.z+=share*z;m.kg=total;
}

// Dress the actual tabletops while the room is still on the drawing
// board. Contact, mass, fire and cuts all follow the same individual runs.
function coffee(d,u,v){
 cylinder(d,u,0,v,.092,.0125,34,5);
 cylinder(d,u,.0125,v,.055,.075,34,5);
 d(u-.0375,.0875,v-.0375,u+.0375,.1,v+.0375,40);
 for(const y of [.025,.0625])d(u+.055,y,v-.0125,u+.1,y+.0125,v+.0125,34);
 d(u+.0875,.0375,v-.0125,u+.1,.0625,v+.0125,34);
}

function service(d){
 // A two-group espresso machine with a recessed drip tray and brass
 // brew heads. The top edge catches the light from the pendant above.
 d(-.99,0,-.65,-.18,.05,-.19,29)[8]=.085;
 d(-.97,.05,-.64,-.2,.32,-.49,32);
 d(-.99,.32,-.65,-.18,.51,-.21,32);
 d(-1,.51,-.66,-.17,.5375,-.2,54)[8]=.09;
 for(const u of [-.78,-.39]){
  d(u-.07,.2675,-.425,u+.07,.32,-.28,55);
  d(u-.015,.225,-.3575,u+.015,.2675,-.3325,29);
  d(u-.1025,.05,-.45,u+.1025,.075,-.2375,54);
  d(u-.065,.075,-.4,u+.065,.1725,-.2875,34);
  d(u-.085,.38,-.21,u+.085,.45,-.1975,41);
  d(u-.0225,.3975,-.1975,u+.0225,.435,-.185,29);
 }
 coffee(d,.46,-.24);
}

function goods(d,shop){
 if(shop==='CAFFE'){service(d);return;}
 if(shop==='POSTA'){
  // Paper parcels tied across the short and long axes, with address slips.
  for(const [x,y,v,w,h] of [[-.69,0,-.42,.35,.21],[-.63,.21,-.42,.27,.135],[.61,0,-.33,.22,.11]]){
   d(x-w,y,v-.19,x+w,y+h,v+.19,63)[8]=.085;
   d(x-.0125,y,v+.19,x+.0125,y+h,v+.2025,39);
   d(x-.0125,y+h,v-.19,x+.0125,y+h+.0125,v+.19,39);
   d(x-w,y+h,v-.015,x+w,y+h+.0125,v+.015,39);
   d(x+.05,y+h,v+.04,x+.19,y+h+.0125,v+.1375,57);
  }
 }else if(shop==='PANE'||shop==='LIMONE'){
  // Raised slatted produce tray. Short loaves have flour-dusted scores.
  d(-1,0,-.64,.13,.0625,-.16,8);
  for(const v of [-.64,-.2])d(-1,.0625,v,.13,.1375,v+.04,9);
  for(const u of [-1,.09])d(u,.0625,-.6,u+.04,.1375,-.2,9);
  for(let i=0;i<6;i++){
   const u=-.855+i*.17;
   if(shop==='PANE'){
    d(u-.075,.0625,-.585,u+.075,.1775,-.215,63)[8]=.16;
    d(u-.055,.1775,-.55,u+.055,.2125,-.25,9);
    for(const v of [-.47,-.36])d(u-.0375,.2125,v,u+.0375,.225,v+.025,39);
   }else for(let j=0;j<3;j++){
    const v=-.54+.135*j,y=.1775+.0125*((i+2*j)%3);
    d(u-.0625,.0625,v-.05,u+.0625,y,v+.05,(i+j)%3?23:63)[8]=.61;
    d(u-.04,y,v-.0375,u+.04,y+.025,v+.0375,23);
   }
  }
 }else{
  // Different heights, foil colours and gaps make the bottles readable
  // in silhouette, even through the front window.
  const tint=shop==='VINO'?35:shop==='BELLA'?34:33;
  d(-.95,0,-.6,-.08,.0375,-.16,40);
  for(let j=0;j<4;j++){
   const u=-.84+.21*j,v=j%2?-.43:-.32,y=.23+.05*((j+shop.length)%3);
   d(u-.0625,.0375,v-.0625,u+.0625,y,v+.0625,tint)[8]=.1;
   d(u-.0375,y,v-.0375,u+.0375,y+.05,v+.0375,tint)[8]=.15;
   d(u-.025,y+.05,v-.025,u+.025,y+.125,v+.025,tint)[8]=.2;
   d(u-.03,y+.125,v-.03,u+.03,y+.15,v+.03,j%2?55:32);
   d(u-.05,.1,v+.0625,u+.05,.175,v+.075,j===2?38:57);
  }
  coffee(d,.65,-.26);
 }
}

function portShop(site,runs,f){
 const shop=f.name.slice(6);
 const top=runs.find(a=>a[6]===28),bar=runs.find(a=>a[6]===40),rail=runs.find(a=>a[6]===55);
 if(!top||!bar||!rail)return runs;
 // Local +Z looks out to the river. Use the fitted face of the stone
 // rather than recomputing the shop pitch and rounding it a second time.
 const d=pen(top[0]*S,top[4]*S,(top[2]+top[5])*S*.5,3);
 const face=(top[0]-bar[0])*S,lip=(top[0]-rail[3])*S;
 for(const u of [-.95,.95])d(u-.035,-.925,face,u+.035,-.8875,lip,55);
 for(const u of [-1.0625,-.35,.35,1.0625])d(u-.0375,-.85,face,u+.0375,-.1375,face+.0375,9);
 for(const y of [-.8625,-.1375])d(-1.1,y,face,1.1,y+.0375,face+.05,8);
 d(-1.175,-.075,0,1.175,-.05,.0125,55);
 goods(d,shop);
 const extra=d.take();
 // Replace the generic back-bar bottles with shop stock where appropriate.
 // The boards, lights and all their original fixing points stay in place.
 const dry=shop==='POSTA'||shop==='PANE'||shop==='CAFFE';
 const keep=[],lamps=[];
 let level=0;
 for(const a of runs){
  const m=a[6];
  if(a[1]>top[4]&&a[0]>=top[0]&&a[3]<=top[3]&&(m===18||m===29||m===55)){
   lamps.push(a);continue;
  }
  if(a[0]>top[3]&&(m===35||m===34||m===24)){
   if(dry)continue;
   if(m===24)a[8]=.048; // spun copper, hollow inside
   if(a[4]-a[1]>12)extra.push([a[0]-1,a[1]+4,a[2]+1,a[0],a[1]+10,a[5]-1,m===34?38:57]);
  }
  keep.push(a);
  if(m!==8)continue;
  const shelf=pen(a[0]*S,a[4]*S,a[2]*S,3);
  if(!level){
   // The right ends stand in front of glass. Carry the shelves on two
   // end standards, with their feet on the shop floor and a brass crown.
   const w=(a[5]-a[2])*S,foot=(bar[1]-a[4])*S;
   const crown=(Math.max(...runs.filter(r=>r[6]===8).map(r=>r[4]))-a[4])*S+.3625;
   for(const u of [-.0625,w]){
    shelf(u,foot,-.225,u+.0625,crown,-.025,40);
    shelf(u,foot,-.025,u+.0625,foot+.125,0,55);
   }
   shelf(-.0625,crown,-.2375,w+.0625,crown+.075,0,40);
   shelf(-.0625,crown,0,w+.0625,crown+.025,.0125,55);
  }
  if(!dry){extra.push(...shelf.take());level++;continue;}
  for(let i=0;i<7;i++){
   if((i*3+level*4+shop.length)%13===0)continue;
   const u=.2+i*.375,h=.1875+.0375*((level+2*i)%4);
   if(shop==='POSTA'){
    shelf(u-.156,0,-.2,u+.156,h,-.025,(i+level)%3?63:8)[8]=.115;
    shelf(u-.081,.05,-.025,u+.081,.125,-.0125,57);
   }else if(shop==='PANE'){
    shelf(u-.15,0,-.2125,u+.15,.105,-.05,9)[8]=.33;
    shelf(u-.12,.105,-.1875,u+.12,.155,-.075,63)[8]=.14;
   }else{
    shelf(u-.105,0,-.1875,u+.105,h,-.0375,i%3?35:32)[8]=.04;
    shelf(u-.11,h,-.2,u+.11,h+.025,-.025,55)[8]=.045;
    shelf(u-.075,.0625,-.0375,u+.075,.1375,-.025,57);
   }
  }
  extra.push(...shelf.take());level++;
 }
 // Hanging fixtures take support from the slab overhead. Floor furniture
 // can only bear on something below it when a nearby shot revisits joints.
 for(const lamp of islands(lamps,1)){
  site.add('fixture',lamp,f,1,{bay:lamp[0][2]*S<f.z?0:1,tag:'Porto pendant'});
 }
 // The middle pier projects slightly farther into the shop than the
 // plaster. Notch the boards around it instead of doubling up the mass.
 const posts=f.nodes.filter(n=>n.kind==='post'&&!n.seat).map(n=>n.bounds);
 return stock(keep.concat(gauges(extra,'furniture')),posts);
}

function suite(runs,seat,bay){
 const runner=runs.find(a=>a[6]===33||a[6]===62);
 if(!runner)return runs;
 const finish=(seat+bay)%3;
 // A hollow oak divan, down pillows and a woven throw. Retain the
 // original footprint without giving a bed a tonne of solid oak.
 const trim=[];
 for(const a of runs){
  if(a[6]===9)a[8]=.054;
  if(a[6]===41){a[6]=39;a[8]=.087;}
  if(a[6]===8){
   // A walnut drawer and a small drop pull on each bedside cabinet.
   const p=pen(a[3]*S,a[4]*S,(a[2]+a[5])*S*.5,1);
   p(-.2625,-.255,0,.2625,-.05,.025,40);
   p(-.095,-.1625,.025,.095,-.125,.0625,55);
   trim.push(...p.take());
  }else if(a[6]===40){
   // Upholstered channels and a narrow bronze cap on the headboard.
   const p=pen(a[3]*S,a[4]*S,(a[2]+a[5])*S*.5,1);
   const w=(a[5]-a[2])*S*.5;
   p(-w,0,-.0875,w,.525,0,40)[8]=.14;
   for(let j=-2;j<=2;j++){
    const x=j*.4625;
    p(x-.225,-.325,0,x+.225,.45,.0625,finish===1?39:46)[8]=.23;
   }
   p(-w,.525,-.0875,w,.55,.0375,55)[8]=.08;
   trim.push(...p.take());
  }
 }
 runner[6]=[60,46,38][finish];runner[8]=.093;
 const d=pen(runner[3]*S,runner[4]*S,(runner[2]+runner[5])*S*.5,1);
 const w=(runner[5]-runner[2])*S*.5;
 for(const v of [-.725,-.675,-.1375])d(-w,0,v,w,.0125,v+.025,39);
 // Alternate folded bath linen and a closed travelling case. Both sit
 // on the runner and stay within the bed's footprint.
 const u=bay%2?.42:-.42;
 if(finish){
  for(let j=0;j<3;j++){
   const a=.31-.043*j,y=j*.075;
   d(u-a,y,-.5925,u+a,y+.075,-.215,39);
   d(u-a+.025,y+.025,-.215,u+a-.025,y+.05,-.2025,46);
  }
 }else{
  d(u-.36,0,-.6125,u+.36,.21,-.175,40)[8]=.084;
  d(u-.36,.21,-.6125,u+.36,.2625,-.175,8)[8]=.22;
  for(const k of [-.24,.24]){
   d(u+k-.0325,0,-.175,u+k+.0325,.2625,-.15,37);
   d(u+k-.0325,.2625,-.6125,u+k+.0325,.275,-.15,37);
   d(u+k-.042,.175,-.15,u+k+.042,.2375,-.1375,55);
  }
  d(u-.1125,.125,-.175,u+.1125,.1625,-.1125,29);
 }
 return runs.concat(gauges(trim.concat(d.take()),'furniture'));
}

export function furnish(site,runs,f,seat,opt){
 if(!seat&&f.name.startsWith('Porto '))return portShop(site,runs,f);
 if(opt?.tag==='Miramar suite')return suite(runs,seat,opt.bay);
 if(opt?.tag==='Salon'){
  const table=runs.find(a=>a[6]===8);
  if(!table)return runs;
  const d=pen((table[0]+table[3])*S*.5,table[4]*S,(table[2]+table[5])*S*.5,3);
  coffee(d,.57,seat%2?.085:-.08);
  // A cloth-bound journal with ivory pages and a ribbon bookmark.
  d(-.84,0,-.21,-.49,.0125,.14,35);
  d(-.8275,.0125,-.2,-.49,.0625,.13,57);
  d(-.84,.0625,-.21,-.49,.075,.14,35);
  d(-.5725,.075,-.21,-.5475,.0875,.14,38);
  return runs.concat(gauges(d.take(),'furniture'));
 }
 return runs;
}
