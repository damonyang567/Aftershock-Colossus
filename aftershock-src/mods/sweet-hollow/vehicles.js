// Sweet Hollow. Like solid/coach, the nose is local +X and the driver's
// side is -Z. Dimensions are in metres, measured from the tyre contact.
import {works,register} from '../../solid/coach.js';
import {pen,stock,letters} from '../../solid/kit.js';
import {mass,merge,S} from '../../solid/runs.js';
import {coachShapes,coachGroup,fascias,projectors,seatStations,cabLights,cabStation} from './coachwork.js';

const hands=[-1,1];
const round=v=>Math.round(v*80)*S;
const sq=v=>v*v;
const flank=(d,k)=>(a,b,l,c,t,h,...options)=>d(a,b,k<0?-h:l,c,t,k<0?-l:h,...options);

// Hood/A and back/C locate the bottom and top of the two screens.
// The utility bodies have their own cab, rather than a capped passenger car.
const suv={name:'Midnight blue family SUV',plate:'H218',spokes:7,clad:true,step:true,sunroof:true,paint:33,w:.975,L:2.425,r:.3625,front:1.475,rear:-1.45,
 floor:.425,belt:1.0375,cap:1.65,hood:1.2,A:.55,back:-2.2375,C:-1.9,rails:true};
const sedan={name:'Silver sedan',plate:'K711',trunk:true,paint:54,w:.9125,L:2.35,r:.325,front:1.4125,rear:-1.3875,
 floor:.325,belt:.8875,cap:1.35,hood:1.1125,A:.4,back:-1.6125,C:-.9};
const pickup={name:'Red pickup',plate:'T416',spokes:6,clad:true,step:true,bed:true,paint:32,w:1,L:2.65,r:.3875,front:1.6875,rear:-1.5875,
 floor:.475,belt:1.1125,cap:1.75,hood:1.3625,A:.8125,back:-.575,C:-.475};
const wagon={name:'White station wagon',plate:'J105',tower:true,paint:34,w:.9375,L:2.4125,r:.3375,front:1.45,rear:-1.4125,
 floor:.35,belt:.9375,cap:1.45,hood:1.1375,A:.4125,back:-2.25,C:-1.925,rails:true};
const van={name:'Post delivery van',plate:'P124',clad:true,cargo:true,paint:34,w:1.0125,L:2.675,r:.375,front:1.7125,rear:-1.65,
 floor:.4625,belt:1.125,cap:1.9875,hood:1.9625,A:1.325,back:.0375,C:.0375};

// Same 16-word die as solid/pressings. Only the sheets which actually
// follow the die get a finish key. Rim heights are world Y in panePoint.
// This keeps the reflections, wipers and heater traces on the cut glass.
function coach(s,c,x,y,z,side){
 const {w,L,front,rear,belt,cap,A,C,back,hood}=c;
 const table=s.finishes??=[],slot=table.length/16;
 const form=slot<32?2048+32*slot:0;
 if(form){
  table.push(x,z,...[[1,0],[0,-1],[-1,0],[0,1]][side],w,L,-L,cap+.075+y,front,rear,A,C,belt+y,cap+y,back,hood);
  const specs=s.coachSpecs??=new Float32Array(32*4);
  const {top,low}=fascias(c);
  specs.set([y,c.r,top-low,c.floor],slot*4);
 }
 const draw=works(x,y,z,side),runs=[];
 function d(a,b,l,h,t,f,m,g,finish){
  const q=draw(a,b,l,h,t,f,m,g);
  if(!q)return;
  if(finish&&form)q[10]=form+finish;
  runs.push(q);
  return q;
 }
 // Settle all three merge directions before the fitter records the
 // stock. Otherwise recompressing a bullet hole in a window can also
 // join two untouched rim strips and invalidate a perfectly good wheel.
 d.take=()=>{
  let list=stock(runs),count;
  do{count=list.length;list=merge(list);}while(list.length<count);
  return list;
 };
 d.pt=draw.pt;d.bundle=draw.bundle;d.weigh=draw.weigh;
 return d;
}

// Separate rubber, rolled alloy bead, recessed rotor and driven spindle.
// Sample the high-curvature shoulders more closely than the flat sidewall.
function wheel(d,c,x,k,group){
 const {r,w}=c,p=flank(d,k),rim=round(r*.59),face=w-.025;
 const tyre=[],metal=[],fleet=c===van,bright=c===suv?36:54;
 d.bundle(group);
 const ring=(a,b,z,u,t,Z,m)=>metal.push(p(x+a,b,face+z,x+u,t,face+Z,m,0,m===29?0:28));
 const bands=[0,.0125,.025,.05,.0875,r-rim,r-rim+.025,r-rim+.05,r-.1,r-.05,r];
 for(let i=1;i<bands.length;i++){
  const lo=bands[i-1],hi=bands[i],dy=r-(lo+hi)*.5;
  const v=round(Math.sqrt(r*r-dy*dy)),h=round(Math.sqrt(Math.max(0,rim*rim-dy*dy)));
  const shoulder=i===1?.025:i<4?.0125:0;
  for(const up of [false,true]){
   const b=up?2*r-hi:lo,t=up?2*r-lo:hi;
   const tread=(a,u)=>tyre.push(p(x+a,b,face-.225+shoulder,x+u,t,face-shoulder,37,0,12));
   // Flat loaded tread at the real bearing height. Both the foot and
   // the bulge above it belong to this wheel, including after release.
   if(i===1&&!up){const foot=round(r*Math.sin(Math.PI/16));tread(-foot,foot);continue;}
   if(!h){tread(-v,v);continue;}
   tread(-v,-h);tread(h,v);
   const inner=h-.025;
   ring(-h,b,-.1675,-inner,t,0,bright);
   ring(inner,b,-.1675,h,t,0,bright);
   ring(-inner,b,-.125,inner,t,-.05,fleet?36:11);
  }
 }
 // Cast split spokes on the large wheels, punched vents on the van.
 const n=fleet?8:c.spokes||5;
 for(let j=0;j<n;j++){
  const angle=2*Math.PI*(j+.25)/n,dx=Math.cos(angle),dy=Math.sin(angle);
  for(const q of fleet?[.69]:[.36,.61,.82]){
   const u=dx*rim*q,v=r+dy*rim*q,a=fleet?.03:q<.5?.043:.032;
   ring(u-a,v-a,-.05,u+a,v+a,fleet?-.0375:-.0125,fleet?56:bright);
  }
 }
 ring(-.0625,r-.0625,-.05,.0625,r+.0625,.0125,54);
 ring(-.032,r-.032,.0125,.032,r+.032,.025,56);
 ring(-.055,r-.055,-.3625,.055,r+.055,-.125,29);
 d.weigh(tyre,r*37);d.weigh(metal,r*(fleet?74:57));
 d.bundle(0);
}

