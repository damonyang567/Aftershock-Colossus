// The planted coast is part of the cutting grid. A crown, its fruit and
// the shaft are one tree until the wood is severed. Each rib spans two
// points in the grid. The same signed steps feed all views of a frond.
import {pen} from '../solid/kit.js';
import {sequence,limit} from '../solid/matter.js';
import {sine as sin,cosine as cos} from '../solid/scalar.js';
import {keys} from './plan.js';

const tau=6.283185307179586,turn=2.399963229728653;
const snap=v=>Math.round(v*80)/80;
const access=[-132,-100,-42,-4,16,49,74,106,129];
function frond(d,p,q,j,count,mat,index){
 const [x,y,z]=p,[u,v,w]=q;
 // All six edges have two spare cells. They keep a sloping, narrow
 // leaf hittable even at the crest of the arc. The renderer removes
 // the same allowance before it unfolds the two rows of pins.
 const a=d(Math.min(x,u)-.025,Math.min(y,v)-.025,Math.min(z,w)-.025,
           Math.max(x,u)+.025,Math.max(y,v)+.025,Math.max(z,w)+.025,mat);
 const signs=(u<x?1:0)+(v<y?2:0)+(w<z?4:0);
 // A mature crown keeps a label per attachment. Low fans follow
 // their closest root, just like sea grapes.
 if(index===undefined)a[8]=.037;
 else {
  // Longer intervals enclose more air. Preserve the dry weight of
  // a mature crown instead of charging for the whole cutting box.
  a[9]=(102<<4)|index;
  a[8]=.245;
 }
 // The three frond lengths need 8 + 10 + 12 distinct intervals.
 // Both ends then recover the same exact height on the arch.
 const interval=(count===8?0:count===10?8:18)+j-1;
 a[10]=2048+768+8*interval+signs;
}
function crown(d,x,h,z,rand,scale,coast,wall){
 const phase=rand()*tau,twist=rand()-.5;
 const n=coast?16:14,under=sequence(Math.floor(phase*10933177));
 const prevailing=.54+twist*.35,fan=coast?4.63:3.84;
 const sweep=.44*twist,tilt=.27*rand()-.13;
 // Each cutting group starts at one old leaf base on the crownshaft.
 // Put an inner and an outer frond on opposite sides of it. That lets
 // the tips break separately, while both stay with the same root when
 // a fallen trunk splits. Keep the original interval count per group.
 for(let i=0;i<n;i++){
  const age=(i+.44+.78*(rand()-.5))/n,fresh=age*age*age;
  const a=phase+i*turn+.41*(rand()-.5)+sweep*age;
  const u=cos(a),v=sin(a),exposure=-u+.36*v;
  const width=.695+1.43*age*(1-age)-.394*fresh*fresh;
  const reach=fan*scale*width*(.862+.246*rand()+.056*exposure);
  const foot=h-.225+.247*age;
  const height=scale*(-2.47+4.34*age+1.08*fresh*fresh+1.04*(rand()-.5)+tilt-.38*exposure);
  const lift=scale*(1.12+.55*rand()+.119*exposure-.59*fresh);
  const curl=scale*(.62*twist+1.02*(rand()-.5));
  const bow=scale*(rand()-.5)*.54;
  const segments=(coast?7:6)-(i>=n-3?1:0);
  leaf(u,v,reach,height,lift,curl,bow,age,segments,i<3?42:i>=n-4?58:14);
  // An older skirt trails close to the fruit. Shorter fans occupy
  // gaps at the shoulder and young spears rise above the dark heart.
  const rank=((i*5+3)%n+.18+.6*under())/n;
  const dir=a+3.14+(under()-.5)*1.81;
  const r=scale*fan*(.478+.267*under()+.193*sin(rank*3.14));
  // The avenues keep a clipped skirt above street lights.
  const y=scale*(-2.75+4.53*rank+.87*(under()-.5)+(wall ? .73*(1-rank) : 0));
  leaf(cos(dir),sin(dir),r,y,scale*(.48+.52*under()+.39*rank),
       scale*(.63*twist+1.26*(under()-.5)),.42*(under()-.5),rank,segments-2,rank<.32?42:rank<.78?14:58);

  function leaf(u,v,reach,height,lift,curl,bow,age,segments,pigment){
   const tip=Math.max(3.03-foot,height);
   let p=[x,foot,z];
   for(let j=1;j<=segments;j++){
    const t=j/segments,k=t*t,arc=4*t*(1-t);
    // The midrib is straighter at its heel. It rolls over at the
    // shoulder, so the last pair of intervals can hang below the tip.
    const r=reach*(t+(.094-.059*age)*arc-.073*arc*(1-t));
    const sideways=curl*k+bow*arc;
    let dx=u*r-v*sideways-prevailing*k*scale,dz=v*r+u*sideways+sweep*k;
    if(wall){
     const allowed=Math.max(.34,-wall*x-.52),slope=dx*wall;
     if(slope>.55*allowed){
      const run=allowed-(.45*allowed)**2/(slope-.1*allowed);
      dx=wall*run;
      dz+=(v>0?.74:-.74)*(slope-run);
     }
    }
    const q=[x+dx,foot+tip*t+lift*arc,z+dz];
    // Use the outer intervals of the same profile so these shorter
    // fronds open quickly and still taper to a point.
    frond(d,p,q,j+8-segments,8,j===1?42:pigment,i);
    p=q;
   }
  }
 }
}
export function palm(s,t){
 const {x,z,h:height,wind,side,coast,wall,seed}=t;
 const d=pen(x,.15,z),rand=sequence(seed);
 const n=Math.max(26,Math.ceil(height*3.94),Math.ceil(Math.max(Math.abs(wind),Math.abs(side))*19));
 const free=coast&&!wall,drive=free&&x<53;
 // An older stand on the hotel block, with younger transplants between
 // the crossings. Keep the existing roots and segment counts everywhere.
 const veteran=drive&&z> -4&&z<16&&height>8.6;
 const signal=drive&&z>77&&z<82;
 const lighting=x< -95&&z> -15&&z< -12;
 // Two coconut palms on either side of the hotel crossing throw
 // moving-edged silhouettes at different heights on the facade.
 const crossing=drive&&z>9&&z<13;
 const extra=veteran?4.48:crossing?5.81:lighting?1.75:drive?.63+.32*(height-6.7):0;
 const h=snap(height+extra);
 const girth=.79+.020*Math.min(h,11.1)+.098*rand();
 const bow=1.04*(rand()-.5),sway=.91*(rand()-.5);
 // The beach trees bow at the base and turn upright as they clear
 // their neighbours. Integrating three bounded slopes keeps the bend
 // continuous, even on a short stem with a pronounced change of lean.
 const extent=n*7/80;
 function bend(lean,kick){
  const a=limit(1.38*lean+2.95*kick,-extent,extent);
  const c=limit(.08*lean-2.83*kick,-extent,extent);
  const b=limit(3*lean-a-c,-extent,extent);
  return f=>f*(a+f*(b-a+f*(a-2*b+c)/3));
 }
 const lean=free?wind*1.10+bow*1.83:wind;
 const cross=free?side*1.39:side;
 const east=bend(veteran?-2.25:signal?Math.max(-.73,lean):lean,free?-bow*1.68:bow);
 const north=bend(veteran?2.42:cross,free?sway*1.92:sway);
 // The bark itself flares into the root. There is no box-shaped tree
 // well or stacked trim at the joints. Rings are in the fibrous skin.
 const toe=snap(.224*girth);
 // The minimum horizontal span is the diameter plus the smaller
 // step. Store that step, its two signs and a common height class.
 // Both sides of a joint can now recover exactly the same radius.
 const profile=2048+768+32*limit(Math.floor((h-5.5)/.75),0,7);
 d(-toe,0,-toe,toe,.0375,toe,15)[10]=profile;
 let X=0,Z=0,Y=.025;
 for(let i=1;i<=n;i++){
  const f=i/n;
  // Keep the shear exact on both axes, including the steeper bends.
  const dx=limit(Math.round((east(f)-X)*80),-7,7);
  const dz=limit(Math.round((north(f)-Z)*80),-7,7);
  const u=X+dx/80,v=snap(.025+(h-.025)*f),w=Z+dz/80;
  const r=snap(girth*(.148-.048*f+.086*(1-f)**10+.021*f**13));
  const lap=snap(.21*r);
  const bark=d(Math.min(X,u)-r,Math.max(0,Y-lap),Math.min(Z,w)-r,
               Math.max(X,u)+r,v+lap,Math.max(Z,w)+r,15);
  // Keep the complete old shear above the ten display bits. Cuts
  // still distinguish exactly the same pieces when merging stock.
  const shear=136+16*dx+dz;
  bark[10]=profile+(shear<<12)+4*Math.min(Math.abs(dx),Math.abs(dz))+(dx<0?1:0)+(dz<0?2:0);
  // Sloping wood fills only part of the axis-aligned cutting box.
  bark[8]=Math.round(32*Math.PI*r*r*(v-Y)/
   ((2*r+Math.abs(u-X))*(2*r+Math.abs(w-Z))*(v-Y+2*lap)))/32;
  X=u;Y=v;Z=w;
 }
 // Splayed leaf boots hide the transition into the growing centre.
 // Three slanted husks hang as a bunch below one side. Each overlaps
 // its own short woody stem.
 const bunch=seed*.013;
 for(let i=0;i<6;i++){
  const fruit=(i&1)===0;
  const a=bunch+(fruit?(i-2)*.375:i*tau/6),dx=cos(a),dz=sin(a);
  const dip=.352+.19*rand();
  const radius=fruit?.203:.114;
  const u=X+dx*radius,w=Z+dz*radius;
  const r=fruit?.081:.079,top=fruit?h-dip+.031:h-.028;
  const bottom=fruit?top-.205:h-dip-.056;
  const shear=fruit?-4:6;
  const sx=Math.round(shear*dx),sz=Math.round(shear*dz);
  const aX=r+Math.abs(sx)/160,aZ=r+Math.abs(sz)/160;
  const husk=d(u-aX,bottom,w-aZ,u+aX,top,w+aZ,15);
  husk[10]=2048+256+136+16*sx+sz;
  if(fruit){
   husk[8]=.32;
   const cx=X+dx*.133,cz=Z+dz*.133;
   d(cx-.046,top-.054,cz-.046,cx+.046,h-.115,cz+.046,i===2?40:8)[8]=.53;
  }
 }
 crown(d,X,h,Z,rand,Math.min(1.13,.742+.032*h+.076*rand()),coast,wall);
 d.send(s,'tree',null,0,-1,{tag:coast?'Coconut palm':'Royal palm'});
}
function groundCover(s,t){
 const {x,z,seed}=t;
 const d=pen(x,.15,z),rand=sequence(seed^0x4763289);
 // Sea grape and silver palmetto below the canopy. A few two-colour
 // heliconias sit on their own short stalks among the fans.
 const phase=rand()*tau;
 for(let e of [-1,1]){
  const u=.18*(rand()-.5),w=e*(.63+.21*rand());
  const size=.74+.39*rand();
  d(u-.035,0,w-.04,u+.035,.41*size,w+.04,8);
  for(let j=0;j<12;j++){
   // Three overlapping whorls, from the old ground-hugging leaves to
   // the taller spears tucked up against the flower. The lee side of
   // each clump extends beyond the windward edge.
   const tier=j>>2,a=j*turn+phase+e;
   const r=(.338-.113*tier+.124*rand())*size;
   const dx=u+cos(a)*r-.061*tier*size,dz=w+sin(a)*r;
   const y=(.174+.181*tier+.155*rand()+.059*sin(a))*size;
   const leaf=d(dx-.136,Math.max(.012,y-.138),dz-.131,dx+.136,y+.14,dz+.131,
     tier===0?42:tier===1?14:58);
   leaf[10]=2048+(Math.round(a*5.093)&30)+(tier===2?1:0)+32*(2+2*tier)+256*tier;
   leaf[8]=.153;
  }
  const y=.41*size;
  d(u-.024,y,w-.024,u+.024,y+.335,w+.024,8);
  for(let j=0;j<4;j++){
   const k=(j%2?1:-1)*e,h=y+.218+j*.052;
   d(u+Math.min(0,k*.088)-.019,h,w-.041,u+Math.max(0,k*.088)+.019,h+.056,w+.041,j===3?23:38);
  }
 }
 d.send(s,'prop',null,0,-1,{tag:'Sea grape and heliconia'});
}

