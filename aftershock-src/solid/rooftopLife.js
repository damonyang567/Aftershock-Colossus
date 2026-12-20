// Draw after the four district builders. The existing diaphragm is both
// the finished floor and the bottom bearing of each rooftop structure.
import {pen,stock,gauges,cylinder} from './kit.js';
import {merge,S} from './runs.js';
import {hash} from './matter.js';
import {sine,cosine} from './scalar.js';
import {cistern} from './reservoir.js';
import {slateProfile} from './slate.js';
import {venetianBlinds} from './windowKit.js';
import {raised} from './signmaker.js';

function station(s,f,seat,bay,x,z,side=0){
 const slab=f.nodes.find(n=>n.kind==='slab'&&n.seat===seat&&n.bay===bay);
 const y=slab.bounds[4]*S,d=pen(x,y,z,side);
 // Preserve the host's fitted bearings, including on a prebuilt site
 // where the deck reactions have already been computed once.
 f.fitted=true;f.dirty=true;
 function send(kind,tag,up=0){
  return s.add(kind,stock(gauges(d.take(),kind)),f,seat+up,{bay,tag});
 }
 return {s,f,seat,bay,x,y,z,side,d,send};
}

// A pitched sheet or an angle iron is a stack of cuttable sections.
// Fit only uninterrupted courses. Each end rectangle goes through the
// same quarter-turn and grid snap as the adjacent straight stock.
function profiles(p){
 const {s,f,seat,bay,x,y,z,side}=p,d=pen(x,y,z,side);
 const runs=[],bands=[];
 function edge(h,[l,b,r,t]){
  const a=d(l,h,b,r,h+S,t,11);
  return [a[0],a[1],a[2],a[3],a[5]];
 }
 function band(bottom,top,foot,head,n,m,fraction){
  const low=edge(bottom,foot),high=edge(top,head),first=runs.length;
  d.take();
  const at=(k,t)=>Math.round(low[k]+(high[k]-low[k])*t+1e-8);
  for(let i=0;i<n;i++){
   const t=(i+.5)/n;
   const a=[at(0,t),at(1,i/n),at(2,t),at(3,t),at(1,(i+1)/n),at(4,t),m];
   a[8]=fraction;runs.push(a);
  }
  bands.push({first,end:runs.length,low:low.map(v=>v*S),high:high.map(v=>v*S)});
 }
 function send(kind,tag,up=0){
  const part=s.add(kind,runs,f,seat+up,{bay,tag});
  part.stock=true;part.surface=slateProfile(part,{bands});
 }
 return {band,send};
}

// Use real sockets at both ends, including the full footprint of the
// shoe. Only the narrow shaft contributes to the post's throat.
function upright(p,x,z,r,h,m,shoe,strength,tag){
 const {s,f,seat,bay,d}=p;
 d(x-r-.075,0,z-r-.075,x+r+.075,.075,z+r+.075,shoe)[8]=.24;
 d(x-r-.025,.075,z-r-.025,x+r+.025,.1875,z+r+.025,shoe)[8]=.18;
 const shaft=d(x-r,.1875,z-r,x+r,h,z+r,m);
 if(m===11||m===35)shaft[8]=.16;
 d.send(s,'post',f,seat,bay,{strength,tag});
}

// The front and back diagonals pass each other on opposite faces of
// the gussets. Their webs actually meet the plates at both ends.
function cross(p,span,base,top,z,turn=false){
 const {d}=p,web=profiles(p);
 const rect=(a,b,c,e)=>turn?[b,a,e,c]:[a,b,c,e];
 for(const end of [-span,span]){
  const [a,b,c,e]=rect(end-.1,z,end+.1,z+.075);
  for(const h of [base,top-.15]){
   d(a,h,b,c,h+.15,e,11)[8]=.19;
   const face=z<0?z-.025:z+.075;
   const [u,v,U,V]=rect(end-.025,face,end+.025,face+.025);
   d(u,h+.05,v,U,h+.1,V,54);
  }
 }
 for(let i=0;i<2;i++){
  const q=z+i*.0375;
  const ends=u=>rect(u-.0625,q,u+.0625,q+.0375);
  const a=i?span:-span;
  web.band(base+.15,top-.15,ends(a),ends(-a),Math.ceil(2*span/.0875),11,.16);
 }
 web.send('trim','Riveted steel cross braces');
}

function trestle(p,h,strength){
 const {d,send}=p;
 for(const x of [-.875,.875])for(const z of [-.875,.875])
  upright(p,x,z,.075,h,11,30,strength,'Water tower bearing');
 for(const turn of [false,true])for(const z of [-1.025,.95])cross(p,.825,.2625,h-.075,z,turn);
 send('trim','Trestle gussets and rivets');
 // Open grillage. The flanges butt against all four post heads. Keep
 // the bottom of the vessel exposed between the two rolled channels.
 for(const z of [-.875,.875]){
  for(const b of [h,h+.2])d(-1.1625,b,z-.125,1.1625,b+.025,z+.125,11)[8]=.48;
  d(-1.1625,h+.025,z-.025,1.1625,h+.2,z+.025,30)[8]=.22;
 }
 for(const x of [-.875,0,.875])d(x-.075,h+.05,-.85,x+.075,h+.2,.85,11)[8]=.13;
 send('beam','Water tower grillage',1);
}