function runningGear(d,c){
 const {w,L,r,front,rear,floor,hood}=c;
 let id=0;
 for(const x of [rear,front])for(const k of hands)wheel(d,c,x,k,++id);
 const heavy=c===van||c===pickup||c===suv;
 for(const k of hands){
  const p=flank(d,k);
  p(-L+.15,floor-.138,.3875,L-.15,floor-.05,.5125,11,heavy?189:105);
  p(rear+r+.06,floor-.1,w-.29,front-r-.06,floor,w-.075,11,38);
  for(const u of [front,rear]){
   p(u-.0625,r-.055,.475,u+.0625,r+.055,w-.35,29,117);
   p(u-r-.05,floor-.08,w-.3,u+r+.05,2*r+.0625,w-.275,37,4,21);
   p(u-r-.05,2*r+.0625,w-.3,u+r+.05,2*r+.0875,w-.0625,37,4,21);
  }
 }
 d(-L+.125,floor-.05,-w+.3,L-.125,floor,w-.3,11,heavy?44:36);
 for(const a of [rear+.49,.0625,front-.49]){
  d(a-.064,floor-.143,-.3875,a+.064,floor-.05,.3875,11,heavy?156:103);
 }
 // Bell housing and gearbox meet the engine through the firewall.
 d(hood-.55,floor,-.19,hood-.025,floor+.19,.19,29,heavy?498:320);
 d(rear-.2125,floor-.181,-.2,rear+.2125,floor-.05,.2,29,320);
 d(rear+.2125,floor-.13,-.05,front,floor-.05,.05,11,60);
 d(-L+.1125,floor-.181,.35,-L+.65,floor-.095,.52,36,21);
 d(-L-.025,floor-.144,.39,-L+.113,floor-.081,.469,54,17,26);
 d(-L-.0375,floor-.131,.406,-L-.025,floor-.094,.456,56,0,26);
 // Real fuel and cast engine stock remain exposed when a wing is lost.
 d(rear-.325,floor,-.36,rear+.3125,floor+.1375,.36,17,103);
 const start=hood+.05,end=L-.2625;
 d(start,floor,-.3625,end,floor+.304,.3625,29,heavy?504:320);
 d(start+.04,floor+.304,-.324,end-.04,floor+.3875,.324,36,43);
 for(const k of hands){
  const p=flank(d,k);
  p(start+.025,floor+.04,.3625,end-.025,floor+.265,.478,11,60);
  p(start+.056,floor+.3875,.11,end-.063,floor+.424,.146,11);
 }
 d(hood-.025,floor,-w+.3,hood+.05,c.belt-.0375,w-.3,11,17);
 for(const k of hands)flank(d,k)(hood-.025,2*r+.0875,w-.3,hood+.05,c.belt-.0375,w-.125,11,17);
}

// The rolled arch has a true air gap to the tyre. Each lip follows the
// same station as its fender, with a black wheelhouse behind the wheel.
function coachSides(d,c,k){
 const {w,L,paint:m,r,front,rear,floor,belt,hood,back}=c;
 const p=flank(d,k),low=floor-.0875,R=r+.05,top=2*r+.0875;
 const utility=c.bed||c.cargo,clad=c.clad,lip=clad?56:m;
 const cl=clad?37:36;
 const left=rear+R,right=front-R;
 p(left,low,w-.1125,right,top,w,m,19,1);
 p(left,low-.0375,w-.1125,right,low+.0375,w+.0125,cl,11,1);
 if(c.step){
  p(left+.05,low-.075,w-.025,right-.05,low-.0375,w+.1,54,21,1);
  p(left+.1,low-.0375,w+.0125,right-.1,low-.0125,w+.086,37,0,1);
 }
 for(const sign of hands){
  const axle=sign<0?rear:front,corner=sign*(L-.325);
  const edge=axle+sign*R;
  p(Math.min(edge,corner),low,w-.125,Math.max(edge,corner),top,w,m,16,1);
  // Equal angles put the closest courses at the crown. The return
  // widens on the last few so the arch moulding is continuous.
  for(let j=0;j<9;j++){
   const a=j*Math.PI/18,b=j?r+round(R*Math.sin(a)):low;
   const t=r+round(R*Math.sin(a+Math.PI/18));
   const dx=round(R*Math.cos(a+Math.PI/36));
   const outer=round(Math.sqrt(sq(R+.05)-sq(Math.max(0,b-r))));
   for(const hand of hands){
    const u=axle+hand*dx,v=axle+hand*R;
    p(Math.min(u,v),b,w-.125,Math.max(u,v),t,w,m,14,1);
    const e=axle+hand*outer;
    p(Math.min(u,e),b,w,Math.max(u,e),t,w+.025,lip,6,21);
   }
  }
  p(axle-R,r+R,w-.125,axle+R,top,w,m,14,1);
  p(axle-.19,r+R,w,axle+.19,top,w+.025,lip,8,21);
  for(const [a,e,sh] of [[.325,.2125,.025],[.2125,.1375,.075]]){
   p(sign<0?-L+e:L-a,low+.05,w-.2,sign<0?-L+a:L-e,belt-.125,w-sh,m,17,sign>0?6:24);
  }
  if(clad)p(axle-R-.031,low-.131,w-.232,axle-R,low+.074,w,37,0,1);
 }
 // Return across the crown of the arch and fold the belt inward. The
 // pickup's outer quarter continues up around the open load box.
 p(-L+.325,top,w-.125,L-.325,belt-.1125,w,m,18,1);
 p(-L+.325,Math.max(top,belt-.1125),w-.125,L-.325,belt-.05,w-.0125,m,17,1);
 p(back,belt-.05,w-.16,hood,belt,w-.05,m,14,1);
 p(back,belt,w-.146,hood,belt+.025,w-.058,clad?56:54,6,1);
 p(left+.041,low+.1375,w,right-.041,low+.175,w+.0125,clad?56:54,5,1);
 const post=c===van?.21:c===pickup?.15625:-.16;
 for(const u of utility?[back+.115,post,hood-.15]:[-.9875,post,.9875]){
  const lower=Math.abs(u)>1.04?top:low+.05;
  p(u-.007,lower,w,u+.007,belt-.1125,w+.0125,56,3,1);
 }
 for(const u of utility?[post+.0875]:[post+.075,-.9125]){
  const y=belt-.1625;
  p(u-.019,y-.027,w,u+.181,y+.039,w+.0125,56,4,1);
  p(u,y,w+.0125,u+.1625,y+.0375,w+.05,clad?36:54,7,1);
 }
 const a=hood-.238;
 p(a-.048,belt+.0125,w-.15,a+.042,belt+.089,w+.075,56,11,26);
 p(a-.072,belt+.064,w+.017,a+.037,belt+.186,w+.218,56,7,26);
 p(a-.062,belt+.087,w+.218,a+.018,belt+.162,w+.243,56,6,26);
 p(a-.085,belt+.087,w+.037,a-.072,belt+.164,w+.205,54,4,13);
 p(a+.037,belt+.079,w+.05,a+.064,belt+.152,w+.205,m,6,26);
 p(a+.037,belt+.152,w+.1,a+.049,belt+.168,w+.201,23,3,26);
}

