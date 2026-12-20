// Dies for the five parked bodies. Axles, sills and all the crowns use
// the same metre stations as the stock in vehicles.js. Only the fitter
// puts them on a driveway and rotates them into the street.
import {section,sheet,compact,wheel} from '../../solid/saloon.js';

const sides=[-1,1];
const sq=x=>x*x;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const both=half=>[...half.slice(1).reverse().map(x=>-x),...half];
const across=both([0,.4,.704,.78,.842,.912,.966,1]);
const archSegments=18;
const hem={rolled:true},lined={rolled:true,liner:true};
const corner=(c,dir=1)=>c.L-(dir<0&&(c.rails||c.cargo)?.211:.325);
export const cabLights=[-.493,-.104,0,.104,.493];
export function seatStations(c){
 return {driver:c.hood-(c.cargo?.838:.94),bench:c.trunk?-.936:-1.052};
}
// One rake for the cutting courses, window seals and rolled pillars.
// The transparent packet projects each pane onto this same waist.
export function cabStation(c,t){
 const fold=.048*sq(clamp((t-.849)/.151));
 const z=c.w-.096-t*(.12+.046*t);
 const u=mix(c.hood,c.A,t)+.051*t*(1-t)-fold;
 const v=c.cargo?c.back:mix(c.back,c.C,t)-.076*t*(1-t)+fold;
 const last=v+(c.cargo?.1:c.rails?.138:.21)+(c.C-c.back)*.05*(1-t);
 const post=c.cargo?.0875:c.bed?.1375:-.151-.049*t;
 return {z,u,v,last,post};
}
// Combining pressings here only joins their render packets. The underlying
// spans, so also the mass, damage and joints, remain separate.
function join(q,extra){
 const base=q.points.length;
 for(const p of extra.points)q.points.push(p);
 for(const [a,b,c,d,m,t] of extra.quads)q.quads.push([a+base,b+base,c+base,d+base,m,t]);
 return q;
}

// Indices into the fitter's 31-bit mask. Pairs start at the left,
// and wheel bundles run rear to front, matching runningGear(). The
// pickup's roof markers use its vacant rear headrest slot.
const part={hood:1,back:2,roof:3,side:4,wheel:6,bumper:10,valance:12,
 headlamp:14,tailLamp:16,mirror:18,post:20,jamb:22,rail:24,grille:26,
 exhaust:27,headrest:28,markers:29,sash:30};
// A demountable part gets a complete stock match of its own. In
// particular a puncture cannot unfit the adjacent arch, a broken
// mirror cannot remove the other one, and no pane is ever skinned.
export function coachGroup(a,c){
 if(a[6]===47)return 0;
 const tag=a[10]&31;
 if(tag===2||tag===3||tag===4)return part.hood+tag-2;
 if(tag===12||tag===28)return a[9]?part.wheel+a[9]-1:0;
 if(tag===5||tag===25)return part.bumper+(tag===25);
 if(tag===6||tag===24)return part.valance+(tag===24);
 if(tag===9)return part.grille;
 const x=(a[0]+a[3])/160-c.x,z=(a[2]+a[5])/160-c.z;
 const right=+(c.u*z-c.v*x>0);
 if(tag===1||tag===21)return part.side+right;
 if(tag===7||tag===8)return part.headlamp+right;
 if(tag===11||tag===27)return part.tailLamp+right;
 if(tag===26&&c.u*x+c.v*z<0)return part.exhaust;
 if(tag===13||tag===26)return part.mirror+right;
 if(tag===18)return part.sash+right;
 if(tag===19||tag===20)return (tag===19?part.post:part.jamb)+right;
 if(tag===22)return part.rail+right;
 if(tag===10){
  if(a[6]===37||a[6]===46)return part.headrest+(c.u*x+c.v*z<c.hood-1.6);
  if((a[6]===56||a[6]===23)&&a[1]/80>c.cap)return part.markers;
 }
 return 0;
}