// A spun zinc rain cap. Loft paired chords of an annulus towards the
// vent, leaving the underside hollow. The four hip seams close the
// corners without crossing the neighbouring sheets.
function rainCap(p,h){
 const {d,send}=p,cap=profiles(p),top=h+.65;
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const rect=(x,z,X,Z)=>[sx>0?x:-X,sz>0?z:-Z,sx>0?X:-x,sz>0?Z:-z];
  const hip=r=>(r-.175)*Math.SQRT1_2;
  for(let i=0;i<6;i++)for(const turn of [false,true]){
   function course(r){
    const w=hip(r),a=i*w/6,b=(i+1)*w/6,u=(a+b)/2;
    const l=i===5?w:Math.sqrt((r-.175)**2-u*u),v=Math.sqrt(r*r-u*u);
    return turn?rect(a,l,b,v):rect(l,a,v,b);
   }
   cap.band(h,top,course(1.45),course(.3),13,36,.019);
  }
  function seam(r){
   const a=hip(r),b=Math.sqrt(r*r-a*a);
   return rect(a,a,b,b);
  }
  cap.band(h,top,seam(1.45),seam(.3),13,43,.042);
 }
 cap.send('roof','Standing-seam tank bonnet',1);
 d(-.3,top,-.3,.3,top+.05,.3,36)[8]=.036;
 d(-.175,top+.05,-.175,.175,top+.25,.175,29)[8]=.035;
 for(const b of [.0625,.125,.1875])d(-.2125,top+b,-.2125,.2125,top+b+.025,.2125,54)[8]=.05;
 d(-.25,top+.25,-.25,.25,top+.3,.25,36)[8]=.035;
 send('trim','Tank vent and rain hood',1);
}

function tower(p,h,depth,strength){
 const {s,f,x,y,z,d,seat,bay,send}=p;
 trestle(p,h,strength);
 const base=h+.35,top=base+depth,r=1.2;
 // Cut the planks, vertical cedar staves and all six iron hoops on
 // common chords. The bands are closer at the high-pressure end.
 const hoop=[.075,.4,.8375,depth*.5-.075,depth-.9875,depth-.5125,depth-.125];
 const chord=(a,b)=>Math.sqrt(Math.max(0,a*a-b*b));
 for(let i=-36;i<36;i++){
  const a=i*.0375,b=a+.0375,v=(a+b)*.5;
  const inner=chord(r,v),outer=chord(1.3125,v),rim=chord(1.35,v);
  if(outer)d(-outer,base-.125,a,outer,base,b,8);
  for(const k of [-1,1]){
   const tone=hash(Math.floor(i/3),k,Math.round(x));
   if(outer)d(k<0?-outer:inner,base,a,k<0?-inner:outer,top,b,tone<.15?40:8);
   for(const u of hoop)d(k<0?-rim:outer,base+u,a,k<0?-outer:rim,base+u+.05,b,29)[8]=.112;
  }
 }
 const barrel=s.add('tank',merge(d.take()),f,seat+1,{bay,tag:'Hooped cedar cistern'});
 cistern(barrel,x,y+base,z,r,depth-.225);
 rainCap(p,top);
 // Galvanised side ladder with wall ties, handholds and brass
 // tension nuts. It hangs from the tank, clear of the roof below.
 for(const k of [-1,1]){
  const u=k*.2625;
  d(u-.025,.175,1.5125,u+.025,top+.35,1.5625,11);
  for(const b of [base-.1,base+.975,top-.275])d(u-.025,b,1.275,u+.025,b+.05,1.5125,11);
  d(u-.025,top+.3,1.225,u+.025,top+.35,1.5125,11);
 }
 for(let b=.325;b<top;b+=.3)d(-.2375,b,1.525,.2375,b+.0375,1.5625,54);
 for(const b of hoop){
  d(-.1,base+b-.0125,1.35,.1,base+b+.0625,1.3875,30);
  for(const u of [-.075,.05])d(u,base+b,1.3875,u+.025,base+b+.05,1.4125,55);
 }
 send('trim','Service ladder and hoop turnbuckles',1);
 // Feed and overflow risers, a flanged shutoff and red handwheel.
 for(const u of [-.275,.275]){
  d(u-.0625,0,-.6125,u+.0625,base-.125,-.4875,11)[8]=.141;
  for(const b of [0,.8,1.1125,h-.25])d(u-.1,b,-.65,u+.1,b+.0625,-.45,30)[8]=.19;
 }
 d(-.3,.925,-.825,-.25,.975,-.6125,55);
 d(-.45,.925,-.875,-.1,.975,-.825,32);
 for(const u of [-.45,-.15])d(u,.8,-.875,u+.05,1.1,-.825,32);
 for(const b of [.8,1.05])d(-.4,b,-.875,-.15,b+.05,-.825,32);
 send('trim','Tank supply and drain valve');
}