function cabin(d,c){
 const {w,belt,cap,hood,back,A,C,paint:m}=c;
 const rows=Math.ceil((cap-belt)/.045);
 // Keep the chord seams at fixed lateral stations. Moving a joint by
 // a cell between two raked courses can leave a pinhole at the corner.
 const seam=round(.61*(w-.18));
 for(let j=0;j<rows;j++){
  const b=round(belt+(cap-belt)*j/rows),t=round(belt+(cap-belt)*(j+1)/rows);
  const q=((b+t)*.5-belt)/(cap-belt);
  const {z,u,v,post,last}=cabStation(c,q);
  // Three chords across each laminated screen. Their depth includes
  // the rake within the course, so even a grazing ray hits the pane.
  for(const sign of hands){
   if(sign<0&&c===van)continue;
   const x=sign>0?u:v,key=sign>0?17:16,h=(sign>0?hood-A:C-back)/rows*.5+.01875;
   d(x+.0125*sign-h,b,-seam,x+.0125*sign+h,t,seam,47,6,key);
   for(const k of hands)flank(d,k)(x-.0125*sign-h,b,seam,x-.0125*sign+h,t,z-.044,47,6,key);
  }
  for(const k of hands){
   const p=flank(d,k);
   p(u-.103,b,z-.044,u+.012,t,z+.044,m,10,19);
   p(v-.0125,b,z-.044,last,t,z+.044,m,10,20);
   if(c.tower&&q<.75){
    // The estate's tail lamps climb the outer posts of the liftgate.
    const lens=q<.14?22:q<.26?23:q>.59?52:32;
    p(v-.049,b,z-.036,v-.0125,t,z+.044,lens,5,11);
    p(v-.049,b,z+.044,v+.033,t,z+.071,lens,5,11);
   }
   // Slim fixed light over the luggage bay and a blacked-out B-post.
   const window=(l,h)=>{
    const trim=j===0||j===rows-1;
    const thick=trim?.03125:.013;
    p(l,b,z-thick,h,t,z+thick,trim?37:47,trim?6:10,18);
   };
   if(c===van)window(last,u-.103);
   else{
    window(post+.044,u-.103);
    p(post-.042,b,z-.033,post+.044,t,z+.033,56,10,18);
    if(c.rails){
     window(last,-1.222);p(-1.222,b,z-.026,-1.133,t,z+.026,56,9,18);
     window(-1.133,post-.042);
    }else window(last,post-.042);
   }
  }
 }
 // A pressed compound crown. Adjacent courses share at least one cell
 // at the hem. The edge gutters carry the raised longitudinal rails.
 const middle=(A+C)*.5,half=(A-C)*.5+.05,across=w-.2;
 const bands=[-1,-.89,-.73,-.5,.5,.73,.89,1];
 for(let i=1;i<bands.length;i++)for(let j=1;j<bands.length;j++){
  const a=bands[i-1],b=bands[i],l=bands[j-1],h=bands[j];
  const u=sq((a+b)*.5),v=sq((l+h)*.5);
  const dx=u*(.029+.038*u),dz=v*(.031+.04*v);
  const high=round(cap+.075-dx-dz+13.75*dx*dz);
  const width=across-.0625*u*u;
  if(c===suv&&a===-.5&&l===-.5){
   const start=middle-half*.5,end=middle+half*.5;
   d(start,high-.025,-width*.5,end,high,width*.5,47,14)[10]=6;
   for(const k of hands){
    const p=flank(d,k);
    p(start,high,width*.5-.025,end,high+.0125,width*.5,56,4);
   }
  }else d(middle+half*a,high-.025,width*l,middle+half*b,high,width*h,m,7,4);
 }
 // Transverse roof bows bond the central panel to both cant rails
 // beneath the crown. The interior lining carries a map light.
 for(const u of [middle-half*.28,middle+half*.28])
  d(u-.031,cap+.0125,-w+.29,u+.031,cap+.05,w-.29,m,6,4);
 if(c!==suv)d(middle-half*.45,cap+.0125,-across*.47,middle+half*.45,cap+.05,across*.47,46,2.5);
 else d(middle-.081,cap+.0125,-w+.29,middle+.081,cap+.05,w-.29,56,7,4);
 d(middle-.068,cap-.0125,-.123,middle+.068,cap+.0125,.123,37,6);
 d(middle-.05,cap-.025,-.094,middle+.05,cap-.0125,.094,34,4);
 for(const k of hands){
  const p=flank(d,k);
  p(C+.0375,cap-.0125,w-.31,A-.0375,cap+.0375,w-.225,m,8,4);
  if(!c.rails)continue;
  const rail=w-.413;
  for(const x of [C+.25,A-.325])p(x-.096,cap+.025,rail-.041,x+.096,cap+.125,rail+.041,56,7,22);
  p(C+.118,cap+.1125,rail-.03,A-.199,cap+.158,rail+.03,c===suv?54:11,11,22);
 }
 if(c===wagon)for(const x of [C+.325,A-.4])d(x-.0375,cap+.157,-.658,x+.0375,cap+.19,.658,56,7,4);
 if(c===pickup)for(const z of cabLights){
  d(A-.162,cap+.019,z-.036,A-.039,cap+.073,z+.036,56,6,10);
  d(A-.135,cap+.073,z-.03,A-.039,cap+.101,z+.03,23,4,10);
 }
 // Header, rear-view mirror and a high-mounted stop lamp.
 d(A-.105,cap-.025,-w+.27,A+.026,cap+.0125,w-.27,56,5,4);
 d(A-.1125,cap-.1,-.019,A-.075,cap-.025,.019,56);
 d(A-.144,cap-.136,-.12,A-.088,cap-.074,.12,56);
 d(A-.156,cap-.125,-.104,A-.144,cap-.086,.104,54,3);
 if(c!==van){
  d(C-.04,cap-.025,-w+.27,C+.1,cap+.0125,w-.27,56,5,4);
  d(C-.075,cap-.025,-.23,C-.04,cap+.006,.23,52,3);
 }
 if(c.rails){
  d(C-.154,cap+.006,-.639,C+.078,cap+.045,.639,m,9,4);
  d(C-.154,cap-.015,-.633,C-.075,cap+.006,.633,56,5,4);
  d(C-.167,cap-.015,-.228,C-.154,cap+.006,.228,52,4,4);
  d(back-.05,belt+.014,-.13,back+.01,belt+.081,-.061,56);
  d(back-.075,belt+.05,-.082,back-.05,belt+.075,.45,37);
 }
}