// Broken drifts of sea grapes behind the Ocean Drive palms. Keep the
// dune grass low for the beach view, and leave the boardwalks open.
function promenade(s){
 const rand=sequence(325889);
 for(const [a,b,centre=52.89] of [[-38,-30.7],[-25.47,-20.23],[-12.97,-7.33,52.66],[-.91,7.74]]){
  // Pull the bed in from the clock plinth at the southern end.
  const d=pen(centre,.15,a);
  for(let j=0;j<15;j++){
   const x=(rand()-.5)*.317,z=(j+.5)*(b-a)/15;
   const h=.505+.172*sin(z*1.8)+.419*rand();
   d(x-.027,0,z-.028,x+.027,h*.71,z+.028,8);
   for(let i=0;i<6;i++){
    // A continuous, low skirt beneath the broken sunlit edge. Swell
    // the upper shoots towards the lee of each undulation in the bed.
    const tier=i>>1,angle=turn*i+z;
    const r=.257-.064*tier+.168*rand();
    const u=x+cos(angle)*r-.062*tier*h,v=z+sin(angle)*r;
    const y=h*(.37+.317*tier)+.127*(rand()-.5)+.063*sin(angle+.87*z);
    const leaf=d(u-.199,Math.max(.018,y-.264),v-.19,u+.199,y+.301,v+.19,
      tier===0?42:tier===1?14:58);
    leaf[8]=.045;
    leaf[10]=2048+(Math.round(angle*5.093)&30)+32*(2+tier*2)+256*(tier===0?1:2);
   }
   if(j%3===1){
    d(x-.022,h*.71,z-.022,x+.022,h+.067,z+.022,8);
    d(x-.052,h+.067,z-.05,x+.052,h+.132,z+.05,38);
    d(x-.021,h+.132,z-.025,x+.021,h+.176,z+.025,23);
   }
  }
  d.send(s,'tree',null,0,-1,{tag:'Ocean Drive sea grapes'});
 }
}