// Glass must remain in the transparent draw pass. Fit the continuous
// metal rafters separately, with the shoulders of each glass course
// inside its glazing bars. A lost pane leaves a real hole to the sky.
function greenhouseRoof(p){
 const {d,send}=p,ribs=profiles(p);
 for(const k of [-1,1]){
  const section=(x,a,b)=>[x-.05,k<0?-b:a,x+.05,k<0?-a:b];
  for(let i=0;i<=5;i++){
   const x=-2.6875+i*1.075;
   ribs.band(2.5,3.25,section(x,1.525,1.775),section(x,.025,.275),20,35,.065);
   if(i===5)break;
   for(let j=0;j<20;j++){
    const z=1.625-j*.075,b=2.5+j*.0375;
    d(x+.05,b,k*z-.0625,x+1.025,b+.0375,k*z+.0625,10)[8]=.146;
   }
   send('sash','Conservatory roof light',1);
  }
  // The triangular end light sits inside the end pair of rafters.
  const x=k*2.6875;
  for(let j=0;j<20;j++){
   const z=1.4875-j*.075,b=2.5+j*.0375;
   d(x-.0125,b,-z,x+.0125,b+.0375,z,10);
  }
  d(x-.05,2.5,-.0375,x-.0125,3.25,.0375,55);
  send('sash','Glazed gable fanlight',1);
 }
 ribs.send('roof','Enamelled greenhouse rafters',1);
 d(-2.8125,3.25,-.2875,2.8125,3.3,.2875,35)[8]=.07;
 d(-2.8375,3.3,-.1125,2.8375,3.375,.1125,24)[8]=.034;
 for(const k of [-1,1]){
  const x=k*2.6875;
  d(x-.0625,3.375,-.0625,x+.0625,3.5375,.0625,35)[8]=.1;
  cylinder(d,x,3.5375,0,.0875,.0875,55,6);
  d(x-.025,3.625,-.025,x+.025,3.7125,.025,55);
 }
 send('trim','Copper ridge and acorn finials',1);
}

function greenhouse(p){
 const {d,send}=p;
 for(const x of [-2.6875,2.6875])for(const z of [-1.65,1.65])
  upright(p,x,z,.05,2.375,35,29,.4e6,'Conservatory corner column');
 for(const k of [-1,1]){
  const z=k*1.65;
  d(-2.7625,2.375,z-.0875,2.7625,2.5,z+.0875,35)[8]=.115;
  d(-2.7625,2.4125,k*1.775-.0375,2.7625,2.475,k*1.775+.0375,24)[8]=.045;
  const x=k*2.6875;
  d(x-.075,2.375,-1.5625,x+.075,2.5,1.5625,35)[8]=.115;
 }
 send('beam','Greenhouse ring beam and copper gutters',1);
 greenhouseRoof(p);
 for(const k of [-1,1]){
  const z=1.65*k;
  d(-2.5625,0,z-.075,2.5625,.1875,z+.075,26);
  d(-2.6375,.1875,z-.0875,2.6375,.25,z+.0875,28);
  for(const b of [.25,1.9,2.325])d(-2.6375,b,z-.05,2.6375,b+.05,z+.05,35)[8]=.13;
  for(let i=0;i<5;i++){
   const a=-2.6375+i*1.075,b=a+.975;
   if(i<4)d(b,.3,z-.05,b+.1,2.325,z+.05,35)[8]=.09;
   d(a,.3,z-.0125,b,1.9,z+.0125,10);
   d(a,1.95,z-.0125,b,2.325,z+.0125,10);
   // A pair of partially drawn shades over the southern seed trays.
   if(k>0&&(i===1||i===3)){
    d(a,1.9,1.525,b,1.9375,1.6,55);
    venetianBlinds(d,a,.975,b,1.9,1.6,.075,{lift:i===1?.36:.65,tilt:-.58},41,46);
   }
  }
  send('sash','Conservatory lights and sun blinds');
  // The two open doors align with the full aisle. No runner or sill
  // crosses it. The lower rails stop at the corner column shoes.
  const x=2.6875*k;
  for(const side of [-1,1]){
   const a=side>0?.8375:-1.6,b=side>0?1.6:-.8375;
   d(x-.05,0,side*.8-.0375,x+.05,2.375,side*.8+.0375,35)[8]=.12;
   d(x-.05,0,a+(side<0?.075:0),x+.05,.1875,b-(side>0?.075:0),35)[8]=.08;
   d(x-.05,.1875,a,x+.05,.2625,b,35)[8]=.1;
   d(x-.0375,.9,a,x+.0375,.9625,b,35)[8]=.117;
   d(x-.0125,.2625,a,x+.0125,.9,b,10);
   d(x-.0125,.9625,a,x+.0125,2.375,b,10);
   d(x+k*.0875-.0375,.925,side*.8-.025,x+k*.0875+.0375,1.1625,side*.8+.025,55);
  }
  send('sash','Open garden entrance');
  pottingTable(p,k);
 }
}