// Dash with a binnacle, glovebox, vents and centre display. The front
// seats have bolsters and separate restraints on polished steel posts.
function trimCabin(d,c){
 const {belt,hood,floor,back,w}=c;
 const work=c===van||c===pickup,upholstery=work?37:46;
 const {driver,bench}=seatStations(c),hip=floor+.089;
 const seat=(x,v)=>{
  d(x-.213,floor,v-.16,x+.191,hip,v+.16,11,19);
  d(x-.263,hip,v-.242,x+.237,hip+.118,v+.242,upholstery,21);
  for(const k of hands){
   d(x-.228,hip+.118,v+.195*k-.031,x+.168,hip+.175,v+.195*k+.031,upholstery,7);
   d(x-.314,belt+.112,v+.081*k-.011,x-.282,belt+.229,v+.081*k+.011,54);
  }
  const rise=(belt+.1375-hip-.118)/4;
  for(let j=0;j<4;j++)d(x-.265-.025*j,hip+.118+j*rise,v-.235,x-.16-.025*j,hip+.118+(j+1)*rise,v+.235,upholstery,16);
  d(x-.369,belt+.215,v-.134,x-.232,belt+.374,v+.134,upholstery,14,10);
 };
 for(const k of hands)seat(driver,.389*k);
 if(!work){
  const b=bench;
  d(b-.1,floor,-.66,b+.506,hip+.168,.66,46,24);
  d(b-.113,hip+.168,-.66,b+.012,belt+.13,.66,upholstery,24);
  for(const v of [-.4,0,.4]){
   d(b-.081,belt+.13,v-.052,b-.055,belt+.212,v+.052,54,7);
   d(b-.136,belt+.212,v-.119,b+.012,belt+.346,v+.119,upholstery,11,10);
  }
  d(back,floor+.145,-w+.3,b-.113,floor+.194,w-.3,46,6);
  if(c===sedan)d(back, belt-.05,-.732,b-.113,belt,.732,37,6);
 }else d(back,floor,-w+.1125,back+.056,belt,w-.1125,11,21);
 const dash=hood-.325,y=belt-.086;
 d(dash,floor+.19,-w+.3,hood-.025,belt-.019,w-.3,37,17);
 for(const k of hands)flank(d,k)(dash,2*c.r+.0875,w-.3,hood-.025,belt-.019,w-.125,37,17);
 d(dash-.061,y,-.592,dash+.119,belt+.031,-.211,56,8);
 d(dash-.074,y+.019,-.543,dash-.061,belt+.006,-.248,36,4);
 d(dash-.034,belt-.156,-.119,dash+.021,belt+.026,.119,56,7);
 d(dash-.046,belt-.129,-.098,dash-.034,belt+.006,.098,33,4);
 d(driver-.176,floor,-.1,dash,hip+.206,.1,37,13);
 d(driver+.256,hip+.206,-.033,driver+.321,hip+.325,.033,54,7);
 d(driver+.244,hip+.325,-.046,driver+.332,hip+.374,.046,56);
 const x=dash-.163;
 d(x-.021,y-.027,-.425,dash,y+.032,-.35,11);
 d(x-.037,y-.04,-.53,x+.018,y+.036,-.25,56);
 for(let j=0;j<16;j++){
  const a=j*Math.PI/8,u=.151*Math.sin(a),v=-.39+.151*Math.cos(a);
  d(x-.028+u*.36,y+u-.033,v-.033,x+.028+u*.36,y+u+.033,v+.033,37,5);
 }
}

