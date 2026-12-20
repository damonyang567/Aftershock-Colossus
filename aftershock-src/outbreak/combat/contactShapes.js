import {emerging,entrySample} from '../emergence.js';
// A fixed collision profile is also used before the wardrobe loads, for
// rocket flight and for a historical bank. The coordinates below were
// measured in the source animator in metres relative to the planted feet.
// +Z is forward. Flattening those poses into vertical standing cylinders
// lets a shot through a low head register a hit on nothing above it.
import {brute} from './anatomy.js';

// A segment has one local axis, its length and both end caps. Build each
// table once, never construct temporary vectors in the shot loop.
function segment(zone,side,x,y,z,X,Y,Z,r,headFrom=null) {
  const d=Math.hypot(X-x,Y-y,Z-z),length=d||1;
  const lo=Math.min(y,Y),hi=Math.max(y,Y);
  return {zone,side,x,y,z,u:(X-x)/length,v:(Y-y)/length,w:(Z-z)/length,d,r,
    lo,hi,bottom:lo-r,top:hi+r,headFrom};
}
function standing(head,lead,breadth,chest,arm,reach,attack=false,plate=false) {
  const shoulder=head-.225,front=lead*.53,hip=breadth*.57;
  const list=[
    segment(1,0,0,head-.052,lead+.028,0,head+.038,lead-.046,.166),
    // A wide chest mustn't put its upper cap at eye level when leaning.
    segment(0,0,0,.931,-.016,0,head-.079-chest,lead*.65,chest),
    // Only the exposed upper neck belongs to the head. Keep the lower
    // collar on the shirt even when the ray arrives from behind.
    segment(0,0,0,shoulder-.086,front,0,head-.084,lead-.043,.107,head-.19)
  ];
  // The jacket hem stays wide as the thighs swing apart. Bridge only
  // the belt, leaving clear air between the knees and under each arm.
  if(chest<.27){
    const belt=hip+.014;
    list.push(segment(0,0,-belt,.898,-.077,belt,.898,-.077,plate?.186:chest>.21?.165:.155));
    if(chest>.21)list.push(segment(0,0,-.121,1.018,-.111,.121,1.018,-.111,plate?.15:.131));
  }
  // The charging brute and the Guard have a wide, forward shoulder
  // line. Fit it across the shirt instead of raising the ribcage.
  if(lead>.4){
    const width=breadth*.74,z=lead*.8;
    list.push(segment(0,0,-width,shoulder,z,width,shoulder,z,.124));
  }
  for(const k of [-1,1]) {
    if (plate) list.push(segment(0,0,k*.185,shoulder+.021,front-.034,k*.299,shoulder-.102,front,.137));
    const handY=attack?shoulder+.02:.99;
    const elbowY=attack?shoulder-.103:shoulder-.27;
    const elbowX=k*(breadth+.046),elbowZ=front+(attack?.277:.085);
    list.push(
      segment(2,k,k*breadth,shoulder,front,elbowX,elbowY,elbowZ,arm),
      segment(2,k,elbowX,elbowY,elbowZ,k*(breadth+.018),handY,front+reach,arm*.84),
      segment(3,k,k*hip,.954,0,k*(hip+.009),.56,.125,.103),
      segment(3,k,k*(hip+.009),.56,.125,k*(hip+.012),.105,-.016,.085),
      segment(3,k,k*(hip+.012),.084,-.03,k*(hip+.012),.084,.149,.08)
    );
  }
  // Above every shoulder, plate and hand, only the first three
  // segments (skull, chest and neck) can intersect the ray.
  let top=-Infinity;
  for(let i=3;i<list.length;i++)top=Math.max(top,list[i].top);
  list.shoulderTop=top;
  return list;
}
const walker=standing(1.643,.264,.185,.202,.09,.238);
const sprinter=standing(1.632,.29,.182,.194,.09,.27);
const reaching=standing(1.591,.369,.188,.209,.09,.701,true);
const bruteIdle=standing(1.698,.297,.267,.242,.117,.399,false,true);
const rushing=standing(1.58,.518,.266,.253,.124,.533,false,true);
const bloater=standing(1.715,.303,.218,.32,.101,.252);
const swollen=standing(1.715,.303,.235,.364,.101,.26);
const guard=standing(1.569,.448,.211,.218,.099,.306);
// Low poses use short, separate hip and shoulder widths. A single thick
// spine here would shield the face from shots along the back.
const crawler=[
  segment(1,0,0,.802,.421,0,.846,.46,.138),
  segment(0,0,0,.489,-.204,0,.621,.25,.192),
  segment(0,0,-.09,.518,-.225,.09,.518,-.225,.143),
  segment(0,0,0,.625,.32,0,.685,.428,.087,.65)
];
const burnt=[
  segment(1,0,0,.885,.515,0,.875,.615,.177),
  segment(1,0,0,.824,.621,0,.807,.808,.103),
  segment(0,0,0,.69,-.37,0,.692,.302,.197),
  segment(0,0,0,.721,-.444,0,.8,-.797,.066),
  segment(0,0,0,.701,.15,0,.713,.403,.155),
  segment(0,0,-.12,.72,-.395,.12,.72,-.395,.164),
  segment(0,0,-.131,.744,.376,.131,.744,.376,.118)
];
const wounded=[
  segment(1,0,0,.531,.558,0,.619,.597,.142),
  segment(0,0,0,.268,-.064,0,.372,.389,.186),
  segment(0,0,-.085,.298,-.09,.085,.298,-.09,.137),
  segment(0,0,-.094,.407,.371,.094,.407,.371,.131)
];
for(const k of [-1,1]){
  crawler.push(
    segment(3,k,k*.11,.475,-.218,k*.203,.225,-.254,.107),
    segment(3,k,k*.203,.225,-.254,k*.151,.127,-.665,.09),
    segment(2,k,k*.172,.7,.22,k*.22,.19,.393,.091)
  );
  burnt.push(
    segment(3,k,k*.157,.695,.26,k*.17,.103,.207,.08),
    segment(3,k,k*.131,.67,-.335,k*.155,.101,-.287,.078)
  );
  wounded.push(
    segment(3,k,k*.122,.276,-.048,k*.18,.14,-.838,.083),
    segment(2,k,k*.182,.414,.351,k*.301,.17,.674,.083)
  );
}
// The source crawlPose first buckles, then pitches the head forward and
// lands on the hands. Approximate its first half second at the same 20 Hz
// used for shots. The first leg wound, not the latest hit, starts this cue.
function buckle(head,lead) {
  const t=Math.min(1,(1.74-head)/1.16);
  const shoulder=head-.229+.105*t,hip=.965-.701*t;
  const list=[
    segment(1,0,0,head-.04,lead-.035,0,head+.028,lead+.014,.159),
    segment(0,0,0,hip,-.02-.04*t,0,Math.min(shoulder,head-.238),lead-.131,.191)
  ];
  for(const k of [-1,1]){
    list.push(
      segment(3,k,k*.12,hip,0,k*(.115+.067*t),.54-.42*t,.095-.551*t,.094),
      segment(3,k,k*(.115+.067*t),.54-.42*t,.095-.551*t,k*.154,.09,-.024-.72*t,.084),
      segment(2,k,k*.185,shoulder,lead-.132,k*(.247+.065*t),Math.max(.15,shoulder-.448),lead+.109,.088)
    );
  }
  return list;
}
const collapse=[
  buckle(1.703,.245),buckle(1.686,.251),buckle(1.598,.26),
  buckle(1.489,.278),buckle(1.355,.304),buckle(1.223,.35),
  buckle(1.088,.423),buckle(.923,.501),buckle(.699,.57),
  buckle(.515,.62),buckle(.497,.62)
];
export function shapes(a,now) {
  const k=a.kind;
  if(a.crawl){
    const age=now-(a.actionAt??a.hitAt);
    return age>=-.001&&age<.525?collapse[Math.max(0,Math.round(age*20))]||wounded:wounded;
  }
  if(k===3||k==='crawler')return crawler;
  if(k===5||k==='burnt')return burnt;
  if(k===4||k==='bloater')return a.action===1?swollen:bloater;
  if(k===6||k==='heavy')return guard;
  if(brute(a))return a.action===2||a.action===3?rushing:bruteIdle;
  if(a.windup>0)return reaching;
  return k===1||k==='sprinter'?sprinter:walker;
}