// The edge of the hood is also the last point of each fender section.
// Allow more crown above the rear wheels of the three-box sedan. The
// load box and high-roof cargo bay have no deck over their contents.
function shoulder(c,x){
 const front=x>c.hood,deck=c.trunk&&x<c.back;
 const t=front?clamp((x-c.hood)/(corner(c)-c.hood)):deck?clamp((c.back-x)/(corner(c)+c.back)):0;
 return c.belt-.013+(front?-.117*t*t-.018*t:deck?.024*Math.sin(Math.PI*t)-.028*t:0);
}
const sideRise=(c,y)=>clamp((y-c.floor+.085)/(c.belt-c.floor+.072));
const sideTurn=(c,x)=>clamp((Math.abs(x)-c.L+.68)/.355);
function breadth(c,x,y){
 const rise=sideRise(c,y),turn=sideTurn(c,x);
 return c.w-.022*turn**3-.019*sq(2*rise-1)-.022*smooth((rise-.77)/.23)
  +.007*smooth(1-Math.abs(rise-.735)/.094);
}
function sidePanel(c,k){
 const {r,rear,front,floor}=c,lo=Math.min(r-.03,floor-.0875);
 const R=r+.05,D=R+.044,end=corner(c),aft=corner(c,-1),rows=[];
 // The bead turns back into the wheelhouse along four tracks. At
 // the toes it blends into the rocker, clear of the loaded sidewall.
 function column(at,angle){
  const arc=angle!==undefined,cos=arc?Math.cos(angle):0,sin=arc?Math.sin(angle):0;
  const x=at-D*cos,row=[],toe=.016*cos**8;
  function add(u,y,roll){row.push([u,y,k*(breadth(c,u,y)+roll)]);}
  for(const [f,roll] of [[0,.007],[.19,.023],[.65,.018],[1,0]]){
   const radius=mix(R,D,f);
   if(arc)add(at-radius*cos,r+radius*sin+toe*f,roll);
   else add(x,mix(lo,r+.016,f),-.008*(1-f));
  }
  const bottom=arc?r+D*sin+toe:r+.016,high=shoulder(c,x);
  // Keep the waist crease level across the doors. Lift the stations
  // over an arch only as the bead approaches the shoulder.
  const waist=c.belt-.013-.265*(c.belt-floor+.072);
  const crease=Math.max(mix(bottom,high,.45),Math.min(waist,mix(bottom,high,.73)));
  for(const y of [mix(bottom,crease,.55),crease,mix(crease,high,.52),high])add(x,y,0);
  rows.push(row);
 }
 function arch(x){
  for(let i=0;i<=archSegments;i++)column(x,Math.PI*i/archSegments);
 }
 for(const x of [-aft,-aft+.063,rear-D-.045])column(x);
 arch(rear);
 for(const x of [rear+D+.047,-.73,-.16,.61,front-D-.047])column(x);
 arch(front);
 for(const x of [front+D+.045,end-.063,end])column(x);
 const lip=(i,j)=>{
  const x=(rows[i][0][0]+rows[i+1][0][0])*.5;
  return j<3&&Math.abs(x-(x<0?rear:front))<R;
 };
 // The inner pressing can span alternate longitudinal stations. Keep
 // every outside point and both complete hems around the wheel wells.
 const tracks=rows[0].map((_,j)=>rows.map(row=>row[j]));
 const q=sheet(tracks,[0,0,-k*.091],(j,i)=>lip(i,j)?21:1,null,null,lined);
 if(c.clad)for(const face of q.quads)if(face[5]===21)face[4]=56;
 // Differentiate the cubic turn and use a single crown across the
 // doors and wings. Sampling the narrow bead at the uneven arch
 // stations would put a zigzag in the reflected horizon.
 for(const p of q.points){
  const x=p[0],y=p[1],a=x-(x<0?rear:front);
  if(k*p[5]<=0||y<r+.015||a*a+sq(y-r)<sq(D-.001))continue;
  const u=Math.sign(x)*.066/.355*sq(sideTurn(c,x));
  const v=.42*(sideRise(c,y)-.49);
  const s=127/Math.sqrt(u*u+v*v+1);
  p[3]=Math.round(u*s);p[4]=Math.round(v*s);p[5]=Math.round(k*s);
 }
 // A dark inner tub closes the view into the running gear. Stop short
 // of the rotating tread right round the arch, even at the loaded foot.
 for(const axle of [rear,front]){
  const well=section(),rim=[],inside=[];
  for(let i=0;i<=archSegments;i++){
   const angle=Math.PI*i/archSegments,x=axle-R*Math.cos(angle),y=r+R*Math.sin(angle);
   const p=[x,y,k*(breadth(c,x,y)+.007-.091)],b=[x,y,k*(c.w-.295)];
   const normal=[axle-x,r-y,0];
   rim.push([well.point(p,normal),well.point(b,normal)]);
   inside.push(well.point(b,[0,0,k]));
  }
  for(let i=0;i<archSegments;i++)well.face(...rim[i],rim[i+1][1],rim[i+1][0],37,10);
  const centre=well.point([axle,r,k*(c.w-.295)],[0,0,k]);
  for(let i=0;i<archSegments;i+=2)well.face(centre,inside[i],inside[i+1],inside[i+2],37,10);
  if(c.clad){
   const flap=[[lo-.128,.019,.151],[lo-.084,.009,.195],[r+.023,0,.215]].map(([y,d,w])=>
    [[-.034,-w],[-.01,-w],[0,-.044],[-.023,0]].map(([x,z])=>[axle-R+x-d,y,k*(c.w+z)]));
   join(well,loft(flap,1,1,10,37));
  }
  join(q,well);
 }
 // Carry the narrow brightwork beneath the side windows. Its inside
 // edge returns behind the seals and its outside follows the shoulder.
 const start=Math.max(c.back,-aft),sill=[start,mix(start,c.hood,.16),mix(start,c.hood,.5),c.hood-.18,c.hood];
 join(q,sheet(sill.map(x=>[[c.belt-.02,breadth(c,x,c.belt-.02)-.004],
  [c.belt+.002,c.w-.053],[c.belt+.017,c.w-.073],[c.belt+.022,c.w-.125]]
  .map(([y,z])=>[x,y,k*z])),[0,-.022,-k*.023],10,(i,j)=>j===1&&!c.clad?54:j?56:0,null,hem));
 const handles=c.cargo?[.2975]:c.bed?[.24375]:[-.085,-.9125];
 for(const x of handles){
  const grip=[[-.018,-.022,.53],[.018,.011,.95],[.131,.019,1],[.178,-.021,.6]].map(([u,d,h])=>
   ring(8,(a,b)=>[x+u,c.belt-.15+.023*h*a,k*(c.w+d+.028*b)]));
  join(q,loft(grip,0,1,10,(i,j)=>j>4?56:c.clad?36:54));
 }
 const left=rear+R,right=front-R;
 // The thin rubbing strip used to intersect the door between stations.
 // Turn its top edge towards the sky and tuck the ends into the wing.
 const moulding=[[left+.041,.48],[left+.076,1],[right-.076,1],[right-.041,.48]].map(([x,t])=>
  [[-.019,-.012],[-.013,.009],[.007,.013],[.018,.005],[.019,-.006],[.01,-.016]]
   .map(([h,d])=>[x,floor+.069+h*t,k*(c.w+d*t)]));
 join(q,loft(moulding,0,1,10,(i,j)=>j===1||j===2?c.clad?56:54:37));
 const rocker=[[left,.48],[left+.065,1],[right-.065,1],[right,.48]].map(([x,t])=>
  ring(8,(u,v)=>[x,floor-.0875+.038*u*t,k*(c.w-.052+.062*v*t)]));
 join(q,loft(rocker,0,1,10,(i,j)=>c.clad||j===2||j===3?37:36));
 if(c.step){
  const a=rear+R+.048,b=front-R-.048;
  const sill=[[a,.45],[a+.077,1],[b-.077,1],[b,.45]].map(([x,t])=>
   ring(8,(u,v)=>[x,c.floor-.133+.029*u,k*(c.w+.03+.073*t*v)]));
  join(q,loft(sill,0,1,10,(i,j)=>j<2||j>5?37:54));
 }
 return q;
}