// The hood drops into the lamp pockets. On the saloon the same rolled
// edge runs around the shorter rear deck, leaving a usable empty boot.
function lid(d,c,sign){
 const {w,paint:m,L,belt,back,hood}=c,front=sign>0;
 const start=front?hood:-back,end=L-.1375;
 const box=(a,b,l,u,t,h,...options)=>d(front?a:-u,b,l,front?u:-a,t,h,...options);
 if(!front&&c.rails){
  box(start-.075,belt-.125,-w+.121,end,belt,w-.121,m,12,3);
  return;
 }
 // Two-cell stock follows the engine's curved deck die. Shorter
 // stations at the leading edge keep the last courses joined as the
 // fall steepens. Separate quarter returns roll down into the wings.
 const n=front?13:8,key=front?2:3;
 const station=t=>start+(end-start)*t*(1.65-.65*t);
 for(let j=0;j<n;j++){
  const a=station(j/n),u=station((j+1)/n),q=((a+u)*.5-start)/(L-start);
  const top=round(belt+(front?.031-.058*q-.123*q*q:.098-.038*q-.065*sq(q*q)));
  const corner=Math.max(0,1-(L-(a+u)*.5)/.65);
  const edge=w-.094-.12*corner**3,outer=w-.041-.124*corner**3;
  box(a,top-.025,-w*.69,u,top,w*.69,m,8,key);
  for(const k of hands){
   const p=flank(box,k);
   p(a,top-.0375,w*.69,u,top-.0125,edge,m,8,key);
   p(a,Math.min(belt-.1,top-.1125),edge,u,top-.025,outer,m,9,key);
  }
 }
 const under=front?belt:belt+.075;
 box(start-.05,belt-.081,-w+.146,start+.106,under,w-.146,m,13,key);
 if(!front)box(end-.0625,belt-.0875,-w+.157,end,belt+.026,w-.157,m,11,key);
}

// Raised enamel letters on the actual plate. Reverse the whole baseline
// at the front so the same registration reads correctly at either end.
function number(d,c,x,y){
 const stamp=(a,b,l,u,t,h,m)=>x>0?d(l,b,-u,h,t,-a,m,2):d(-h,b,a,-l,t,u,m,2);
 letters(stamp,c.plate,0,y-.04375,Math.abs(x),.0125,56,1,.0125);
}

function nose(d,c){
 const {w,paint:m,L}=c,large=c.bed||c.cargo,sport=c.trunk;
 const f=L-.1375,{base,top,low:h,grille}=fascias(c);
 d(f-.106,base,-w+.125,f,top,w-.125,m,24,6);
 d(f-.25,base-.01,-w+.1125,f-.106,base+.146,w-.1125,11,83);
 // Deep shadow behind the horizontal blades, then the bright surround.
 d(f,h-.056,-grille,f+.0375,top-.0125,grille,56,11,9);
 d(f+.0375,top-.044,-grille,f+.08125,top-.0125,grille,54,7,9);
 d(f+.0375,h-.05,-grille+.043,f+.063,h-.021,grille-.043,54,7,9);
 if(c===suv||c===wagon){
  const posts=c===suv?3:6;
  for(let j=-posts;j<=posts;j++){
   const z=j*(grille-.057)/posts,p=c===suv?.022:.009;
   d(f+.0375,h-.021,z-p,f+.063,top-.044,z+p,c===suv?54:36,6,10);
  }
 }else{
  const bars=c===pickup?2:sport?4:3;
  for(let j=0;j<bars;j++){
   const y=h+j*(top-h-.05)/bars,a=grille-.046+.034*j/bars;
   d(f+.0375,y,-a,f+.063,y+(c===pickup?.056:.016),a,c===pickup?54:36,5,10);
  }
  if(c===pickup)d(f+.0375,h-.021,-.043,f+.063,top-.044,.043,54,8,10);
 }
 d(f+.0625,h+.0375,-.074,f+.08125,h+.114,.074,54,7,10);
 d(f+.08125,h+.05,-.051,f+.1,h+.101,.051,c===van?35:33,4);
 d(f+.1,h+.069,-.045,f+.1125,h+.083,.045,54,3);
 const bumper=h-.0625;
 d(f,base,-w+.106,f+.101,bumper,w-.106,large?56:m,22,5);
 d(f+.101,base+.041,-w+.157,f+.125,bumper-.033,w-.157,sport||c===pickup?54:c===wagon?34:56,9,5);
 d(f+.125,base+.066,-.47,f+.1375,bumper-.054,.47,29,6,5);
 d(f-.112,base-.046,-w+.194,f+.071,base,w-.194,37,9,5);
 if(c===suv)d(f+.071,base-.045,-.54,f+.105,base+.016,.54,36,13,10);
 const optics=projectors(c);
 for(const k of hands){
  const p=flank(d,k);
  p(f-.051,h,grille,f+.044,top-.013,w-.083,56,8,7);
  p(f+.044,h+.023,grille+.017,f+.056,top-.031,w-.109,36,6,7);
  // Twin recessed projector wells with a thin daytime-running blade.
  for(const {z:a,y,rx:u,ry:v} of optics){
   p(f+.056,y-v,a-u,f+.069,y+v,a+u,29,0,7);
   p(f+.069,y-v+.0125,a-u+.0125,f+.081,y+v-.0125,a+u-.0125,54,5,7);
   p(f+.081,y-v*.57,a-u*.47,f+.094,y+v*.57,a+u*.47,50,0,7);
  }
  p(f+.056,h+.0125,grille+.019,f+.081,h+.034,w-.142,50,4,7);
  p(f-.0125,h+.035,w-.114,f+.056,top-.04,w-.075,23,5,8);
  p(f-.156,h+.035,w-.075,f-.0125,top-.04,w-.042,23,6,8);
  p(f-.043,base,w-.113,f+.056,bumper,w-.061,m,12,5);
  p(f+.125,base+.072,w-.335,f+.1375,base+.145,w-.194,29,5,5);
  p(f+.1375,base+.084,w-.307,f+.15,base+.133,w-.213,large?54:50,5,5);
  if(c===pickup){
   p(f+.098,base-.0625,.469,f+.161,base+.067,.522,11,16);
   p(f+.161,base-.051,.444,f+.199,base+.017,.546,54,13);
  }
 }
 d(f+.1375,base+.026,-.174,f+.1625,base+.176,.174,56);
 d(f+.1625,base+.039,-.155,f+.175,base+.164,.155,22,3);
 number(d,c,f+.175,base+.101);
}

