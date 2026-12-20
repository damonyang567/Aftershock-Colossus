import {contactArea} from './seats.js';
import {bays} from './span-grid.js';
import {bend,torque} from './hinges.js';
import {crossSection,faceArea,retain} from './section.js';
import {throat} from './frame.js';
import {columnResponse} from './folding.js';
import {norm} from './scalar.js';
// The static plate solver stops being valid as soon as a floor lifts
// off its seats. From there, integrate the supported portions in 3D.
// Each bay carries its actual contents. Diaphragm joints transfer shear,
// compression and bending, up to the strength of the remaining section.
import {impulse,wake} from './motion.js';
import {S} from './runs.js';
import {limit} from './matter.js';

// Use the same elastic turn as the beam spring in hinges.js.
const gain=.79,yieldTurn2=.0057*.0057;
function locate(j,a,b){
 const ar=a.r,ax0=j.x-a.cx,ay0=j.y-a.cy,az0=j.z-a.cz;
 const px=a.x+ax0*ar[0]+ay0*ar[3]+az0*ar[6];
 const py=a.y+ax0*ar[1]+ay0*ar[4]+az0*ar[7];
 const pz=a.z+ax0*ar[2]+ay0*ar[5]+az0*ar[8];
 let qx,qy,qz,X,Y,Z;
 if(b){
  const br=b.r,bx0=j.x-b.cx,by0=j.y-b.cy,bz0=j.z-b.cz;
  qx=b.x+bx0*br[0]+by0*br[3]+bz0*br[6];
  qy=b.y+bx0*br[1]+by0*br[4]+bz0*br[7];
  qz=b.z+bx0*br[2]+by0*br[5]+bz0*br[8];
  X=(px+qx)*.5;Y=(py+qy)*.5;Z=(pz+qz)*.5;
  j.bx=X-b.x;j.by=Y-b.y;j.bz=Z-b.z;
 }else{
  qx=j.x;qy=j.y;qz=j.z;X=px;Y=py;Z=pz;
 }
 j.ax=X-a.x;j.ay=Y-a.y;j.az=Z-a.z;
 j.dx=px-qx;j.dy=py-qy;j.dz=pz-qz;
}
// A lifted seat or a torn ligament has no impulse to solve for.
function prepare(j,a,b){
 const x=j.ax,y=j.ay,z=j.az;
 let u=a.inv+a.yy*z*z+a.zz*y*y-2*a.yz*y*z;
 let v=a.inv+a.xx*z*z+a.zz*x*x-2*a.xz*x*z;
 let w=a.inv+a.xx*y*y+a.yy*x*x-2*a.xy*x*y;
 // Three off-diagonal terms follow from (r × e_i) I^-1 (r × e_j).
 // A load applied at a corner can move the support along both other
 // axes. Solving all three components together makes the response
 // independent of the world axes as the whole frame tips.
 let uv=-z*z*a.xy+x*z*a.yz+y*z*a.xz-x*y*a.zz;
 let uw=y*z*a.xy-x*z*a.yy-y*y*a.xz+x*y*a.yz;
 let vw=-y*z*a.xx+x*z*a.xy+x*y*a.xz-x*x*a.yz;
 if(b){
  const i=j.bx,k=j.by,l=j.bz;
  u+=b.inv+b.yy*l*l+b.zz*k*k-2*b.yz*k*l;
  v+=b.inv+b.xx*l*l+b.zz*i*i-2*b.xz*i*l;
  w+=b.inv+b.xx*k*k+b.yy*i*i-2*b.xy*i*k;
  uv+=-l*l*b.xy+i*l*b.yz+k*l*b.xz-i*k*b.zz;
  uw+=k*l*b.xy-i*l*b.yy-k*k*b.xz+i*k*b.yz;
  vw+=-k*l*b.xx+i*l*b.xy+i*k*b.xz-i*i*b.yz;
 }
 const xx=v*w-vw*vw,xy=uw*vw-uv*w,xz=uv*vw-uw*v;
 const yy=u*w-uw*uw,yz=uv*uw-u*vw,zz=u*v-uv*uv;
 const inv=gain/(u*xx+uv*xy+uw*xz);
 j.ix=xx*inv;j.iy=yy*inv;j.iz=zz*inv;
 j.xy=xy*inv;j.xz=xz*inv;j.yz=yz*inv;
}
function resolve(j){
 const a=j.a.body,b=j.b?.body||j.base;
 const ax=j.ax,ay=j.ay,az=j.az;
 let vx=a.vx+a.wy*az-a.wz*ay,vy=a.vy+a.wz*ax-a.wx*az,vz=a.vz+a.wx*ay-a.wy*ax;
 if(b){
  vx-=b.vx+b.wy*j.bz-b.wz*j.by;
  vy-=b.vy+b.wz*j.bx-b.wx*j.bz;
  vz-=b.vz+b.wx*j.by-b.wy*j.bx;
 }
 // On a supported frame close old gaps during position correction.
 // A small gap must not add a new velocity at every load iteration.
 if(!(j.b&&a.refine&&b.refine)){vx+=j.px;vy+=j.py;vz+=j.pz;}
 let fx=j.fx-(vx*j.ix+vy*j.xy+vz*j.xz);
 let fy=j.fy-(vx*j.xy+vy*j.iy+vz*j.yz);
 let fz=j.fz-(vx*j.xz+vy*j.yz+vz*j.iz);
 if(j.post){
  // A damaged bearing can push along its own inclined axis.
  // Once its hinges have formed, only the remaining bending
  // resistance can oppose lateral motion at the contact.
  const normal=fx*j.nx+fy*j.ny+fz*j.nz;
  const cap=limit(normal,0,j.bearing);
  const t2=Math.max(0,fx*fx+fy*fy+fz*fz-normal*normal);
  const friction=Math.min(j.mu*cap,j.shear);
  const scale=t2>friction*friction?friction/Math.sqrt(t2):1;
  const diff=cap-normal*scale;
  fx=fx*scale+j.nx*diff;fy=fy*scale+j.ny*diff;fz=fz*scale+j.nz*diff;
 }else if(b){
  // Compression can close a crack after its tension steel has torn.
  const axial=fx*j.nx+fy*j.ny+fz*j.nz;
  const normal=limit(axial,-j.bearing,j.tension);
  const tangent2=fx*fx+fy*fy+fz*fz-axial*axial;
  // Sliding at a closed crack is opposed by friction, even after the
  // concrete has lost most of its tensile resistance. Clipping the whole
  // vector here would make a sideways slip erase vertical support.
  const cap=j.shear+Math.max(0,-normal)*(j.axis===1?.418:.255);
  const scale=tangent2>cap*cap?cap/Math.sqrt(tangent2):1;
  const diff=normal-axial*scale;
  fx=fx*scale+j.nx*diff;fy=fy*scale+j.ny*diff;fz=fz*scale+j.nz*diff;
 }else{
  fy=limit(fy,0,j.bearing);
  const mu=fy*j.mu,s=fx*fx+fz*fz;
  if(s>mu*mu){const k=mu/Math.sqrt(s);fx*=k;fz*=k;}
 }
 impulse(a,ax,ay,az,fx-j.fx,fy-j.fy,fz-j.fz);
 if(b)impulse(b,j.bx,j.by,j.bz,j.fx-fx,j.fy-fy,j.fz-fz);
 j.fx=fx;j.fy=fy;j.fz=fz;
 if(j.mcap)torque(j,a,b);
}
// Allocate the reaction and hinge state together. Every link passes
// through the same repeated solve, even when only a few have bent.
// Adding these fields at different times forces many different object
// layouts in the hottest loop of a loaded frame.
function joint(a,b,x,y,z){
 return {a,b,base:null,x,y,z,axis:0,nx:1,ny:0,nz:0,seat:0,post:null,dx:0,dy:0,dz:0,px:0,py:0,pz:0,ax:0,ay:0,az:0,
  bx:0,by:0,bz:0,ix:0,iy:0,iz:0,xy:0,xz:0,yz:0,fx:0,fy:0,fz:0,damage:0,reach:0,peak:0,
  compression:0,bearing:0,strength:0,uncut:0,face:null,arm2:0,tension:0,shear:0,mu:.37,broken:false,
  wood:false,lastSub:0,priorA:null,priorB:null,priorDt:0,set:0,recovery:0,
  mx:0,my:0,mz:0,dux:0,duy:0,duz:0,dvx:0,dvy:0,dvz:0,mbias:0,mc:0,mgam:0,mcap:0,moment:0,setAngle:0,spent:0};
}
function joinGrid(layout,join,cap){
 const {x,z,w,h,n,height,cells}=layout;
 // A short span may adjoin the same taller stack on several levels.
 // Form their common ties just once per pair, at the lowest overlap.
 const part=k=>cells[k]?.part;
 for(let level=0;level<height;level++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+j*w+level*n,a=part(k);if(!a)continue;
  const changed=a!==part(k-n);
  if(i+1<w&&part(k+1)&&(changed||part(k+1)!==part(k+1-n)))
   join(a,part(k+1),0,x[i+1],z[j],x[i+1],z[j+1]);
  if(j+1<h&&part(k+w)&&(changed||part(k+w)!==part(k+w-n)))
   join(a,part(k+w),2,x[i],z[j+1],x[i+1],z[j+1]);
  if(level+1<height&&part(k+n)&&a!==part(k+n))cap?.(a,part(k+n));
 }
}
// Prepare the measured width and centroid only. The real support
// and the joint strength are still chosen at the time of release.
export function prepareEdges(layout,faces){
 for(const bin of layout.bins)if(bin.units.length)bin.part={sheets:shape(bin.units)};
 const seams=[];
 joinGrid(layout,(...args)=>seams.push(args));
 let at=0;
 return count=>{
  while(count--&&at<seams.length)stitch(null,...seams[at++],faces);
  return at===seams.length;
 };
}
function stitch(f,a,b,axis,x0,z0,x1,z1,faces){
 const span=norm(x1-x0,z1-z0);
 for(const [seat,ac] of a.sheets){
  const bc=b.sheets.get(seat);if(!bc)continue;
  const y=(ac.y+bc.y)*.5;
  // The beam and slab parallel to the seam resist different actions.
  // Splitting the section into two fibres lets it transfer a moment.
  const width=Math.min(ac.cover,bc.cover)*span*.5;
  const wood=ac.wood||bc.wood,section=Math.min(ac.capacity,bc.capacity);
  const strength=width*(wood?84400:f?.depth>.73?212000:143000)*section;
  // Capacity is squared depth relative to the standard 44 cm section.
  // Use the shallower girder here, even if another bay has a deep web.
  const arm2=(.8*.44)**2*Math.max(1,section);
  for(const t of [.21132,.78868]){
   const u=x0+t*(x1-x0),v=z0+t*(z1-z0);
   const start=(axis===0?z0:x0)+(t>.5?.5:0)*span;
   const plane=axis===0?x0:z0,end=start+span*.5,top=y+.14;
   const rows=faces?.get(ac.runs);
   let match=null;
   if(rows)for(const p of rows){
    if(p.other===bc.runs&&p.axis===axis&&p.plane===plane&&p.start===start&&p.end===end&&p.top===top&&p.u===u&&p.v===v){match=p;break;}
   }
   // A draft only needs the point that faceArea moves onto surviving stock.
   if(match&&!f)continue;
   const j=f?joint(a,b,u,y,v):{x:u,z:v};
   let area;
   if(match){
    j.x=match.x;j.z=match.z;area=match.area;
    j.face={a:ac,b:bc,axis,line:match.line,first:match.first,end:match.limit,top:match.high,full:match.full,joint:j};
   }else{
    const face=crossSection(ac,bc,axis,plane,start,end,top);
    face.joint=j;area=faceArea(face);
    if(!f){
     const p={other:bc.runs,axis,plane,start,end,top,u,v,x:j.x,z:j.z,area,
      line:face.line,first:face.first,limit:face.end,high:face.top,full:face.full};
     if(rows)rows.push(p);else faces.set(ac.runs,[p]);
     continue;
    }
    j.face=face;
   }
   j.seat=seat;j.axis=axis;j.wood=wood;j.arm2=arm2;j.reach=wood?.17:.104;
   j.uncut=j.strength=strength;
   retain(j,area/j.face.full);
   if(!j.broken){ac.ties.push(j);bc.ties.push(j);f.ties.push(j);}
  }
 }
}
function shape(nodes){
 const m=new Map();
 for(const n of nodes)if(n.kind==='slab'){
  let v=0,top=-1e4,wood=false,x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const a of n.runs){
   top=Math.max(top,a[4]*S);
   x0=Math.min(x0,a[0]);z0=Math.min(z0,a[2]);x1=Math.max(x1,a[3]);z1=Math.max(z1,a[5]);
   if(a[6]===6||a[6]===8){
    const area=(a[3]-a[0])*(a[5]-a[2])*S*S;
    v+=area*(a[4]-a[1])*S;
    if(a[6]===8)wood=true;
   }
  }
  const edge={runs:n.runs,ties:[],x0,z0,x1,z1,y:top-.14,wood,capacity:((n.girder||.44)/.44)**2,cover:limit(v/(n.plan||2.85),.08,1.18)};
  n.edge=edge;m.set(n.seat,edge);
 }
 return m;
}
// The cap of a column joins its head to the underside of the next
// diaphragm. Resolve four fibres of the actual remaining section, offset
// from its centre. A low compression capacity on one side gives a hinge.
function capJoints(g,lower,upper){
 if(!lower?.body||!upper?.body)return;
 const boundary=upper.min-1;
 for(const post of lower.body.units){
  if(post.kind!=='post'||post.seat!==boundary)continue;
  let y=-1e7;
  for(const a of post.runs)y=Math.max(y,a[4]);
  let area=0,x=0,z=0,xx=0,zz=0,xz=0,bottom=y;
  for(const a of post.runs){
   bottom=Math.min(bottom,a[1]);
   if(a[4]!==y)continue;
   const dx=(a[3]-a[0])*S,dz=(a[5]-a[2])*S;
   const w=dx*dz,u=(a[0]+a[3])*.5*S,v=(a[2]+a[5])*.5*S;
   area+=w;x+=u*w;z+=v*w;
   xx+=(dx*dx/12+u*u)*w;zz+=(dz*dz/12+v*v)*w;xz+=u*v*w;
  }
  if(area<.0008)continue;
  x/=area;z/=area;
  const rx=Math.sqrt(Math.max(1e-9,xx/area-x*x));
  const skew=(xz/area-x*z)/rx;
  const rz=Math.sqrt(Math.max(1e-9,zz/area-z*z-skew*skew));
  const compressive=post.strength||6.75e6;
  const seat=post.cap={full:area,bottom:bottom*S,top:y*S,ties:[]};
  const remaining=throat(post.runs,seat.bottom,seat.top).area;
  for(const t of [-1,1])for(const u of [-1,1]){
   const j=joint(lower,upper,x+rx*t,y*S,z+skew*t+rz*u);
   j.seat=upper.min;j.axis=1;j.wood=compressive<4e6;
   j.strength=area*compressive*.25;j.reach=j.wood?.144:.114;
   j.uncut=j.strength;
   retain(j,remaining/area);
   if(!j.broken){seat.ties.push(j);g.ties.push(j);}
  }
 }
}