// Young saw palmettos grow out of the soil between the sea grapes.
// The oldest fronds brush the ground. The young spears follow the
// oblique trade wind. Keep their roots independent of the mature palm.
function duneHead(d,t,sign,limitZ,low,high,random){
 const z=t.z,room=Math.abs(z-limitZ);
 const x=t.x+.25*(random()-.5),v=z+sign*Math.min(.56+.29*random(),.47*room);
 const vigor=(t.bed?.83:.72)+.24*random();
 const stem=.22+.086*random();
 d(x-.038,0,v-.036,x+.038,stem,v+.036,8);
 const arc=.21+.126*random();
 const rise=.59+.32*random();
 const reach=Math.min(room-.115,2.32+.63*random());
 const foot=[x,stem*.72,v],wind=arc*.61;
 const lean=(t.seed&2)?-sign:sign;
 for(const side of [-1,1]){
  const endX=side<0?low+(x-low)*random()*.36:high-(high-x)*random()*.42;
  const run=Math.min(reach*(.85+.15*random())-Math.abs(v-z),2.055-.412*Math.abs(endX-x));
  const lift=rise*(.86+.22*random()),tip=.36+.22*random();
  const hand=random()<.45?1:-1;
  // The far blade bends at its outer third. Its neighbour opens out
  // towards the path, breaking up the edge without crossing the curb.
  const long=side===lean;
  const dx=endX-x,dz=sign*run*(long?1:.544+tip*.208);
  const end=[endX,tip+(long?.16:.512)*lift,v+dz];
  const bowHeight=lift*(long?.416:.321);
  if(long&&t.bed){
   // The longest leaves retain an extra bend. This side opens into
   // the gap between trunks, bringing the tips down into the grass.
   let p=foot;
   for(let j=1;j<=3;j++){
    const f=j/3,bow=4*f*(1-f);
    const pt=[limit(x+dx*f+(hand*arc*.35-wind*.53)*bow,low,high),
     foot[1]+(end[1]-foot[1])*f+bowHeight*bow,v+dz*f];
    frond(d,p,pt,j+5,8,j===1?42:14);
    p=pt;
   }
   continue;
  }
  const knuckle=[limit(x+dx*.57+hand*arc*.375-wind*.41,low,high),
    foot[1]*.43+end[1]*.57+bowHeight,v+dz*.57];
  frond(d,foot,knuckle,7,8,long?42:14);
  frond(d,knuckle,end,8,8,long?14:58);
  // The narrow young spears rise behind the flower stalk, leaning
  // across the older leaves towards the lee side of the plant.
  const bladeX=limit(x+dx*(.39+tip*.41)-wind,low,high);
  const bladeZ=v+sign*(long?-.178*Math.abs(v-z):run*.389);
  const bladeY=stem+lift*(long?1.027:1.256)+.082*hand;
  frond(d,foot,[bladeX,bladeY,bladeZ],8,8,58);
 }
 // Three-dimensional sprays fill the gaps between the fan ribs. A
 // darker outward-growing skirt tucks under the fresh upper leaves.
 const phase=random()*tau,n=t.x<54&&z>-39&&z<12?3:2;
 for(let j=0;j<n;j++){
  const a=phase+(tau/n)*j,r=.17+.14*random();
  const u=limit(x+cos(a)*r-.046*j,low+.24,high-.24);
  const w=v+sign*limit(.225+sin(a)*r,-.029,Math.abs(limitZ-v)-.293);
  const height=vigor*(.715+.345*j+.104*sin(a)+.081*random());
  const leaf=d(u-.24,.025+.137*j,w-.246,u+.24,height,w+.246,j===0?42:(random()<.62?14:58));
  leaf[8]=.028;
  const bearing=Math.round(sign*a*5.093)&30;
  leaf[10]=2048+bearing+32*(j===0?5:7)+256*(j===0?1:2);
 }
 if(random()<.46){
  const h=rise*.75+.225;
  d(x-.016,stem,v-.016,x+.016,h,v+.016,8);
  d(x-.087,h,v-.052,x+.087,h+.055,v+.052,random()<.75?38:23);
  d(x-.018,h+.055,v-.038,x+.044,h+.113,v+.038,39);
 }
}
function duneGarden(s,plantings){
 // In every band the paths cut right through the planting. The sand
 // access by the pier, the two trolley platforms, bike rentals and
 // the lit signs keep their full width even in the closest drifts.
 promenade(s);
 for(const [line,lo,hi] of [[52,51.35,53.1],[60,59,60.91],[68,67.42,69.68]]){
  const row=plantings.filter(t=>t.coast&&Math.abs(t.x-line)<1);
  const d=pen(0,.15,0);
  let count=0;
  for(let i=0;i<row.length;i++){
   const t=row[i],z=t.z,random=sequence(t.seed^0x4763289);
   let high=hi,min=-165.55,max=145.55;
   if(line===52&&(Math.abs(z+16.5)<6.4||Math.abs(z-83)<6.4))high=52.59;
   if(line===60&&Math.abs(z-25)<5)high=60.429;
   for(const a of access){
    if(a<z)min=Math.max(min,a+2.16);
    else max=Math.min(max,a-2.16);
   }
   if(i)min=Math.max(min,(row[i-1].z+z)/2+.055);
   if(i+1<row.length)max=Math.min(max,(row[i+1].z+z)/2-.055);
   duneHead(d,t,-1,min,lo,high,random);
   duneHead(d,t,1,max,lo,high,random);
   // Four trees leave space for all eight roots and flower spikes
   // in one page, even where every plant is in bloom.
   if(++count===4||i===row.length-1||row[i+1].z-z>11.7){
    d.send(s,'tree',null,0,-1,{tag:'Ocean Drive sea grapes'});
    count=0;
   }
  }
 }
}