function tail(d,c){
 const {w,L,belt,floor,paint:m}=c,truck=c===pickup,fleet=c===van;
 const x=-L+.1375,base=floor-.055,h=base+.21;
 d(x,base,-w+.125,x+.1,belt-.05,w-.125,m,22,24);
 d(x,h-.125,-w+.126,x+.1875,h,w-.126,11,85);
 d(x-.125,base,-w+.11,x,h,w-.11,truck?54:fleet?56:m,21,25);
 d(x-.088,base-.056,-w+.15,x,base,w-.15,37,7,25);
 d(x-.144,base+.154,-w+.146,x-.125,h,w-.146,37,7,25);
 // Recess for the plate and its top light, plus a separate boot latch.
 const y=fleet?base+.095:h+.1175,X=fleet?x-.125:x;
 d(X-.025,y-.093,-.22,X,y+.091,.22,56,6);
 d(X-.0375,y-.0625,-.161,X-.025,y+.0625,.161,22,3);
 number(d,c,X-.0375,y);
 d(X-.05,y+.061,-.119,X-.025,y+.084,.119,36,4);
 if(!fleet){
  d(x-.031,belt-.118,-.156,x,belt-.05,.156,56,5);
  d(x-.056,belt-.094,-.104,x-.031,belt-.064,.104,54,4,10);
  d(x-.0125,belt-.15,-w+.37,x,belt-.125,w-.37,truck?56:54,5,10);
 }
 for(const k of hands){
  const p=flank(d,k),inside=w-(truck||fleet?.27:.409);
  const low=truck||fleet?h+.025:belt-.266,high=fleet?belt+.304:belt-.063;
  p(x-.024,low-.021,inside,x+.0125,high+.018,w-.094,56,6,11);
  p(x-.05,low,inside+.018,x-.024,high,w-.112,truck?56:32,5,11);
  p(x-.0625,low+.0125,inside+.031,x-.05,low+.05,w-.126,22,3,27);
  p(x-.0625,high-(truck?.089:.052),inside+.031,x-.05,high-.0125,w-.126,52,3,11);
  if(truck){
   p(x-.0625,low+.064,inside+.031,x-.05,high-.137,w-.126,32,3,11);
   p(x-.0625,high-.125,inside+.031,x-.05,high-.101,w-.126,23,3,11);
  }
  p(x-.05,low+.031,w-.113,x+.121,high,w-.074,32,5,11);
  p(x+.121,high-.094,w-.075,x+.1875,high-.014,w-.032,23,4,11);
  p(x-.106,base+.02,w-.116,x+.041,h,w-.06,truck?54:m,13,25);
  p(x-.1375,base+.031,w-.298,x-.125,base+.057,w-.176,32,4,25);
 }
}

// The pickup floor and the van's plywood deck detour around both
// suspension wells. Nothing from the floor is welded to a tyre.
function cargoFloor(d,c,a,b,y,depth,m,g){
 const {rear,w,r}=c,half=w-.3,R=r+.05;
 d(a,y-depth,-half,b,y,half,m,g);
 for(const k of hands){
  const p=flank(d,k);
  p(a,y-depth,half,rear-R,y,w-.125,m,g);
  p(rear+R,y-depth,half,b,y,w-.125,m,g);
 }
}

function loadBox(d){
 const {L,w,belt,back,floor,rear}=pickup;
 const a=-L+.2375,b=back-.125,y=floor+.175;
 // Black drop-in liner over a separate red bed pressing. Space above
 // the flutes is open down to the floor between the two wheel tubs.
 cargoFloor(d,pickup,a,b,y-.025,.044,32,18);
 cargoFloor(d,pickup,a,b,y,.025,37,5);
 for(let j=-5;j<=5;j++)d(a,y,j*.106-.023,b,y+.025,j*.106+.023,37,4);
 d(b,floor,-.93,back,belt,.93,32,18,10);
 d(b-.025,y,-.878,b,belt,.878,37,6);
 d(a,y,-.875,a+.025,belt-.025,.875,37,6);
 d(-L+.1375,belt-.05,-w+.094,a,belt,w-.094,32,14,10);
 d(-L+.15,belt,-w+.088,a,belt+.025,w-.088,56,7);
 for(const k of hands){
  const p=flank(d,k);
  p(a,y,.821,rear-.4375,belt,.875,37,7);
  p(rear+.4375,y,.821,b,belt,.875,37,7);
  p(rear-.4375,y+.225,.821,rear+.4375,belt,.875,37,7);
  p(a,belt-.05,.875,back,belt,w-.05,32,13,10);
  p(-L+.15,belt,.806,b,belt+.0375,w-.025,56,8);
  p(-L+.325,belt-.09,w-.05,back,belt-.05,w-.0125,32,11,10);
  p(rear-.4375,y,.6,rear+.4375,y+.15,.7,37,7);
  p(rear-.4375,y+.15,.6375,rear+.4375,y+.225,.7,37,7);
  p(rear-.4375,y+.225,.65,rear+.4375,y+.25,.821,37,7);
  for(const x of [a+.135,b-.225])p(x,belt+.0375,.855,x+.081,belt+.06,.951,54,6);
  p(back-.082,floor,w,back-.064,belt-.116,w+.0125,56,4);
 }
 // Receiver and tow ball below the chrome step bumper.
 d(-L-.105,.294,-.052,-L+.2375,.369,.052,11,37);
 d(-L-.087,.369,-.037,-L-.025,.43,.037,54,34);
}