// Intersect a finite, arbitrarily oriented capsule. Work in body space so
// a sideways shot behind a jutting face passes through the empty air there.
function entry(b,x,y,z,u,v,w,pad){
  x-=b.x;y-=b.y;z-=b.z;
  const r=b.r+pad,h=x*b.u+y*b.v+z*b.w,j=u*b.u+v*b.v+w*b.w;
  const c=x*x+y*y+z*z-r*r,q=x*u+y*v+z*w;
  let a=1-j*j,k=q-h*j,disc=k*k-a*(c-h*h);
  if(a<.0001){
    // Nearly end-on, 1-j² and c-h² lose the small sideways motion.
    // Compute it directly so a graze doesn't jump to the far cap.
    const nx=v*b.w-w*b.v,ny=w*b.u-u*b.w,nz=u*b.v-v*b.u;
    const px=y*b.w-z*b.v,py=z*b.u-x*b.w,pz=x*b.v-y*b.u;
    a=nx*nx+ny*ny+nz*nz;
    k=px*nx+py*ny+pz*nz;
    disc=k*k-a*(px*px+py*py+pz*pz-r*r);
    // At a tangent, roundoff under the square root is magnified by 1/a.
    if(Math.abs(disc)<1e-13*a)disc=0;
  }
  // Both caps lie inside the infinite cylinder. A miss rejects both,
  // otherwise its entrance identifies the only possible leading cap.
  if(disc< -1e-10*a)return Infinity;
  const cap=Math.max(0,Math.min(b.d,h));
  if(c+cap*(cap-2*h)<=1e-12)return 0;
  let end=h;
  if(a>1e-26){
    const t=(-k-Math.sqrt(Math.max(0,disc)))/a;
    end=h+t*j;
    if(end>=0&&end<=b.d)return t>=0?t:Infinity;
  }
  const d=end>b.d?b.d:0,along=q-d*j;
  const delta=along*along-c-d*(d-2*h);
  if(along>=0||delta< -1e-10)return Infinity;
  return -along-Math.sqrt(Math.max(0,delta));
}
function hit(a,b,d,level) {
  const head=b.zone===1||b.headFrom!==null&&level>=b.headFrom;
  return {enemy:a,head,arm:b.zone===2?b.side:0,side:b.zone===3?b.side:0,distance:d,part:b};
}
// Clip the anatomy to the same opening as the mesh. The two arms often
// cross the plane before even the crown is visible.
const resting=[walker,sprinter,bruteIdle,crawler,bloater,burnt,guard];
function emergingParts(q,a){
 if(q.parts)return q.parts;
 const h=q.head,n=q.neck,p=q.hip,parts=q.parts=[];
 const wide=a.kind===2||a.kind===4;
 function limb(zone,side,l,r,radius){
  if(Math.max(l.y,r.y)+radius>.002)
   parts.push(segment(zone,side,l.x,l.y,l.z,r.x,r.y,r.z,radius));
 }
 // The last pull blends towards the standing brow. At tick 21 the
 // Guard's visible face is already well forward of the climbing head.
 let x=h.x,y=h.y,z=h.z;
 if(q.blend<1){
  // entrySample is shared by species and step. Never bake one actor's
  // windup or the age of a previous leg wound into another actor.
  const b=(a.crawl?wounded:resting[a.kind]||walker)[0],f=1-q.blend;
  x*=q.blend;
  y+=f*(b.y+b.v*b.d*.5-y);
  z+=f*(b.z+b.w*b.d*.5-z);
 }
 if(y+.185>.002){
  parts.push(segment(1,0,x,y-.038,z+.027,x,y+.022,z-.044,a.kind===5?.161:.15));
  if(a.kind===5)parts.push(segment(1,0,x,y-.03,z,x,y-.048,z+.222,.105));
 }
 limb(0,0,p,n,wide?.235:.183);
 if(Math.max(n.y,y)+.101>.002)parts.push(segment(0,0,n.x,n.y,n.z,x,y,z,.101,y-.18));
 for(let i=0;i<2;i++){
  const s=2*i-1,b=q.sides[i];
  limb(2,s,b.shoulder,b.elbow,wide?.103:.087);
  limb(2,s,b.elbow,b.palm,.067);
  limb(3,s,b.hip,b.knee,.104);
  limb(3,s,b.knee,b.heel,.084);
 }
 return parts;
}