function edgePoint(c,dir,v){
 const e=corner(c,dir),a=Math.abs(v),front=dir>0;
 const tip=shoulder(c,dir*e),width=breadth(c,dir*e,tip);
 const drop=front?.055:c.trunk?.058:.019;
 const y=tip+drop*(1-.32*a*a-.68*a**6);
 return [dir*(e+(c.L-.1375-e)*(1-.18*a*a-.82*a**8)),y,v*width];
}
function deck(c,dir){
 const front=dir>0;
 if(!front&&c.rails){
  // On the liftgates the glass is aft of the corner seam. Follow the
  // return in plan instead of folding a saloon boot back on itself.
  const rows=[0,.5,1].map(t=>across.map(v=>{
   const [x,y,z]=edgePoint(c,-1,v);
   return [x+.105*(1-t),mix(c.belt,y,t),z];
  }));
  return sheet(rows,[0,-.04,0],3,null,null,hem);
 }
 const start=front?c.hood-.055:c.back+.055;
 const rows=[0,.176,.425,.64,.8,.932,1].map(t=>across.map(v=>{
  const [tip,high,z]=edgePoint(c,dir,v),a=Math.abs(v);
  const x=mix(start,tip,t),y=shoulder(c,x),side=breadth(c,x,y);
  const fluting=.011*smooth(1-Math.abs(a-.78)/.086);
  const crown=(front?.044:c.trunk?.068:.013)*(1-a*a)+fluting;
  const rise=front?.028:c.trunk?.026:0;
  const taper=1-smooth((a-.84)/.16);
  const h=y+crown+rise*taper*Math.sin(Math.PI*t);
  return [x,mix(h,high,smooth((t-.8)/.2)),mix(v*side,z,smooth((t-.8)/.2))];
 }));
 return sheet(rows,[0,-.025,0],front?2:3,null,null,lined);
}