function courier(d){
 const {w,L,belt,back,floor}=van,x=-L+.1375,deck=floor+.20625;
 cargoFloor(d,van,x+.1,back,deck,.061,8,24);
 d(back-.0625,deck,-.955,back,2.213,.955,34,14,10);
 d(x,belt-.05,-.93,x+.0625,2.225,.93,34,15,10);
 d(x-.031,belt-.05,-.016,x,2.225,.016,56,5);
 // Crown rolled over the cab. Keep both door leaves and the cargo
 // bay hollow, so breaking the rear reveals the taped parcels inside.
 for(const [a,b,h,t,width] of [[x,.5,2.225,2.288,.9875],[x+.038,.43,2.288,2.325,.935],[x+.1,.32,2.325,2.35,.8375]])
  d(a,h,-width,b,t,width,34,10,3);
 d(back,2.05,-.873,.54,2.113,.873,34,12,3);
 d(back,2.113,-.918,.476,2.225,.918,34,12,3);
 d(x-.021,2.145,-.163,x,2.196,.163,52);
 for(const k of hands){
  const p=flank(d,k);
  p(x,.8375,.925,back,belt,.9625,34,14,10);
  p(x,belt,.9125,back,2.225,w-.05,34,16,10);
  p(x+.041,2.005,w-.05,back,2.04,w-.0125,36,8);
  p(x,belt+.05,w-.05,back,1.269,w-.025,35,5,10);
  p(x,1.269,w-.05,back,1.301,w-.025,31,4,10);
  p(x-.026,1.25,.018,x,1.37,.92,35,5);
  p(x-.031,1.37,.018,x,1.401,.92,31,4);
  for(const y of [1.0625,1.938]){
   p(x-.0375,y,.772,x,y+.0625,.95,54);
   p(x-.059,y-.021,.891,x-.0375,y+.09,.932,11);
  }
  p(x-.05,1.082,.097,x,1.197,.152,56);
  p(x-.076,1.117,.116,x-.05,1.162,.296,54);
  p(x-.0375,2.107,.714,x,2.164,.846,32);
  p(-1.962,1.328,w-.05,-1.937,1.97,w-.031,36,4);
  p(-.203,1.317,w-.05,-.18,1.988,w-.031,36,4);
  p(-.33,1.456,w-.05,-.258,1.65,w-.021,56,5);
  p(-.316,1.493,w-.021,-.282,1.615,w,54,4);
  // Readable from either curb. The two-colour wing, like the lettering,
  // has no decal plane left hanging across a hole in the sliding door.
  const print=(a,b,l,h,t,f,m)=>p(k>0?a:-2.254-h,b,l,k>0?h:-2.254-a,t,f,m,3);
  letters(print,'POST',-.9375,1.536,w-.05,.039,35,1,.0125);
  for(let j=0;j<3;j++)print(-1.806-.044*j,1.549+.09*j,w-.05,-1.493-.044*j,1.604+.09*j,w-.032,j===2?31:35);
 }
 for(const [a,b,z,width,h,depth] of [[-2.325,deck,-.697,.671,.503,.569],[-2.293,deck,.114,.617,.321,.536],
  [-2.238,deck+.503,-.622,.444,.28,.436],[-1.225,deck,-.708,.732,.564,.833]]){
  d(a,b,z,a+width,b+h,z+depth,63,3);
  d(a,b+h,z+depth*.5-.035,a+width,b+h+.0125,z+depth*.5+.035,57,1);
  d(a-.0125,b+h-.137,z+.061,a,b+h-.044,z+.243,57,1);
 }
}

function park(s,c,x,y,z,side){
 const d=coach(s,c,x,y,z,side);
 runningGear(d,c);
 for(const k of hands)coachSides(d,c,k);
 cabin(d,c);trimCabin(d,c);
 lid(d,c,1);nose(d,c);tail(d,c);
 if(c===pickup)loadBox(d);
 else if(c===van)courier(d);
 else lid(d,c,-1);
 const n=register(s,d,side,c.name,c===van);
 n.coach={model:c,make:coachShapes,group:coachGroup};
}