function member(s,p,units){
 const draft=s.drafts.take(units);
 const b=s.add(units,null,draft);if(!b)return;
 p.body=b;b.part=p;b.stack=true;if(!draft)s.capacity(b);
}
// The bay mapping is inferred from the measured column grid, including
// when an arbitrary floor higher up the building goes first.
export function articulate(s,units,layer,seat){
 const posts=layer?.posts;if(!posts||!posts.length)return null;
 const live=posts.filter(p=>!p.failed&&!p.loose&&p.area>.0008);
 if(!live.length)return null;
 const layout=bays(units,posts,seat);
 if(!layout)return null;
 const {n,bins,gap,depth}=layout;
 // Admit the whole connected floor before taking any drafts, body
 // numbers or column seats. If it won't fit, release it in one piece
 // through the same path as a floor without a usable column grid.
 if(bins.length>s.moves.openings){
  let needed=0;
  for(const bin of bins)if(bin.units.length)needed++;
  if(needed>s.moves.openings)return null;
 }
 const group={parts:[],legs:[],ties:[],age:0,frame:posts[0].frame,seat,depth,broken:0,free:0,refine:bins.length>n,bridge:!!gap};
 for(const bin of bins){
  if(!bin.units.length)continue;
  const p={group,id:bin.id,root:null,sheets:shape(bin.units),min:bin.at,body:null};
  member(s,p,bin.units);
  if(p.body){group.parts[p.id]=p;bin.part=p;}
 }
 // A sliver below the mass threshold is already in the loose bed.
 // Don't build joints to it, or reissue its material as a second body.
 if(!group.parts.length)return group;
 joinGrid(layout,(a,b,axis,x0,z0,x1,z1)=>stitch(group,a,b,axis,x0,z0,x1,z1,s.drafts.faces),
   (a,b)=>capJoints(group,a,b));
 // The column may straddle two or four independently turning bays.
 // Integrate each actual contact patch. The feet share one column's
 // compressive capacity, with separate lift-off and local crushing.
 for(const col of live){
  const shoe={members:[],area:0,live:0,post:col},box=col.socket;
  for(const a of group.parts){
   if(!a?.body||a.id>=n)continue;
   const sheet=a.sheets.get(seat+1);
   if(!sheet||sheet.x0>=box[3]||sheet.x1<=box[0]||sheet.z0>=box[5]||sheet.z1<=box[2])continue;
   const patch={runs:sheet.runs};
   const area=contactArea(null,col,true,patch);
   if(!area)continue;
   const leg=joint(a,null,patch.x,col.high,patch.z);
   leg.post=col;leg.mu=.57;leg.reach=Math.sqrt(col.area)*.74;
   leg.shoe=shoe;leg.area=area;leg.edge=sheet;leg.faceRuns=sheet.runs;leg.postRuns=col.runs;
   shoe.members.push(leg);shoe.area+=area;shoe.live++;
   group.legs.push(leg);col.activeSeat=group;
  }
  for(const leg of shoe.members)leg.share=leg.area/shoe.area;
 }
 s.trusses.push(group);
 return group;
}
export function exchange(b,next){
 const part=b.part;if(!part)return;
 part.body=next||null;
 if(next){
  next.part=part;next.stack=true;
  let min=Infinity;
  for(const n of next.units)min=Math.min(min,n.seat);
  part.min=min;
 }
 b.part=null;
}
// Transfer only the fasteners still touching each surviving span.
// Cap joints are numbered by the deck ABOVE the post they sit on.
export function divide(b,lower,upper,seat,between=false){
 const source=b.part;
 if(!source)return;
 const group=source.group;
 const split=lower&&upper;
 const above=split?{group,id:group.parts.length,root:null,sheets:source.sheets,min:seat+1,body:upper}:upper?source:null;
 const below=lower?source:null;
 if(split){group.parts.push(above);upper.part=above;}
 for(const j of group.ties){
  if(j.broken||j.a!==source&&j.b!==source)continue;
  const at=j.seat-(j.axis===1&&j.a===source?1:0);
  // A cut between storeys leaves both decks and their horizontal
  // ties in place. A crushed deck loses the ties at its own level.
  const end=at>seat?above:at<seat||between?below:null;
  if(!end){j.broken=true;group.broken++;continue;}
  if(j.a===source)j.a=end;else j.b=end;
 }
 if(lower!==b)exchange(b,lower||upper);
}
function valid(s,p){
 const b=p?.body;return b&&s.moves.byID[b.id]===b;
}
function failLeg(s,g,j,crushed=true){
 j.broken=true;j.base=null;
 const col=j.post;
 if(--j.shoe.live>0)return;
 if(col.activeSeat===g)col.activeSeat=null;
 if(crushed&&!col.loose&&!col.failed){col.failed=true;col.area=0;s.fail(col);}
}
// Called after gravity, before solid contacts, at every physics substep.
// These are impulses in N s. A post can push on the floor, never pull it.
function leader(p){
 while(p.root!==p){p.root=p.root.root;p=p.root;}
 return p;
}
function fasten(j){
 if(j.a.root===j.b.root)return;
 const a=leader(j.a),b=leader(j.b);
 if(a!==b)b.root=a;
}
// Keep the integration order, including across a cut. The face and cap
// indices may still refer to a dead tie, but no later sweep needs it.
function prune(list){
 let n=0;
 for(let i=0;i<list.length;i++){
  const j=list[i];
  if(j.broken){j.priorA=j.priorB=null;continue;}
  if(n!==i)list[n]=j;
  n++;
 }
 list.length=n;
}
export function respond(s,dt,defer=false){
 const all=s.trusses,work=s.bondWork;work.length=0;
 const correction=.206/dt;
 for(let i=all.length-1;i>=0;i--){
  const g=all[i];g.age+=dt;g.refine=false;
  for(const p of g.parts)if(p?.body)p.root=p;
  let lostLeg=false;
  for(const j of g.legs){
   if(j.broken){lostLeg=true;continue;}
   const p=j.post;
   const base=p.loose?p.carrier:null;
   if(!valid(s,j.a)||p.failed||p.loose&&(!base||s.moves.byID[base.id]!==base)||p.area<.0008||j.a.min>g.seat+1){
    failLeg(s,g,j,false);lostLeg=true;continue;
   }
   // A cut can reach either half while the deck is in flight.
   // Never move a vanished patch's strength into its neighbour.
   if(j.faceRuns!==j.edge.runs||j.postRuns!==p.runs){
    j.faceRuns=j.edge.runs;j.postRuns=p.runs;
    const hit={runs:j.faceRuns};
    j.area=Math.min(j.area,contactArea(null,p,true,hit));
    if(!j.area){wake(j.a.body);failLeg(s,g,j,false);lostLeg=true;continue;}
    j.x=hit.x;j.z=hit.z;
    j.lastSub=0;wake(j.a.body);
   }
   j.base=base;
   if(j.a.body.sleep){
    if(!base||base.sleep)continue;
    wake(j.a.body);
   }
   locate(j,j.a.body,base);
   // Measure shortening along the chord. Part of a vertical drop
   // can be a swing of the bearing, with no axial crush at all.
   // Use the lower member's orientation even after it lifts free.
   const ix=base?base.r[3]:0,iy=base?base.r[4]:1,iz=base?base.r[5]:0;
   const vertical=j.dx*ix+j.dy*iy+j.dz*iz;
   const dx=j.dx-ix*vertical,dy=j.dy-iy*vertical,dz=j.dz-iz*vertical;
   const drift=Math.sqrt(dx*dx+dy*dy+dz*dz);
   const length=p.high-p.low;
   const ax=length*ix+j.dx,ay=length*iy+j.dy,az=length*iz+j.dz;
   const extended=Math.sqrt(ax*ax+ay*ay+az*az);
   if(extended<.0001||length+vertical<=0){failLeg(s,g,j);lostLeg=true;continue;}
   const nx=ax/extended,ny=ay/extended,nz=az/extended;
   const gap=extended-length,travel=Math.max(0,-gap);
   j.nx=nx;j.ny=ny;j.nz=nz;
   const response=columnResponse(j,travel,drift,length);
   if(!response){failLeg(s,g,j);lostLeg=true;continue;}
   if(gap+j.set>.003)continue;
   if(base&&base.sleep)wake(base);
   prepare(j,j.a.body,base);
   j.bearing=dt*Math.min(j.area,p.area*j.share)*p.strength*response*(1-.39*p.damage);
   // Limit side force by the shorter arm available across the
   // remaining section. Keep this correction normal to the chord.
   j.shear=j.bearing*Math.min(.46,1.18*Math.sqrt(p.area)/length);
   const pressing=-Math.min(.49,Math.max(0,travel-j.set)*.13/dt);
   const rate=Math.min(.096/dt,.26/Math.max(.0001,drift));
   // Compression of a planted cap is a position error. Feeding it
   // into the velocity of a quiet frame can make an opposing corner
   // spring out of its bearing again on every step. Keep the actual
   // lateral spring, shear, crush and pressure limits in the solve.
   const quiet=!base&&j.a.body.refine&&j.a.body.rest>2.1;
   j.recovery=quiet?-pressing*dt:0;
   const transverse=(quiet?0:pressing)-rate*(dx*nx+dy*ny+dz*nz);
   j.py=ny*transverse+rate*dy;
   j.px=nx*transverse+rate*dx;
   j.pz=nz*transverse+rate*dz;
   work.push(j);
  }
  if(lostLeg)prune(g.legs);
  let lostTie=false,left=null,right=null,axis=-1,crack=null,report=false;
  let nx=0,ny=0,nz=0,upX=0,upY=0,upZ=0,turn2=0;
  for(const j of g.ties){
   if(j.broken){lostTie=true;continue;}
   if(!valid(s,j.a)||!valid(s,j.b)||j.a.min>j.seat||j.b.min>j.seat){lostTie=j.broken=true;continue;}
   const a=j.a.body,b=j.b.body;
   if(a.sleep&&b.sleep){fasten(j);continue;}
   locate(j,a,b);
   // All fibres between these bays share the same moving section axes.
   // A fold can open the tension face while the centreline stays shut.
   // The difference of deck normals measures that opening per metre of
   // lever arm, and vanishes under a rigid turn of the entire frame.
   if(a!==left||b!==right||axis!==j.axis){
    left=a;right=b;axis=j.axis;
    const A=a.r,B=b.r,k=axis*3;
    nx=A[k]+B[k];ny=A[k+1]+B[k+1];nz=A[k+2]+B[k+2];
    const h=1/Math.sqrt(nx*nx+ny*ny+nz*nz+.0000001);
    nx*=h;ny*=h;nz*=h;
    if(axis!==1){
     upX=A[3]+B[3];upY=A[4]+B[4];upZ=A[5]+B[5];
     const x=A[3]-B[3],y=A[4]-B[4],z=A[5]-B[5];
     turn2=x*x+y*y+z*z-yieldTurn2;
    }
   }
   j.nx=nx;j.ny=ny;j.nz=nz;
   const stretch=-(nx*j.dx+ny*j.dy+nz*j.dz);
   const side2=Math.max(0,j.dx*j.dx+j.dy*j.dy+j.dz*j.dz-stretch*stretch);
   const pier=axis===1;
   const aperture=pier?Math.max(stretch*2.78,-stretch):Math.max(stretch,-stretch*.41);
   const lift=pier?0:.5*(upX*j.dx+upY*j.dy+upZ*j.dz);
   // Only bending beyond the elastic core opens a crack. Reversals
   // spend hinge ductility too. Count a monotone fold once.
   const opening2=pier?0:j.arm2*Math.max(turn2,j.spent*j.spent);
   const demand=aperture*aperture+side2*(pier?.713:.79)+lift*lift*.67+opening2;
   const prior=j.peak*j.reach;
   if(demand>prior*prior){
    j.peak=Math.sqrt(demand)/j.reach;
    if(j.peak>.16){
     const d=Math.min(1,(j.peak-.16)/.84);
     // Cracked concrete sheds tension faster than a yielding timber
     // connection. A held load below the previous peak adds no damage.
     j.damage=j.wood?d:d*(2-d);
    }
   }
   if(j.peak>=1){
    lostTie=j.broken=true;g.broken++;
    if(g.broken%3===1)report=true;
    if(!crack||j.strength>crack.strength)crack=j;
    continue;
   }
   fasten(j);
   if(a.sleep!==b.sleep){
    if(demand>(.071*j.reach)**2||Math.abs(a.vy-b.vy)>.35)wake(a.sleep?a:b);
    else continue;
   }
   prepare(j,a,b);
   const cap=j.strength*dt;
   // A shut crack can still carry pressure across both faces. Delay
   // the loss of bearing until the compression zone itself crushes.
   const damage=j.damage;
   if(pier){
    g.refine=true;
    j.bearing=cap*(1.-.55*damage*damage);
    j.tension=cap*(j.wood?.157:.137)*(1.-.84*damage);
    j.shear=cap*(j.wood?.148:.162)*(1.-.78*damage);
   }else{
    if(!j.wood&&g.bridge&&(j.a.sheets.size===1||j.b.sheets.size===1))bend(j,a,b,dt);
    j.bearing=cap*(4.73-2.8*damage*damage);j.tension=cap*1.55*(1-.84*damage);j.shear=cap*(1-.76*damage);
   }
   j.px=limit(j.dx*correction,-.78,.78);j.py=limit(j.dy*correction,-.78,.78);j.pz=limit(j.dz*correction,-.78,.78);
   work.push(j);
  }
  // A shearing storey can lose dozens of fibres in one substep. Locate
  // its snap at the strongest rupture instead of stacking particle bursts.
  if(report){
   const a=crack.a.body;
   s.emit(19,a.x+crack.ax,a.y+crack.ay,a.z+crack.az,Math.min(1.68,crack.strength/206000),crack.wood?8:6);
  }
  if(lostTie)prune(g.ties);
  for(const p of g.parts)if(p?.body)p.root=leader(p);
  if(!g.legs.length&&!g.ties.length){
   all.splice(i,1);
   for(const a of g.parts)if(a?.body)a.body.part=null;
  }
 }
 // Give colliding assemblies a chance to feed their impulses back
 // through the same live bearings before committing any reactions.
 // No support can be counted twice during those iterations.
 // Use the last solved reaction as the next starting estimate.
 // Reuse it only for the very same two bodies on consecutive steps.
 // The solver corrects this estimate inside the original force limits.
 for(const j of work){
  const a=j.a.body,b=j.b?.body||j.base,g=j.a.group;
  if(j.lastSub&&Math.abs(j.lastSub-g.age+dt)<1e-5&&j.priorA===a&&j.priorB===b){
   const scale=dt/j.priorDt*.76;
   const x=j.fx*=scale,y=j.fy*=scale,z=j.fz*=scale;
   impulse(a,j.ax,j.ay,j.az,x,y,z);
   if(b)impulse(b,j.bx,j.by,j.bz,-x,-y,-z);
  }else j.fx=j.fy=j.fz=0;
  j.lastSub=g.age;j.priorA=a;j.priorB=b;j.priorDt=dt;
 }
 for(let k=0;k<(defer?3:7);k++)couple(work);
 if(!defer)transferred(s);
}
// Consecutive fibres often connect the same two bays. Keep that
// pair's velocities together for the duration of a sweep. Each
// fibre sees the impulses from the previous one, including torque.
function sweep(work,i,end,step){
 while(i!==end){
  let j=work[i];
  const left=j.a,right=j.b;
  if(!right||left.body===right.body){resolve(j);i+=step;continue;}
  const a=left.body,b=right.body,shift=!(a.refine&&b.refine);
  let avx=a.vx,avy=a.vy,avz=a.vz,awx=a.wx,awy=a.wy,awz=a.wz;
  let bvx=b.vx,bvy=b.vy,bvz=b.vz,bwx=b.wx,bwy=b.wy,bwz=b.wz;
  const ainv=a.inv,axx=a.xx,axy=a.xy,axz=a.xz,ayy=a.yy,ayz=a.yz,azz=a.zz;
  const binv=b.inv,bxx=b.xx,bxy=b.xy,bxz=b.xz,byy=b.yy,byz=b.yz,bzz=b.zz;
  do{
   const ax=j.ax,ay=j.ay,az=j.az,bx=j.bx,by=j.by,bz=j.bz;
   let vx=avx+awy*az-awz*ay-(bvx+bwy*bz-bwz*by);
   let vy=avy+awz*ax-awx*az-(bvy+bwz*bx-bwx*bz);
   let vz=avz+awx*ay-awy*ax-(bvz+bwx*by-bwy*bx);
   if(shift){vx+=j.px;vy+=j.py;vz+=j.pz;}
   const x=j.fx,y=j.fy,z=j.fz;
   let fx=x-(vx*j.ix+vy*j.xy+vz*j.xz);
   let fy=y-(vx*j.xy+vy*j.iy+vz*j.yz);
   let fz=z-(vx*j.xz+vy*j.yz+vz*j.iz);
   const nx=j.nx,ny=j.ny,nz=j.nz;
   const axial=fx*nx+fy*ny+fz*nz;
   const lo=-j.bearing,hi=j.tension;
   const normal=axial<lo?lo:axial>hi?hi:axial;
   const t2=fx*fx+fy*fy+fz*fz-axial*axial;
   const cap=j.shear+(normal<0?-normal:0)*(j.axis===1?.418:.255);
   // Unclipped nonzero forces pass through the projection unchanged.
   // Retain the arithmetic for zero, including the sign of exact zero.
   if(t2>cap*cap){
    const scale=cap/Math.sqrt(t2),d=normal-axial*scale;
    fx=fx*scale+nx*d;fy=fy*scale+ny*d;fz=fz*scale+nz*d;
   }else if(normal!==axial||fx===0||fy===0||fz===0){
    const d=normal-axial;
    fx+=nx*d;fy+=ny*d;fz+=nz*d;
   }
   const ix=fx-x,iy=fy-y,iz=fz-z;
   avx+=ainv*ix;avy+=ainv*iy;avz+=ainv*iz;
   const u=ay*iz-az*iy,v=az*ix-ax*iz,w=ax*iy-ay*ix;
   awx+=u*axx+v*axy+w*axz;awy+=u*axy+v*ayy+w*ayz;awz+=u*axz+v*ayz+w*azz;
   const jx=x-fx,jy=y-fy,jz=z-fz;
   bvx+=binv*jx;bvy+=binv*jy;bvz+=binv*jz;
   const r=by*jz-bz*jy,s=bz*jx-bx*jz,t=bx*jy-by*jx;
   bwx+=r*bxx+s*bxy+t*bxz;bwy+=r*bxy+s*byy+t*byz;bwz+=r*bxz+s*byz+t*bzz;
   j.fx=fx;j.fy=fy;j.fz=fz;
   const mcap=j.mcap;
   if(mcap){
    const tw=j.mx*(awx-bwx)+j.my*(awy-bwy)+j.mz*(awz-bwz);
    const mom=j.moment;
    let sum=mom-(tw+j.mbias+j.mc*mom)*j.mgam;
    if(sum<-mcap)sum=-mcap;else if(sum>mcap)sum=mcap;
    const q=sum-mom;
    awx+=q*j.dux;awy+=q*j.duy;awz+=q*j.duz;
    bwx-=q*j.dvx;bwy-=q*j.dvy;bwz-=q*j.dvz;
    j.moment=sum;
   }
   i+=step;if(i===end)break;
   j=work[i];
  }while(j.a===left&&j.b===right);
  a.vx=avx;a.vy=avy;a.vz=avz;a.wx=awx;a.wy=awy;a.wz=awz;
  b.vx=bvx;b.vy=bvy;b.vz=bvz;b.wx=bwx;b.wy=bwy;b.wz=bwz;
 }
}
export function couple(work){
 if(!work.length)return;
 sweep(work,0,work.length,1);
 sweep(work,work.length-1,-1,-1);
}
export function transferred(s){
 for(const j of s.bondWork){
  const a=j.a.body,b=j.b?.body||j.base;
  if(j.fy>.003)s.moves.bearing(a,b,j.post,j.fy,a.x+j.ax,a.y+j.ay,a.z+j.az);
  else if(j.fy<-.003&&b)s.moves.bearing(b,a,null,-j.fy,b.x+j.bx,b.y+j.by,b.z+j.bz);
 }
}