// Leave the panoramic glass in the transparent packet. Its four hems
// lie on the same rectangle as the breakable centre of the roof.
function roof(c){
 const {w,cap,A,C}=c,mid=(A+C)/2,half=(A-C)/2+.05;
 const u=both([0,.5,.73,.89,.97,1]),v=both([0,.5,.73,.89,1]);
 const rows=u.map(a=>v.map(b=>{
  const tip=smooth((Math.abs(a)-.5)*2);
  const width=w-.2-.055*tip*sq(a);
  const x=mid+a*half-.031*Math.sign(a)*tip*smooth((Math.abs(b)-.75)*4);
  const z=b*width,dx=.029*a*a+.038*a**4,dz=.031*b*b+.04*b**4;
  return [x,cap+.075-dx-dz+13.75*dx*dz,z];
 }));
 const cut=c.sunroof?(i,j)=>Math.abs(u[i]+u[i+1])<1&&Math.abs(v[j]+v[j+1])<1:null;
 const q=sheet(rows,[0,-.025,0],4,null,cut,lined);
 if(c.rails){
  const span=both([0,.228,.465,.592,.633,.652]);
  const lip=span.map(z=>{
   const turn=(z/.652)**8;
   return ring(12,(a,b)=>[C-.045+.024*turn+(.127-.032*turn)*a,cap+.018+.031*b-.012*turn,z]);
  });
  join(q,loft(lip,2,1,10,(i,j)=>i===4||i===5?j===6?52:j>6?56:c.paint:j>=6?56:c.paint));
 }
 if(c.tower)for(const x of [C+.325,A-.4]){
  const bars=[-.646,-.609,-.528,0,.528,.609,.646].map(z=>
   ring(8,(a,b)=>[x+.037*a,cap+.163+.024*(1-sq(z/.646))+.017*b,z]));
  join(q,loft(bars,2,1,10,56));
 }
 return q;
}
function deliveryRoof(c){
 // Roll the high crown down into the cab. The last four stations
 // replace both upright steps of the visor over the windscreen.
 const profile=[[-c.L+.113,2.292,.973,.062],[-c.L+.147,2.32,.98,.091],
  [-c.L+.236,2.345,.98,.108],[-2.02,2.35,.98,.11],[-.5,2.35,.98,.11],
  [.038,2.342,.98,.116],[.123,2.331,.957,.183],[.279,2.293,.909,.251],
  [.393,2.235,.867,.21],[.478,2.163,.836,.141],[.527,2.096,.808,.079],
  [.55,2.038,.789,.026]];
 const rows=profile.map(([x,y,w,drop])=>across.map(v=>
  [x,y-drop*(.218*v*v+.782*v**10),w*v]));
 const q=sheet(rows,[0,-.061,0],10,null,null,lined);
 for(const k of sides){
  const edge=rows.map(row=>row[k<0?0:row.length-1]).slice(5);
  const cheek=edge.map(([x,y,z])=>[[x,y-.004,z],[x,1.998,k*.783]]);
  join(q,sheet(cheek,[0,0,-k*.031],10));
 }
 return q;
}

function tyre(c,axle,k){
 // One closed dish on the van, an exposed brake face on the alloys.
 // The street die omits the hidden rotor walls and shares spoke fillets.
 const q=wheel({W:c.w-.0245},axle,k,c.cargo,c.spokes,true),scale=c.r/.327;
 for(const p of q.points){
  p[0]=axle+(p[0]-axle)*scale;p[1]*=scale;
  // Inverse transpose for the radial stretch. Width stays in metres.
  if(!p[5]||Math.abs(p[5])===127)continue;
  const z=p[5]*scale,s=127/Math.hypot(p[3],p[4],z);
  p[3]=Math.round(p[3]*s);p[4]=Math.round(p[4]*s);p[5]=Math.round(z*s);
 }
 // The van's turned bead and centre cap stand proud of its black
 // pressed dish. Keep the SUV spokes satin inside a polished lip.
 if(c.cargo||c.spokes===7)for(const face of q.quads){
  if(face[5]!==28||face[4]===11)continue;
  const a=q.points[face[0]],b=q.points[face[2]];
  const depth=c.w-k*(a[2]+b[2])*.5;
  if(c.cargo&&depth<.03){face[4]=depth<.018?54:36;face[5]=10;}
  if(!c.cargo&&depth>.023)face[4]=36;
 }
 return q;
}