// The two frames lean in opposite directions against a short Sheffield
// stand. Shear everything, including the rims and fork, about the contact
// line. The handlebar of one clears the saddle of the other.
function bicycle(s,x,y,z,side,stepThrough){
 const d=pen(x,y,z,side);
 const paint=stepThrough?31:35;
 function piece(a,b,u,t,depth,m,off=0){
  const lateral=round(off-.1625*(b+t)*.5);
  d(a,b,lateral-depth,u,t,lateral+depth,m);
 }
 function tube(a,b,u,t,r,m,offset=0){
  const dx=u-a,dy=t-b;
  const n=Math.max(1,Math.ceil(Math.min(Math.abs(dx),Math.abs(dy))/.03125),Math.ceil(Math.abs(dy)/.075));
  for(let j=0;j<n;j++){
   const l=a+dx*j/n,h=l+dx/n,v=b+dy*j/n,w=v+dy/n;
   const along=Math.abs(dx)>Math.abs(dy);
   const rx=along?0:r,ry=along?r:0;
   piece(Math.min(l,h)-rx,Math.min(v,w)-ry,Math.max(l,h)+rx,Math.max(v,w)+ry,r,m,offset);
  }
 }
 const r=.3375;
 for(const hub of [-.525,.525]){
  const bands=[0,.0125,.025,.0375,.05,.0625,.0875,.1125,.15,.1875,.225,.275,.3375];
  for(let i=1;i<bands.length;i++){
   const a=bands[i-1],b=bands[i],q=r-(a+b)*.5;
   const outer=round(Math.sqrt(r*r-q*q)),inner=round(Math.sqrt(Math.max(0,sq(r-.05)-q*q)));
   for(const up of [false,true]){
    const lo=up?2*r-b:a,hi=up?2*r-a:b;
    if(!inner)piece(hub-outer,lo,hub+outer,hi,.025,37);
    else for(const k of hands){
     const u=hub+k*inner,v=hub+k*outer,e=u+.0125*k;
     piece(Math.min(e,v),lo,Math.max(e,v),hi,.025,37);
     piece(Math.min(u,e),lo,Math.max(u,e),hi,.01875,54);
    }
   }
  }
  tube(hub-.29,r,hub+.29,r,.008,36);
  tube(hub,.05,hub,.625,.008,36);
  for(const k of hands)tube(hub-.21,r-.21*k,hub+.21,r+.21*k,.007,36);
  piece(hub-.035,r-.035,hub+.035,r+.035,.066,11);
  piece(hub+.15,r-.021,hub+.213,r+.021,.019,23);
 }
 // Chain stays, seat stays, seat tube, down tube and raked front fork.
 for(const offset of [-.056,.056]){
  tube(-.525,r,-.0875,.3,.014,paint,offset);
  tube(-.525,r,-.2125,.7375,.014,paint,offset);
  tube(.525,r,.382,.714,.014,54,offset);
 }
 tube(-.0875,.3,-.225,.7875,.022,paint);
 tube(-.0875,.3,.382,.714,.025,paint);
 tube(-.2125,stepThrough?.506:.744,.356,.8,.021,paint);
 tube(.382,.6875,.34,.8875,.028,paint);
 tube(.34,.8875,.325,.995,.01875,54);
 tube(-.225,.775,-.25,.903,.019,54);
 piece(-.373,.89,-.124,.932,.075,37);
 piece(-.357,.932,-.21,.956,.075,37);
 piece(-.386,.866,-.346,.899,.039,32);
 // Crank, opposing pedals, chain and a headlamp below the bar.
 piece(-.162,.229,-.019,.37,.027,11,.044);
 piece(-.134,.26,-.04,.343,.018,54,.077);
 tube(-.525,.361,-.0875,.361,.009,29,.065);
 tube(-.525,.311,-.0875,.25,.009,29,.065);
 for(const k of hands){
  tube(-.09,.3,-.09+.102*k,.3+.098*k,.013,54,k*.088);
  piece(-.144+.102*k,.282+.098*k,-.036+.102*k,.319+.098*k,.059,37,k*.138);
 }
 piece(.307,.975,.353,1.013,.265,54);
 for(const k of hands)piece(.287,.969,.357,1.028,.064,37,k*.242);
 piece(.353,.847,.431,.918,.04,56);
 piece(.431,.859,.45,.907,.034,22);
 if(stepThrough){
  tube(-.525,r,-.635,.718,.013,11,.056);
  piece(-.675,.713,-.27,.744,.094,11);
  piece(-.675,.667,-.633,.714,.073,32);
 }
 const runs=merge(stock(d.take()));
 // Tube walls and spoke wire are much thinner than a lattice cell.
 const gauge=(stepThrough?15.3:12.8)/runs.reduce((sum,a)=>sum+mass(a),0);
 for(const a of runs){a[7]=0;a[8]=gauge;}
 s.add('prop',runs,null,0,{tag:stepThrough?'Ochre step-through bicycle':'Green touring bicycle'});
}

function bikeStand(s){
 const d=pen(30.2,.175,-15.65);
 const steel=(a,g)=>{a[7]=0;a[8]=g;};
 for(const a of [-.35,.35]){
  steel(d(a-.0675,0,-.09375,a+.0675,.025,.09375,11),.29);
  steel(d(a-.025,.025,-.025,a+.025,.725,.025,36),.138);
 }
 steel(d(-.375,.725,-.025,.375,.775,.025,36),.138);
 d.send(s,'prop',null,0,-1,{tag:'Galvanised cycle stand'});
 bicycle(s,30.31,.175,-15.4375,0,false);
 bicycle(s,30.09,.175,-15.8875,2,true);
}

// A map may already have poured its driveway runs. In that case use the
// actual paving height and keep the tyre pair inside the chosen bay.
// With a bare Builder the default stations follow the four lot plans.
function driveway(s,c,ox,x,z,side,grade=.15){
 let score=Infinity,at=x;
 const paving=[];
 for(const n of s.nodes){
  const b=n.bounds;
  if(b[1]*S>.3||b[4]<0||b[2]*S>z||b[5]*S<z||b[0]*S>ox+12||b[3]*S<ox-12)continue;
  for(const a of n.peek()){
   if(a[6]!==4&&a[6]!==5&&a[6]!==21&&a[6]!==44)continue;
   const l=a[0]*S,h=a[3]*S,y=a[4]*S;
   if(y<0||y>.3)continue;
   paving.push([l,a[2]*S,h,a[5]*S,y]);
   if(h-l<2.7||h-l>9||a[2]*S>z-1.6||a[5]*S<z+1.6)continue;
   const center=(l+h)*.5,offset=Math.abs(center-ox);
   if(offset<2.7||offset>11)continue;
   const merit=Math.abs(center-x);
   if(merit>=score)continue;
   score=merit;grade=y;
   // Mirrored two-bay garages keep the same offset away from the entry.
   const lane=ox+Math.sign(center-ox)*Math.abs(x-ox);
   at=h-l<4.5?center:Math.min(h-1.55,Math.max(l+1.55,lane));
  }
 }
 // A thin finish slab may stop between the axles or be split by a
 // control joint. Check the actual patches on all four wheels. Move
 // along the driveway only as far as needed to find a level landing.
 at=round(at);
 const track=c.w-.1375,dir=side===3?1:-1;
 function level(center){
  let surface;
  for(const axle of [c.rear,c.front])for(const k of hands){
   const X=at+k*track,Z=center+dir*axle;
   let best=-Infinity;
   for(const [l,b,h,t,y] of paving){
    if(X-.09>=l&&X+.09<=h&&Z-.121>=b&&Z+.121<=t)best=Math.max(best,y);
   }
   if(!Number.isFinite(best)||surface!==undefined&&surface!==best)return;
   surface=best;
  }
  return surface;
 }
 if(paving.length)for(let j=0;j<=24;j++){
  const center=round(z+(j%2?-1:1)*Math.ceil(j/2)*.125),y=level(center);
  if(y!==undefined){z=center;grade=y;break;}
 }
 park(s,c,at,round(grade),z,side);
}

export function vehicles(s){
 driveway(s,suv,-26,-19.5,-11.25,3);
 driveway(s,sedan,26,33.4625,-11.35,1);
 driveway(s,pickup,26,35.65,11.875,1,.2);
 driveway(s,wagon,-26,-18.35,12.2625,3,.175);
 // Passenger side against the south curb, short of the turning circle.
 park(s,van,42.5,0,4.525,0);
 bikeStand(s);
}