export function palms(s){
 const plantings=[],random=sequence(0xb15ca73);
 function place(x,z,h,coast=false,wall=0,bed=false){
  // Mature specimens flank the traffic masts, with the lowest tips
  // high enough to clear the cross-street signals and overhead lights.
  if(x===18.04&&(z===-13.5||z===24.2)||x===-34.44&&z< -91&&z> -92||
     x===37.01&&z===65.75||x>51&&x<53&&z> -36&&z< -34)h=Math.max(10.48,h);
  const wind=wall?-wall*(1.21+.74*random()):-.46-1.36*random()+.82*random();
  const side=(random()-.5)*2.7,seed=Math.floor(random()*0x7fffffff);
  plantings.push({x:snap(x),z:snap(z),h:snap(h),coast,wall,bed,wind,side,seed});
 }
 // Three mixed-age bands, opening onto the nine boardwalks. The
 // palms nearest the beach grow in pairs with a lower, leaning crown.
 for(const [line,pace,start] of [[51.98,7.7,-160],[59.94,8.52,-163],[68.08,7.35,-161]]){
  for(let at=start;at<144;at+=pace*(.88+.24*random())){
   const z=at+1.23*(random()-.5);
   if(z> -82&&z< -49||access.some(k=>Math.abs(z-k)<3.25))continue;
   const x=line+.41*(random()-.5);
   place(x,z,6.74+random()*4.36,true,0,random()<.42);
   if(line>66&&at<139&&random()<.37&&!access.some(k=>Math.abs(z+3.02-k)<2.73)
     &&(z< -85.5||z> -49))place(x+.21,z+3.02,4.96+random()*1.29,true);
  }
 }
 // Sight lines down the hotel side of Ocean Drive pass between these
 // trees. Leave the porte-cocheres and all four crossings clear.
 for(const z of [-155,-130,-76.48,-13,6.77,44.35,65.75,81.72,102.91,124.12,143.22]){
  // An open arrival court frames Solana. Its taller twin casts shade
  // over the cycle lane and the shorter one faces the crosswalk.
  const h=6.83+random()*3.41;
  if(z===6.77)place(36.26,8.89,h,true,-1);
  else if(z===-13)place(51.82,-7.67,h,true,1);
  else place(37.01,z,h,true,-1);
 }
 // Collins, the canal and the quieter gardens behind the hotels.
 for(const z of [-156,-132,-124,-109,-91.6,-72.67,-50.88,-34.3,-13.5,7.4,24.2,44.1,65.8,82.9,103,123.3,143.1]){
  place(18.04,z,6.03+random()*3.59,false,1);
  place(-34.44,z===-109?-107.97:z+.253,6.73+random()*3.39,false,-1);
 }
 for(const z of [-155,-129,-90.75,-72,-51.4,-32,-14,5.85,26.1,44.64,63,83.5,104,124.36,143])
  place(-52.69,z,6.1+random()*3.15,false,1);
 for(const c of keys){
  for(const [dx,z] of [[-13.6,-216],[-11.94,-211],[-12.24,-200.8],[12.45,-215.8],[13.71,-203.1]])
   place(c===59&&dx<0?50.95:c+dx,z+random()-.5,5.61+random()*4.4,false,Math.sign(-dx),random()<.54);
 }
 // West of the channels, preserve long unplanted sightlines at the
 // film studios and through the working container yard.
 for(const z of [-119,-102,-94,-72.5,-51,-35,-13.5,7,24.7,47,65.3,102,119])
  place(-116.58,z,6.57+random()*3.38,false,1);
 for(const z of [-156,-137,-118,-96,-77,-53,-33,-14,4.1,29,45,61,85,105,123.7,140]){
  place(-243.29,z,6.24+random()*4.27,false,0,random()<.55);
  place(-190.76,z===-53?-56.45:z+.56,6.13+random()*3.41,false,1);
 }
 // Cull and animate adjacent trees together rather than pairing a
 // crown in the Keys with a distant one across the bay.
 plantings.sort((a,b)=>Math.floor(a.x/14)-Math.floor(b.x/14)||a.z-b.z);
 for(const t of plantings){
  palm(s,t);
  if(t.bed&&!t.coast)groundCover(s,t);
 }
 duneGarden(s,plantings);
}