export function anatomy(a,x,y,z,u,v,w,s,range,padding,parts,now) {
  const active=emerging(a);
  // A rising ray may enter a hand below the cut and still cross the
  // exposed fingers. Start at the visible plane, keeping world depth.
  let offset=0;
  if(active&&y<.002){
    if(!(v>0))return null;
    offset=(.0020001-y)/v;
    if(offset>=range)return null;
    x+=u*offset;y+=v*offset;z+=w*offset;
  }
  const yaw=a.yaw||0,sn=Math.sin(yaw),cs=Math.cos(yaw);
  const lx=(z*sn-x*cs)/s,lz=-(x*sn+z*cs)/s,ly=y/s;
  const du=w*sn-u*cs,dw=-u*sn-w*cs,pad=padding/s;
  const pose=active?entrySample(a,now):null;
  // At tick 22 the wardrobe is already 90% in its regular stance.
  // A heavy's brow is then nearly 30 cm past the last crawling pose.
  const profile=pose?.blend>.25?emergingParts(pose,a):shapes(a,now);
  // The same enclosing sphere as contacts.js bounds the vertical reach
  // of this ray. A level headshot skips every thigh, shin and boot.
  const mid=ly-v*(lx*du+(ly-.93)*v+lz*dw);
  const span=Math.abs(v)*(1.39+pad)+pad+.000001,low=mid-span,high=mid+span;
  let which=null,best=range;
  const count=low>(profile.shoulderTop??Infinity)?3:profile.length;
  for(let i=0;i<count;i++){
    const b=profile[i];
    if(b.top<low||b.bottom>high)continue;
    const d=offset+entry(b,lx,ly,lz,du,v,dw,pad)*s;
    if(d<best&&(!active||y+v*(d-offset)>=.002)){
      if(parts)parts.push(hit(a,b,d,(y+v*(d-offset))/s));
      else {which=b;best=d;}
    }
  }
  return which?hit(a,which,best,(y+v*(best-offset))/s):null;
}
export function chordEnd(a,p,origin,dir,hi,s) {
  const yaw=a.yaw||0,sn=Math.sin(yaw),cs=Math.cos(yaw);
  const [u,v,w]=dir;
  const x=origin[0]+hi*u-a.x,y=origin[1]+hi*v-a.y,z=origin[2]+hi*w-a.z;
  return hi-s*entry(p,(z*sn-x*cs)/s,y/s,-(x*sn+z*cs)/s,u*cs-w*sn,-v,u*sn+w*cs,0);
}