function blossom(d,x,h,z,m){
 d(x-.025,h,z-.025,x+.025,h+.05,z+.025,23)[8]=.04;
 for(const k of [-1,1]){
  d(x+k*.05-.025,h,z-.025,x+k*.05+.025,h+.0375,z+.025,m)[8]=.07;
  d(x-.025,h,z+k*.05-.025,x+.025,h+.0375,z+k*.05+.025,m)[8]=.07;
 }
}

function pottingTable(p,k){
 const {d,send}=p,z=k*1.15;
 for(const x of [-1.95,0,1.95])for(const a of [z-.25,z+.25]){
  d(x-.0375,0,a-.0375,x+.0375,.8125,a+.0375,11)[8]=.135;
  d(x-.0625,0,a-.0625,x+.0625,.05,a+.0625,29)[8]=.24;
 }
 for(const a of [z-.2625,z+.2625]){
  d(-2.15,.7125,a-.025,2.15,.8125,a+.025,8);
  d(-2.1125,.2,a-.025,2.1125,.25,a+.025,8);
 }
 for(const x of [-1.95,0,1.95])d(x-.0375,.7375,z-.225,x+.0375,.8125,z+.225,8);
 for(let i=0;i<5;i++){
  const a=z-.325+.1375*i;
  d(-2.1625,.8125,a,2.1625,.8625,a+.125,9);
 }
 d(-2.125,.25,z-.2875,2.125,.275,z+.2875,36)[8]=.072;
 // A tray of spare terracotta pots and two stacks of seed packets.
 for(const x of [-1.375,-.95])for(let j=0;j<3;j++){
  cylinder(d,x,.275+j*.075,z,.135+.0125*j,.075,13,7,.0875);
 }
 for(const x of [.35,.8125])for(let j=0;j<3;j++)
  d(x,.275+j*.075,z-.1625,x+.35,.35+j*.075,z+.175,j===1?60:57);
 send('furniture','Slatted potting table');
 for(let j=-3;j<=3;j++){
  const x=j*.6,v=z+(j%2)*.0875,style=(j+3+(k>0?1:0))%3;
  const size=[.15,.2,.175][style],b=.8625,top=b+size+.075;
  cylinder(d,x,b,v,size-.0375,size,13,8);
  cylinder(d,x,b+size,v,size,.075,style===1?35:26,10);
  cylinder(d,x,top,v,size-.0375,.025,2,8);
  const h=top+[.2625,.6,.4][style]+hash(j,k,63)*.1125;
  // Put the nursery marker on the aisle side, in front of the leaves.
  const u=x+.025,w=v-k*(size-.025);
  d(u,top,w-.0125,u+.025,top+.1375,w+.0125,41);
  d(u-.05,top+.1375,w-.0125,u+.075,top+.2,w+.0125,57);
  d(u-.0375,top+.1625,w-k*.025-.0125,u+.0625,top+.175,w-k*.025+.0125,35)[8]=.03;
  d(x-.0125,top+.025,v-.0125,x+.0125,h,v+.0125,15);
  // Each volume seeds ten sprays. Grow directly off the stem so a
  // blade or plant tag doesn't split a whole crown into tiny sprays.
  for(let i=0;i<4;i++){
   const step=(h-top-.025)/4,a=top+.025+step*i;
   const r=size*(i===3?.775:1.15),q=x+(i%2?-.0375:.0375);
   const m=[14,42,58][(j+i+3)%3],l=v-(k>0?size-.05:r),t=v+(k<0?size-.05:r);
   d(q-r,a,l,x-.0125,a+step,t,m);
   d(x+.0125,a,l,q+r,a+step,t,m);
  }
  if(style!==1)blossom(d,x,h,v,style?38:39);
  send('prop','Labelled nursery pot');
 }
}