export function fascias(c){
 const large=c.bed||c.cargo;
 const base=c.floor-.055,top=c.belt-.0875;
 const low=top-(c.trunk?.15625:large?.25625:.20625);
 const grille=large?.473:c.trunk?.326:.4125;
 return {base,top,low,grille};
}
// The two cuttable wells and the fitted optics use the same centres,
// including the short vertical aperture on the sedan.
export function projectors(c){
 const {top,low,grille}=fascias(c),span=c.w-.185-grille;
 const y=(top+low)*.5+.004,rx=Math.min(.069,span*.221);
 const ry=c.trunk?.039:c.bed||c.cargo?.069:.051;
 return [.25,.75].map(t=>({z:grille+.038+span*t,y,rx,ry}));
}
// The end turns around the wheel-side seam. Both halves of the
// bumper, its rub strip and the valance use a common cross section.
function cover(c,dir,bumper){
 const {base,low}=fascias(c),front=dir>0;
 const split=front?low-.0625:base+.21;
 const start=front?.101:.125,trim=front?(c.bed||c.trunk?54:56):37;
 const stripe=front?[[.071,.018],[.081,.022],[.132,.022],[.145,.018]]:[[.027,.007],[.057,.007]];
 const roll=bumper?[[base-.064,-.052],[base-.044,.037],[base-.004,.072],
  ...stripe.map(([h,d])=>[base+h,start+d]),[split-.041,start+.018],
  [split-.018,start],[split,.053]]:[[split,.053],[split+.019,.016],[split+.047,0]];
 const rows=across.map(v=>{
  const a=Math.abs(v),[x,y,z]=edgePoint(c,dir,v);
  const corner=smooth((a-.72)/.28);
  const row=roll.map(([h,d],j)=>{
   const side=breadth(c,x,h);
   // Crown the middle of the intake into the back of the cuttable
   // plate carrier. The old constant-depth strip left it in midair.
   const pad=front&&bumper&&a===0&&j>=3&&j<=6?.031:0;
   return [x+dir*(d+pad)*(1-corner),h,mix(z,v*side,corner)];
  });
  if(!bumper){
   const h=mix(split+.047,y,.79);
   row.push([x,h,mix(z,v*breadth(c,x,h),corner)],[x,y,z]);
  }
  return row;
 });
 const intake=(i,j)=>front&&bumper&&j>=3&&j<=5&&Math.abs((across[i]+across[i+1])*.5)<.6;
 const material=(i,j)=>{
  // The small reflectors and fog lights are set into the wrap, not
  // fixed to the old square ends of the collision bumper.
  const z=Math.abs((across[i]+across[i+1])*.5);
  if(intake(i,j))return 56;
  if(front&&j>=3&&j<=5&&z>.69&&z<.85)return j===4?(c.bed||c.cargo?54:50):56;
  if(!front&&j===3&&z>.72&&z<.86)return 32;
  if(j<2)return 37;
  if(j>2&&j<roll.length-3)return trim;
  return front&&(c.bed||c.cargo)?56:!front&&c.bed?54:0;
 };
 // The lower return tucks down behind the painted cap. Coincident
 // outside edges, separate inner hems, including on a detached bumper.
 const tag=bumper?front?5:25:front?6:24;
 return sheet(rows,[-dir*.079,bumper?-.008:0,0],(i,j)=>intake(i,j)?15:tag,bumper?material:null,null,hem);
}

// Turn a succession of rounded cross sections into a closed casting.
// End caps use their own flat normals. The rings join without bulkheads.
function loft(rings,axis,dir,tag,m,capStart=0){
 const q=section(),n=rings[0].length,last=rings.length-1;
 // Use one winding for the entire casting. A local radial test flips
 // at a recessed mirror lip or where the exhaust curls into its bore.
 const x=(axis+1)%3,y=(axis+2)%3,first=rings[0];
 let area=0;
 for(let j=0;j<n;j++){
  const a=first[j],b=first[(j+1)%n];
  area+=a[x]*b[y]-a[y]*b[x];
 }
 const sign=area<0?-dir:dir;
 // Average unit tangents so the shortest bevel has the same influence
 // as the long face beside it. Keep the exact end tangent at a cap.
 function tangent(l,p,r){
  if(p===l||p===r)return [r[0]-l[0],r[1]-l[1],r[2]-l[2]];
  const a=p[0]-l[0],b=p[1]-l[1],c=p[2]-l[2],u=r[0]-p[0],v=r[1]-p[1],w=r[2]-p[2];
  const s=1/Math.sqrt(a*a+b*b+c*c),t=1/Math.sqrt(u*u+v*v+w*w);
  return [a*s+u*t,b*s+v*t,c*s+w*t];
 }
 const ids=rings.map((ring,i)=>ring.map((p,j)=>{
  const a=rings[Math.max(0,i-1)][j],b=rings[Math.min(last,i+1)][j];
  const l=ring[(j+n-1)%n],r=ring[(j+1)%n];
  const u=tangent(l,p,r),v=tangent(a,p,b);
  return q.point(p,[sign*(u[1]*v[2]-u[2]*v[1]),sign*(u[2]*v[0]-u[0]*v[2]),sign*(u[0]*v[1]-u[1]*v[0])]);
 }));
 for(let i=0;i<last;i++)for(let j=0;j<n;j++){
  const h=(j+1)%n;
  q.face(ids[i][j],ids[i][h],ids[i+1][h],ids[i+1][j],typeof m==='number'?m:m(i,j),tag);
 }
 for(const i of [0,last]){
  const normal=[0,0,0];normal[axis]=i?dir:-dir;
  const edge=rings[i].map((_,j)=>q.point(rings[i][(capStart+j)%n],normal));
  for(let j=1;j<n-2;j+=2)q.face(edge[0],edge[j],edge[j+1],edge[j+2],typeof m==='number'?m:m(i,0),tag);
 }
 return q;
}
const ring=(n,point)=>Array.from({length:n},(_,i)=>{
 const angle=Math.PI*2*i/n;
 return point(Math.cos(angle),Math.sin(angle));
});
function exhaust(c){
 // Turn the outlet back on itself to leave a bright rim around a
 // short, black bore. The silencer stays separate under the floor.
 const pipe=[[-.017,.7],[-.035,.81],[-.034,1],[.113,.94]].map(([x,r])=>
  ring(12,(u,v)=>[x-c.L,c.floor-.1125+.032*u*r,.43+.041*v*r]));
 return loft(pipe,0,1,10,i=>i===0?56:54);
}
function headrests(c,rear){
 const {driver,bench}=seatStations(c),q=section();
 const x=rear?bench-.062:driver-.3,y=c.belt+(rear?.279:.2945);
 const half=rear?.119:.134,height=rear?.067:.0795;
 for(const z of rear?[-.4,0,.4]:[-.389,.389]){
  const pad=[[-1,.705],[-.818,1],[.818,1],[1,.705]].map(([s,r])=>
   ring(8,(u,v)=>[x+r*(.069*u+.009*v),y+height*r*v,z+half*s]));
  join(q,loft(pad,2,1,10,c.bed||c.cargo?37:46));
 }
 return q;
}
function markers(c){
 const q=section();
 for(const z of cabLights){
  const marker=[[.029,.89],[.072,1],[.093,.775],[.1,.42]].map(([h,r])=>
   ring(8,(u,v)=>[c.A-.087+(h-.073)*.31+.057*u*r,c.cap+h,z+.035*v*r]));
  join(q,loft(marker,1,1,10,i=>i?23:56));
 }
 return q;
}
function mirror(c,k){
 const x=c.hood-.238,y=c.belt+.124,z=c.w+.126;
 // Recess the silver face behind a narrow rim of black rubber.
 const rings=[[-.083,.8],[-.088,.914],[-.067,1],[-.026,1.045],[.022,.94],[.052,.68],[.065,.35]]
  .map(([a,r])=>ring(12,(u,v)=>[x+a-r*u*.018,y+r*(.063*v+.008*u),k*(z+.11*r*u)]));
 const q=loft(rings,0,1,26,(i,j)=>i>=3&&j<6?c.paint:56);
 // The first cap is the reflector. Stamp the glass finish on just that face.
 for(const face of q.quads.slice(-10,-5)){face[4]=54;face[5]=13;}
 const stalk=[[-.133,.045,.045],[-.071,.044,.031],[.013,.06,.026],[.079,.087,.035]]
  .map(([d,h,r])=>ring(8,(a,b)=>[x+r*a,c.belt+h+r*b,k*(c.w+d)]));
 return join(q,loft(stalk,2,k,26,56));
}
function rail(c,k){
 const {A,C,w,cap}=c;
 return loft([[C+.118,.018,.69],[C+.185,.073,1.19],[C+.263,.116,1.17],
  [C+.425,.132,1],[A-.493,.132,1],[A-.333,.113,1.17],[A-.252,.066,1.19],[A-.199,.018,.69]]
  .map(([x,h,r])=>ring(8,(a,b)=>[x,cap+h+.028*r*a,k*(w-.413+.032*r*b)])),0,1,10,i=>c.sunroof&&i>=2&&i<=4?54:56);
}
function pillar(c,k,front){
 const rows=[],rake=front?c.hood-c.A:c.C-c.back;
 // Half the maximum course plus the lattice rounding at a glass edge.
 const overlap=.011+.025*(rake+.076)/(c.cap-c.belt);
 for(const t of front?[0,.11,.31,.61,.81,.93,1]:[0,.37,.68,.85,.93,1]){
  const y=mix(c.belt,c.cap,t),{z,u,v,last}=cabStation(c,t);
  const edge=front?u:v,width=front?.103:last-v,sign=front?-1:1;
  // Cover the half-course at a raked glass edge with a rubber reveal.
  // The top flares under the cant rail where the screen rolls in.
  const sail=front?.19*(1-smooth(t/.31)):0;
  const seal=width+overlap+.024*smooth((t-.76)/.24)+sail;
  rows.push([[-.013,-.018],[0,.019],[.027,.04],[width-.012,.042],[width,.033],[seal,.019]].map(([a,d])=>
   [edge+sign*a,y,k*(z+d-.013*smooth((t-.81)/.19)*smooth(a/width))]));
 }
 return sheet(rows,[0,0,-k*.098],front?19:20,(i,j)=>j===4?37:j===3&&!c.clad?54:0,null,hem);
}