// Two signs read from different approaches to the elevated. The back
// is open, with raked stays, a pair of angle-iron diagonals, a narrow
// maintenance walk and a conduit up to each of the three floodlights.
function billboard(p,cinema){
 const {d,send}=p,w=cinema?1.9:2.2,stay=profiles(p);
 for(const x of [-1.55,1.55]){
  d(x-.15,0,-1.225,x+.15,.1,.075,30)[8]=.092;
  d(x-.0625,.1,-.1,x+.0625,3.4,0,11);
  const leg=z=>[x-.05,z,x+.05,z+.125];
  stay.band(.1,3.25,leg(-1.1625),leg(-.3125),13,11,.125);
  for(const b of [.15,1.675,3.25]){
   d(x-.1125,b,-.1,x+.1125,b+.125,0,30)[8]=.18;
   for(const u of [-.0875,.0625])d(x+u,b+.05,-.125,x+u+.025,b+.075,-.1,54);
  }
 }
 stay.send('trim','Billboard kickers');
 cross(p,1.5,.1875,1.55,-.175);
 for(const b of [1.6375,2.4625,3.25])d(-w+.1,b,b===3.25?-.3375:-.2,w-.1,b+.1,-.1,11);
 for(let i=-2;i<=2;i++){
  const x=i*(w-.15)*.5;
  d(x-.0375,1.575,-.1,x+.0375,3.4,0,30)[8]=.14;
  d(x-.0375,1.35,-.1,x+.0375,1.575,.3875,11);
 }
 for(let i=0;i<4;i++)d(-w,1.575,.0625+i*.1,w,1.6125,.1375+i*.1,54);
 send('trim','Steel lattice billboard and catwalk');
 // Folded enamel face and zinc return. The letters are cut from
 // their own outlines, so the artwork can be shot off the backing.
 d(-w,1.6125,0,w,3.45,.0625,cinema?33:32)[8]=.036;
 for(const b of [1.6125,3.3875])d(-w,b,.0625,w,b+.0625,.1375,54);
 for(const x of [-w,w-.0625])d(x,1.675,.0625,x+.0625,3.3875,.1375,54);
 for(const b of [1.8,3.2375])d(.15-w,b,.0625,w-.15,b+.025,.0875,cinema?55:39);
 const type=(text,x,b,h,m,tracking)=>{
  for(const letter of raised(d,text,x,b,.0625,h,tracking))
   for(const a of letter.stock){a[6]=m;a[8]=.14;}
 };
 if(cinema){
  type('LUNA',.4125,2.325,.7125,41,.12);
  // Crescent with a pierced centre, not a second blue disc.
  for(let i=-14;i<14;i++){
   const y=i*.025,v=y+.0125,a=Math.sqrt(.35**2-v*v);
   const r=.3275**2-(v-.075)**2,b=r>0?Math.min(a,.1625-Math.sqrt(r)):a;
   if(b> -a)d(-1.3625-a,2.6875+y,.0625,-1.3625+b,2.7125+y,.1,18);
  }
  for(const [x,y] of [[-1.2125,2.7375],[-1.0875,2.95],[-1.575,3.1125]]){
   d(x-.0125,y-.0625,.0625,x+.0125,y+.0625,.1,18);
   d(x-.05,y-.0125,.0625,x+.05,y+.0125,.1,18);
  }
 }else{
  type('RIVET',0,2.2875,.8,41,.105);
  for(const k of [-1,1])for(let j=0;j<3;j++){
   const a=1.65+j*.075,x=k*(a+2)*.5;
   d(x-(2-a)/2,2.55+j*.125,.0625,x+(2-a)/2,2.6125+j*.125,.1,23);
  }
 }
 type(cinema?'CINEMA':'WORK WEAR',0,1.95,.1875,cinema?18:39,.37);
 for(const k of [-1,1]){
  const x=k*(w-.5125);
  d(x-.2875,2.025,.0625,x+.2875,2.0625,.1,cinema?55:39);
 }
 send('fixture',cinema?'LUNA cinema billboard':'RIVET workwear billboard');
 for(const x of [-1.425,0,1.425]){
  d(x-.0375,3.35,-.15,x+.0375,3.7375,-.1,11);
  d(x-.0375,3.7375,-.15,x+.0375,3.7875,.4625,11);
  d(x-.15,3.6625,.3,x+.15,3.7375,.5375,29);
  d(x-.2,3.6,.2625,x+.2,3.6625,.575,36);
  d(x-.15,3.575,.2875,x+.15,3.6,.55,18);
  send('fixture','Hooded billboard floodlight');
 }
}

// Two rows of festoons just outboard of the rafter tails. Follow the
// sag with a continuous one-cell flex, including each change in slope.
function festoon(p,k){
 const {d,send}=p,z=k*1.55;
 for(const x of [-1.625,1.625]){
  d(x-.05,2.55,k*1.4125-.125,x+.05,2.625,k*1.4125+.125,29);
  d(x-.025,2.55,z-.025,x+.025,2.975,z+.025,11);
  d(x-.05,2.975,z-.05,x+.05,3.0375,z+.05,55);
 }
 const wire=i=>2.4875+.375*((i-13)/13)**2;
 for(let i=0;i<26;i++){
  const x=(i-13)*.125,a=wire(i),b=wire(i+1);
  d(x,Math.min(a,b),z-.0125,x+.125,Math.max(a,b)+.0125,z+.0125,37)[8]=.19;
  if(i%3!==1)continue;
  const u=x+.0625,h=Math.min(a,b);
  d(u-.0125,h-.0625,z-.0125,u+.0125,h,z+.0125,37);
  d(u-.025,h-.1125,z-.025,u+.025,h-.0625,z+.025,55);
  d(u-.0375,h-.2,z-.0375,u+.0375,h-.1125,z+.0375,18);
  d(u-.05,h-.175,z-.025,u+.05,h-.1375,z+.025,18);
  d(u-.025,h-.2125,z-.025,u+.025,h-.2,z+.025,18);
 }
 send('fixture','String-light posts and Edison bulbs',1);
}