// Only the opaque courses of tag 18 go into these two independent
// frames. A broken pane never loses its neighbours or leaves a film.
function sash(c,k){
 const q=section(),span=c.cap-c.belt,rows=Math.ceil(span/.045);
 const height=Math.round(span/rows*80)/80;
 for(const upper of [false,true]){
  const profile=[[0,-.026],[0,.019],[.22,.032],[.69,.03],[1,.014],[1,-.021]];
  const stations=[0,1].map(s=>profile.map(([r,d])=>{
   const h=upper?span-r*height:r*height,{z,u,last}=cabStation(c,h/span);
   return [mix(last-.015,u-.088,s),c.belt+h,k*(z+d)];
  }));
  join(q,loft(stations,0,1,10,(i,j)=>j===2&&!c.clad?54:37));
 }
 if(!c.cargo)for(const quarter of c.rails?[false,true]:[false]){
  const bars=[.025,.36,.76,.975].map(t=>{
   const {z,post}=cabStation(c,t),x=quarter?-1.1775:post;
   return [[-.048,-.023],[-.048,.009],[-.038,.026],[-.029,.032],
    [.029,.032],[.038,.026],[.048,.009],[.048,-.023]]
    .map(([a,d])=>[x+a,c.belt+t*span,k*(z+d)]);
  });
  join(q,loft(bars,1,1,18,(i,j)=>j===3?56:37));
 }
 return q;
}

// A single bucket turns round the wing. The lower light guide and the
// indicator occupy different facets of the same rolled section.
const upperCup=[56,54,36,50],lowerCup=[56,54,54,50];
function headlamp(c,k){
 const {top,low,grille}=fascias(c),end=corner(c);
 const width=breadth(c,end,shoulder(c,end)),inside=grille+.004;
 const split=c.w-.143,span=split-inside;
 const stops=[inside,inside+.014,inside+.28*span,inside+.58*span,split-.031,
  split-.009,split,c.w-.103,c.w-.07,c.w-.048];
 const rows=stops.map(z=>{
  const v=z/width,t=smooth((z-split+.027)/.12),x=edgePoint(c,1,v)[0];
  const lo=low+.022*t+.012*(1-smooth((z-inside)/.049));
  const hi=top-.014-.027*v**6-.014*t;
  return [[-.039,.021],[.018,0],[.045,.069],[.051,.155],[.036,.209],
   [.036,.869],[.048,.93],[.025,1],[-.037,.982],[-.048,.482]]
   .map(([d,u])=>[x+d,mix(lo,hi,u),k*z]);
 });
 const q=loft(rows,2,k,10,(i,j)=>{
  if(!i||i>=rows.length-2)return 56;
  if(i>=6&&j>=2&&j<=5)return 23;
  if(i<5&&j===2)return 50;
  return j===5||j===1?54:56;
 },9);
 for(const f of q.quads)if(f[4]===23)f[5]=8;
 // The shared headlight finish samples a fixed street height. Form
 // both projector bezels here so the silver and the lens still read
 // on the higher cabs and on an elevated driveway. All depth is in
 // the fitted bucket, with no transparent overlay or separate light.
 for(const {z,y,rx,ry} of projectors(c)){
  const cup=[[1.055,.029,1.7],[.985,.063,.88],[.791,.069,-.31],
   [.566,.052,.04],[.398,.071,.64]].map(([r,d,slope])=>ring(12,(a,b)=>{
    const w=z+rx*r*a,v=w/width;
    const bend=(c.L-.1375-end)*(.36*v+6.56*v**7)/width;
    return q.point([edgePoint(c,1,v)[0]+d,y+ry*r*b,k*w],
     [1,b*slope,k*(bend+a*slope*ry/rx)]);
   }));
  const centre=q.point([edgePoint(c,1,z/width)[0]+.081,y,k*z],[1,0,k*.09]);
  const lens=cup[cup.length-1];
  for(let j=0;j<12;j++){
   const next=(j+1)%12,finish=j<6?upperCup:lowerCup;
   for(let i=0;i<cup.length-1;i++){
    const a=cup[i],b=cup[i+1];
    q.face(a[j],a[next],b[next],b[j],finish[i],10);
   }
   if(!(j&1))q.face(centre,lens[j],lens[next],lens[(j+2)%12],50,7);
  }
 }
 return q;
}