function supper(p,cloth){
 const {d,send}=p;
 for(const x of [-.825,.825]){
  for(const z of [-.325,.325])d(x-.05,0,z-.05,x+.05,.75,z+.05,40);
  d(x-.05,.15,-.275,x+.05,.25,.275,40);
  d(x-.0625,.65,-.45,x+.0625,.75,.45,8);
 }
 d(-.775,.15,-.0375,.775,.25,.0375,8);
 for(let j=0;j<5;j++)d(-1.125,.75,-.4625+j*.1875,1.125,.8,-.2875+j*.1875,9);
 d(-.1875,.8,-.475,.1875,.8125,.475,cloth);
 for(const k of [-1,1])d(-.1875,.5,k*.475-.0125,.1875,.8,k*.475+.0125,cloth);
 send('furniture','Oak supper table with linen runner');
 for(const k of [-1,1]){
  const z=k*.825;
  for(const x of [-.7875,.7875]){
   d(x-.05,0,z-.1875,x+.05,.425,z+.1875,29)[8]=.09;
   d(x-.0375,.425,z+.1875*k-.0375,x+.0375,.925,z+.1875*k+.0375,40);
  }
  for(let i=0;i<3;i++)d(-1.025,.425,z-.2125+i*.1375,1.025,.475,z-.0875+i*.1375,8);
  for(const y of [.625,.8125])d(-1.025,y,z+.1875*k-.025,1.025,y+.1125,z+.1875*k+.025,9);
  for(const x of [-.5125,.5125]){
   d(x-.425,.475,z-.15,x+.425,.55,z+.15,cloth);
   for(const u of [-.375,.3375])d(x+u,.55,z-.15,x+u+.0375,.5625,z+.15,39);
  }
  send('furniture','Cushioned dining bench');
  for(const x of [-.6125,.6125]){
   const v=k*.25;
   cylinder(d,x,.8,v,.1375,.025,34,10);
   cylinder(d,x,.825,v,.15,.0125,34,10,.1125);
   d(x-.075,.825,v-.0375,x+.075,.8375,v+.0375,39);
   for(const u of [-.2,.175])d(x+u,.8,v-.1,x+u+.025,.8125,v+.1,54);
   cylinder(d,x+.2625*k,.8,k*.1,.05,.125,10,6);
   send('furniture','Porcelain place setting and glass');
  }
 }
 // A bottle, a brass hurricane lantern and a pool of warm filament.
 cylinder(d,0,.8125,-.25,.0625,.2,35,8);
 cylinder(d,0,1.0125,-.25,.0375,.0875,35,6);
 d(-.0625,.8625,-.325,.0625,.975,-.3125,57);
 d(-.1125,.8125,.0375,.1125,.8625,.2625,55);
 for(const x of [-.1,.075])for(const z of [.05,.225])d(x,.8625,z,x+.025,1.125,z+.025,29);
 d(-.05,.8625,.1,.05,1.025,.2,18);
 d(-.125,1.125,.025,.125,1.1625,.275,55);
 d(-.0625,1.1625,.0875,.0625,1.2125,.2125,29);
 send('furniture','Table lantern and bottle');
}

function pergola(p,cloth){
 const {d,send}=p,knees=profiles(p);
 for(const x of [-1.625,1.625])for(const z of [-1.2,1.2])
  upright(p,x,z,.075,2.4875,8,29,.128e6,'Cedar pergola post');
 for(const z of [-1.2,1.2]){
  d(-1.925,2.4875,z-.0875,1.925,2.6875,z+.0875,8);
  for(const k of [-1,1]){
   const cheek=x=>[x*k-.075,z-.05,x*k+.075,z+.05];
   knees.band(2.0375,2.4875,cheek(1.475),cheek(1.025),6,8,1);
   d(1.4875*k-.0625,2,z-.0625,1.4875*k+.0625,2.0375,z+.0625,40);
  }
 }
 send('beam','Pergola girders and corbels',1);
 knees.send('trim','Mortised knee braces',1);
 for(let j=-4;j<=4;j++){
  const x=j*.425;
  d(x-.05,2.6875,-1.4375,x+.05,2.825,1.4375,9);
  for(const k of [-1,1])d(x-.05,2.75,k*1.4625-.025,x+.05,2.825,k*1.4625+.025,9);
 }
 for(let j=-3;j<=3;j++)d(-1.875,2.825,j*.4-.0375,1.875,2.8875,j*.4+.0375,8);
 send('roof','Open cedar pergola',1);
 for(const k of [-1,1])festoon(p,k);
 supper(p,cloth);
}

// A sheltered floral screen on the other side of the chimney. The
// trough is hollow above the soil and the lattice is open between vines.
function terraceGarden(p,flower){
 const {d,send}=p;
 for(const x of [-1,0,1])d(x-.075,0,-.275,x+.075,.0875,.275,40);
 d(-1.25,.0875,-.275,1.25,.15,.275,8);
 d(-1.2,.15,-.225,1.2,.375,.225,2);
 for(const k of [-1,1]){
  const x=1.225*k,z=.25*k;
  d(x-.025,.15,-.225,x+.025,.45,.225,8);
  for(let i=0;i<3;i++)d(-1.25,.15+i*.1,z-.025,1.25,.25+i*.1,z+.025,i===1?9:8);
  d(-1.275,.45,z-.0375,1.275,.4875,z+.0375,40);
  d(x-.0375,.45,-.2125,x+.0375,.4875,.2125,40);
 }
 for(let i=-4;i<=4;i++){
  const x=i*.2875;
  d(x-.025,.4875,-.275,x+.025,1.675,-.225,35)[8]=.096;
 }
 for(let i=0;i<5;i++)d(-1.2,.6125+i*.25,-.225,1.2,.65+i*.25,-.2,9);
 for(let i=-5;i<=5;i++){
  const x=i*.2125,n=2+Math.floor(hash(i,flower,53)*6);
  for(let j=0;j<n;j++){
   const h=.375+j*.1875,u=x+.05*sine(j+i);
   d(u-.0875,h,-.1875,u+.0875,h+.1875,.0375,j%3?42:14);
  }
  const y=.375+n*.1875;
  blossom(d,x,y,-.05,i%3?flower:39);
  d(x-.0875,.375,.0625,x+.0875,.575,.2125,58);
 }
 send('prop','Cedar planter and flowering trellis');
}

// A black shroud, swept impeller, brushed rim and wire guard. The hub
// and blades are down inside the collar, visible between the wires.
function fan(d,x,phase){
 cylinder(d,x,1.125,0,.45,.0375,56,24);
 cylinder(d,x,1.1625,0,.45,.125,54,24,.3875);
 cylinder(d,x,1.1625,0,.0875,.1,11,8);
 for(let j=0;j<5;j++)for(let i=0;i<6;i++){
  const a=phase+j*Math.PI*.4+i*.106,r=.0875+i*.045;
  const u=x+r*cosine(a),v=r*sine(a),w=.0375+i*.005;
  d(u-w,1.1875,v-w,u+w,1.2125,v+w,36);
 }
 for(let i=-4;i<=4;i++){
  const z=i*.0875,r=Math.sqrt(.43**2-z*z);
  d(x-r,1.2875,z-.0125,x+r,1.3125,z+.0125,29)[8]=.085;
 }
 for(const u of [-.175,.175])d(x+u-.0125,1.3125,-.375,x+u+.0125,1.325,.375,54);
}

function chiller(p,n,duct=0){
 const {d,send}=p,w=n*.5125;
 // Two isolation skids under each end, and a separate removable coil
 // module per fan. No common solid box behind the individual modules.
 for(let j=0;j<n;j++){
  const a=j*1.025-w,b=a+1.025,x=a+.5125;
  for(const u of [a+.1375,b-.1375]){
   for(const z of [-.3875,.3875])d(u-.1,0,z-.1125,u+.1,.0875,z+.1125,37);
   d(u-.075,.0875,-.55,u+.075,.2,.55,11)[8]=.115;
  }
  d(a,.2,-.5125,b,.275,.5125,36)[8]=.054;
  d(a+.025,.275,-.4625,b-.025,1.075,.4625,29)[8]=.016;
  for(const u of [a,b-.05])d(u,.275,-.5125,u+.05,1.075,.5125,54)[8]=.065;
  for(const k of [-1,1]){
   for(let i=0;i<11;i++){
    const h=.3125+i*.0625,z=k*.4875;
    d(a+.05,h,z-.025,b-.05,h+.025,z+.025,36)[8]=.048;
   }
   d(x-.025,.275,k*.525-.0125,x+.025,1.075,k*.525+.0125,54)[8]=.064;
  }
  d(a,1.075,-.5625,b,1.125,.5625,54)[8]=.058;
  fan(d,x,.61*j+p.x);
  send('prop','Air-cooled chiller and axial fan');
 }
 // Weatherproof disconnect, lockout handle, pilot and two return
 // lines with copper unions. The risers end flush against the roof.
 d(w,.3,-.45,w+.3875,1.075,.45,36)[8]=.046;
 d(w+.025,.3625,.45,w+.3625,1.025,.475,54)[8]=.1;
 d(w+.0875,.7875,.475,w+.3,.95,.4875,23);
 for(let i=0;i<3;i++)d(w+.125+.0375*i,.8125+.0375*i,.4875,w+.2625-.0375*i,.85+.0375*i,.5,56);
 d(w+.0875,.5,.475,w+.2125,.675,.5125,29);
 d(w+.125,.525,.5125,w+.175,.7375,.55,32);
 d(w+.275,.55,.475,w+.325,.6,.5125,53);
 for(const k of [-1,1]){
  const z=k*.2375,h=.7+k*.15;
  d(w+.3875,h-.05,z-.05,w+.65,h+.05,z+.05,24)[8]=.091;
  d(w+.55,0,z-.05,w+.65,h-.05,z+.05,37)[8]=.33;
  for(const b of [0,h-.15])d(w+.5125,b,z-.0875,w+.6875,b+.075,z+.0875,54)[8]=.14;
 }
 send('prop','Chiller disconnect and return lines');
 // Both brownstone returns cross the middle pier into the narrow
 // roof bay. Keep their load and fracture grouping on that side.
 if(duct)returnHood(station(p.s,p.f,p.seat,1,p.x,p.z,p.side),w,duct);
}