// Retain a coloured reflector around the stop filament even above the
// street car's optical mask. Reverse lights stop short of the corner.
const materialForBand={10:56,27:22,8:23,11:52};
function tailLamp(c,k){
 const {base}=fascias(c),large=c.bed||c.cargo;
 const inside=c.w-(large?.27:.409);
 const bottom=large?base+.235:c.belt-.266;
 const high=c.cargo?c.belt+.304:c.belt-.063;
 const e=corner(c,-1),width=breadth(c,e,shoulder(c,-e));
 const stops=[0,.046,.14,.51,.735,.856,.958,1];
 const levels=[0,.06,.18,.342,.556,.71,.916,1];
 const rows=stops.map(t=>{
  const z=mix(inside,c.w-.052,t),v=z/width;
  const x=c.cargo?-c.L+.1375+.018*t**6:edgePoint(c,-1,v)[0];
  const lift=.024*smooth((t-.64)/.36)+.012*(1-smooth(t/.13));
  const h=high-.018*v**6;
  return levels.map(u=>{
   const bevel=.014*(1-Math.sin(Math.PI*u))+.013*sq(2*t-1);
   const offset=(c.cargo?.068:.047)-bevel;
   return [x-offset,mix(bottom+lift,h-lift*.55,u),k*z];
  });
 });
 const material=(i,j)=>{
  if(i===0||i===stops.length-2||j===0||j===levels.length-2)return 56;
  if(j===2&&i>=2&&i<=3)return 22;
  if(j===4&&(large||i>=4))return 23;
  return j===3&&i<5?52:32;
 };
 const tag=(i,j)=>{
  const m=material(i,j);
  return m===52?11:m===23?8:m===22?27:10;
 };
 const lens=sheet(rows,[.062,0,0],tag,material,null,hem);
 if(c.tower){
  // The estate's second, vertical lens follows the rake of the
  // liftgate. Keep its clear reversing strip and amber indicator.
  const tower=[0,.037,.14,.26,.39,.54,.59,.714,.75].map(t=>{
   const {v:x,z}=cabStation(c,t);
   return [[-.031,-.044],[-.042,-.028],[-.046,.017],[-.037,.049],[-.012,.068],[.036,.062]]
    .map(([a,b])=>[x+a,mix(c.belt,c.cap,t),k*(z+b)]);
  });
  const band=(i,j)=>!i||i===7||!j||j===4?10:i===1?27:i===2?8:11;
  const tint=(i,j)=>materialForBand[band(i,j)];
  join(lens,sheet(tower,[.043,0,-k*.034],band,tint,null,hem));
 }
 return lens;
}
function grillePanel(c){
 const {top,low,grille}=fascias(c),x=c.L-.1375;
 const rows=both([0,.626,.874,.963,1]).map(v=>{
  const a=Math.abs(v);
  return [0,.085,.16,.8,.925,1].map(t=>{
   const y=mix(low-.049+.038*a**7,top-.012-.014*a**4,t);
   const edge=Math.max(a,Math.abs(2*t-1));
   return [x+.036-.014*a*a+.019*smooth((edge-.78)/.2),y,grille*v*(.925+.075*t)];
  });
 });
 return sheet(rows,[-.041,0,0],(i,j)=>!i||i===7||!j||j===4?10:9,
  (i,j)=>!i||i===7||!j||j===4?54:56);
}

export function coachShapes(c){
 const parts=[];
 const set=(which,q)=>{parts[which-1]=compact(q);};
 set(part.hood,deck(c,1));
 if(!c.bed)set(part.back,c.cargo?deliveryRoof(c):deck(c,-1));
 set(part.roof,roof(c));
 for(const [i,k] of sides.entries()){
  set(part.side+i,sidePanel(c,k));
  set(part.wheel+i,tyre(c,c.rear,k));
  set(part.wheel+2+i,tyre(c,c.front,k));
  set(part.bumper+i,cover(c,-k,true));
  set(part.valance+i,cover(c,-k,false));
  set(part.headlamp+i,headlamp(c,k));
  set(part.tailLamp+i,tailLamp(c,k));
  set(part.mirror+i,mirror(c,k));
  set(part.post+i,pillar(c,k,true));
  set(part.jamb+i,pillar(c,k,false));
  set(part.sash+i,sash(c,k));
  if(c.rails)set(part.rail+i,rail(c,k));
 }
 set(part.grille,grillePanel(c));
 set(part.exhaust,exhaust(c));
 set(part.headrest,headrests(c,false));
 if(!c.cargo&&!c.bed)set(part.headrest+1,headrests(c,true));
 if(c.bed)set(part.markers,markers(c));
 return parts;
}