// A folded return duct runs to a louvred intake on the two lower
// service roofs. The independent intake and cowling can peel away.
function returnHood(p,w,length){
 const {d,send}=p,x=-w-length,top=profiles(p);
 d(x-.625,0,-.525,x+.625,.125,.525,43)[8]=.28;
 d(x-.525,.125,-.425,x+.525,.825,.425,36)[8]=.021;
 d(x+.525,.3125,-.3125,-w,.7375,.3125,36)[8]=.023;
 for(const u of [x+.6,(x+.525-w)/2,-w-.1]){
  d(u-.0375,.2875,-.3375,u+.0375,.7625,.3375,54)[8]=.065;
  d(u-.05,0,-.325,u+.05,.2875,.325,11)[8]=.067;
 }
 d(x-.575,.825,-.475,x+.575,.8875,.475,54)[8]=.08;
 d(x-.5,.8875,-.4,x+.5,1.3875,.3875,29)[8]=.016;
 for(const k of [-1,1]){
  d(x+k*.525-.025,.8875,-.4375,x+k*.525+.025,1.3875,.4375,36)[8]=.047;
  for(let i=0;i<6;i++){
   const h=.925+i*.075;
   d(x-.5,h,k*.4125-.0375,x+.5,h+.025,k*.4125+.0375,54)[8]=.062;
  }
 }
 d(x-.6375,1.3875,-.55,x+.6375,1.4375,.55,11)[8]=.053;
 send('prop','Galvanised return duct and intake');
 top.band(1.4375,1.6,[x-.6375,-.55,x+.6375,.55],[x-.45,-.3625,x+.45,.3625],5,36,.029);
 top.send('trim','Pressed zinc rain cowl');
}

export function rooftopLife(s){
 const frames=new Map(s.frames.map(f=>[f.name,f]));
 // The two long roofs have working stair exits. Leave both landings
 // open and face the service ladders towards the next mechanical bay.
 const east=frames.get('East Arcade'),west=frames.get('West Lofts');
 if(east){
  tower(station(s,east,4,0,44.975,-24.15,1),2.65,3.05,4.2e6);
  billboard(station(s,east,4,4,44.125,-16.95,3),true);
 }
 if(west){
  tower(station(s,west,4,2,-53.375,-34.9,1),2.3,2.725,3.8e6);
  billboard(station(s,west,4,0,-60.75,-32.675),false);
  chiller(station(s,west,4,4,-46.15,-33.1875,2),2);
 }
 const civic=frames.get('Meridian Civic Library');
 if(civic)greenhouse(station(s,civic,3,3,58.125,29.9));
 // The masonry stacks are handed in pairs. Use the wide bay on
 // the garden side of each stack, never bridge two party walls.
 const first=frames.get('South Brownstone 12'),last=frames.get('South Brownstone 18');
 if(first){
  pergola(station(s,first,3,0,-22.325,67.05),38);
  terraceGarden(station(s,first,3,1,-26.675,69.025),38);
 }
 if(last){
  pergola(station(s,last,3,0,.825,67.05,2),60);
  terraceGarden(station(s,last,3,1,5.25,69.025),23);
 }
 const middle=frames.get('South Brownstone 14'),next=frames.get('South Brownstone 16');
 if(middle)chiller(station(s,middle,3,0,-13.675,65.725),3,2.425);
 if(next)chiller(station(s,next,3,0,-7.975,65.9,2),2,2.825);
}
