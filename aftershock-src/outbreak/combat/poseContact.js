// Narrow phase for a newly fired round. Last Ride Out exposes the very
// same animator used to draw the actors as a CPU visitor. Only the page
// deciding this hit has a say. Old banks, stale draws and swept munitions
// continue to use reproducible body silhouettes and the normal cover solver.
import {distantCut,farCount} from '../visual/wardrobe.js';
let number=0;
const poses=new WeakMap();
let bank=null,people=null,visit=null,view=null,stamp=-1,frame=-1;
export function bindPoses(world,actors,trace,lens) {
  number++;bank=world;people=actors;visit=trace;view=lens;stamp=world.time;frame=world.frame;
}
export function freePoses(){ bank=people=visit=view=null;stamp=frame=-1; }

// Compact has the same joints and deformation as the close-up scans. Use
// the same immutable compact surfaces on desktop and mobile even when the
// Max models stream in, and never let the camera distance change a hit.
export function currentPoses(ctx){
  return !!view && !!bank && Array.isArray(people) && typeof visit==='function' && ctx.enemies===bank.enemies && ctx.seed===bank.seed &&
    ctx.time>=stamp && ctx.time-stamp<=.05001 && !(bank.frame>frame+1);
}
export function posed(ctx,a,origin,dir,range) {
  if(!currentPoses(ctx))return;
  let model;
  for (const g of people) if (g.id===a.id) {model=g;break;}
  if (!model || model.dead || model.source?.current!==a || !model.p ||
      Math.abs(model.p.floor-a.y)>.23 ||
      (a.x-model.p[0])**2+(a.z-model.p[1])**2>.24**2 ||
      !!model.crawl!==!!a.crawl || !view.position) return;
  const lens=view,compact=lens.compact,position=lens.position;
  // Place the query lens outside the 9 m cosmetic layer. All shooters
  // then address the same geometry, including shots made by guests.
  view.compact=true;view.position=distanceEye;
  from=origin;direction=dir;best=range;result=null;
  try {
    // Several triggers or a scattergun can inspect one actor in the
    // same 50 ms bank. Stage the compact pose on demand once per draw.
    // Keep each row with its actor so a departed body releases it.
    let cached=poses.get(model);
    if(!cached){cached={tag:-1,rows:[],size:0};poses.set(model,cached);}
    if(cached.tag!==number){
      active=cached;
      cached.size=0;
      cached.street=!!model.source.streetPose;
      cached.face=model.source.face&3;
      visit(model,record,stamp);
      cached.tag=number;
    }
    if(!cached.size)return;
    for(let j=0;j<cached.size;j++)test(cached.rows[j]);
    if (!result) return null;
    const {slot,zone,side}=result;
    return {enemy:a,slot,distance:best,head:zone==='head',side:zone==='leg'?side:0,
      arm:zone==='arm'?side:0,part:{lo:.35,hi:1.8},posed:true};
  }catch(error){
    // A live edit can invalidate an old pose or its attached row. No
    // equipment, damage, input or terrain change has occurred yet.
    if(typeof me!=='undefined'&&me?.builds)console.log('Cast contact paused',String(error));
    freePoses();
  }finally{
    lens.compact=compact;lens.position=position;
    active=from=direction=result=null;
  }
}
const distanceEye={x:100000,y:0,z:100000};
let from,direction,active,best,result;
const oa=new Float64Array(3),da=new Float64Array(3),reciprocal=new Float64Array(3);
// Eight triangles per box keep a cheek or finger from pulling in the
// adjacent strip. These bounds are CPU-only and shared across poses.
const batches=new WeakMap(),batchSize=24,groupSize=12;
function section(g) {
  const pos=g.attributes.position,index=g.index,start=Math.max(0,g.drawRange.start||0);
  // Outbreak geometryRuns clamps the default infinite draw range to
  // the actual channel. A streamed index revision must refresh its bounds.
  const count=Math.min((index?.count??index?.array?.length??pos.count)-start,g.drawRange.count);
  if(!(count>=3))return null;
  const end=start+count-count%3;
  const old=batches.get(g);
  if(old&&old.pos===pos&&old.index===index&&old.start===start&&old.end===end&&
      old.xyz===pos.array&&old.ids===(index?.array??null)&&
      old.revision===pos.version&&old.version===index?.version)return old;
  const xyz=pos.itemSize===3&&!pos.normalized?pos.array:null;
  const ids=index?.itemSize===1&&!index.normalized?index.array:null;
  if(!xyz||index&&!ids)throw Error('Unexpected cast contact layout');
  const r=packed(xyz,ids,start,end);
  r.pos=pos;r.index=index;r.revision=pos.version;r.version=index?.version;
  batches.set(g,r);
  return r;
}
function packed(xyz,ids,start,end){
  const boxes=new Float32Array((1+Math.ceil((end-start)/batchSize))*6);
  for(let i=0;i<boxes.length;i+=6){
    boxes[i]=boxes[i+1]=boxes[i+2]=Infinity;
    boxes[i+3]=boxes[i+4]=boxes[i+5]=-Infinity;
  }
  for(let j=start,k=6;j<end;j+=batchSize,k+=6){
    const stop=Math.min(j+batchSize,end);
    for(let n=j;n<stop;n++){
      const i=3*(ids?ids[n]:n),x=xyz[i],y=xyz[i+1],z=xyz[i+2];
      if(x<boxes[k])boxes[k]=x;if(y<boxes[k+1])boxes[k+1]=y;if(z<boxes[k+2])boxes[k+2]=z;
      if(x>boxes[k+3])boxes[k+3]=x;if(y>boxes[k+4])boxes[k+4]=y;if(z>boxes[k+5])boxes[k+5]=z;
    }
    for(let d=0;d<3;d++){
      boxes[d]=Math.min(boxes[d],boxes[k+d]);
      boxes[d+3]=Math.max(boxes[d+3],boxes[k+d+3]);
    }
  }
  // Consecutive strip runs usually share one belt or facial ring.
  // Reject a whole group before testing the individual triangle batches.
  let groups=null;
  if(end-start>batchSize*groupSize){
    groups=new Float32Array(Math.ceil((end-start)/(batchSize*groupSize))*6);
    for(let k=6,i=0;k<boxes.length;k+=6*groupSize,i+=6){
      const stop=Math.min(boxes.length,k+6*groupSize);
      for(let d=0;d<3;d++){
        let lo=boxes[k+d],hi=boxes[k+d+3];
        for(let n=k+6;n<stop;n+=6){
          lo=Math.min(lo,boxes[n+d]);hi=Math.max(hi,boxes[n+d+3]);
        }
        groups[i+d]=lo;groups[i+d+3]=hi;
      }
    }
  }
  return {boxes,groups,start,end,xyz,ids,epoch:0};
}

// The street suit's distant strip has a higher crown and wider shoulders.
// Retain the close surface for contact depth. Only a miss on that joint
// needs its other outline, independent of the shooter's zoom or quality.
// Keep the untrimmed jacket as a small seam allowance at the shoulder.
let outlines;
function streetOutlines(){
  const strip=new Float32Array(farCount*8);
  distantCut(strip,0);
  const rows=[];
  for(let first=0;first<strip.length;){
    const bone=strip[first+3];
    if(bone>1)break;
    let end=first+8;
    while(end<strip.length&&strip[end+3]===bone)end+=8;
    const n=(end-first)/8,xyz=new Float32Array(n*3),ids=new Uint16Array((n-2)*3);
    for(let i=0,j=first;i<n;i++,j+=8){
      xyz[3*i]=strip[j];xyz[3*i+1]=strip[j+1];xyz[3*i+2]=strip[j+2];
      // Only consulted on a miss of the fitted face. Allow about 7 mm
      // at the temples, 4 mm at the crown and 3 mm at the collar seam.
      if(bone===1){
        const neck=strip[j+1]<-.009;
        xyz[3*i]*=neck?1.045:1.08;
        xyz[3*i+1]+=.004*smooth(strip[j+1],.125,.225);
        xyz[3*i+2]*=neck?1.045:1.06;
      }
      if(i>=2){ids[3*i-6]=i-2;ids[3*i-5]=i-1;ids[3*i-4]=i;}
    }
    rows[bone]=packed(xyz,ids,0,ids.length);
    first=end;
  }
  return rows;
}
// Match visual/skin's four cheek, jaw, gaze and crown fits. Bake each
// immutable rest shape once, rather than morphing the face on every shot.
function streetFace(r,id){
  const faces=r.faces??=[];
  if(faces[id])return faces[id];
  const xyz=r.xyz.slice(),cheek=[.987,.948,1.048,1.016][id],chin=[-.028,-.075,.073,.024][id];
  const crown=[.001,.006,-.005,.004][id],gaze=[-.001,.002,-.002,.001][id];
  for(let i=0;i<xyz.length;i+=3){
    const y=xyz[i+1],eyes=Math.max(0,1-Math.abs(y-.086)*26)*smooth(xyz[i+2],.014,.067);
    xyz[i]*=1+smooth(y,-.044,.019)*(cheek-1+chin*(1-smooth(y,.024,.081)));
    xyz[i+1]+=crown*smooth(y,.125,.213)+gaze*eyes;
  }
  return faces[id]=packed(xyz,r.ids,r.start,r.end);
}
// A sleeve rotates in the YZ plane around y = -.305. Each vertex
// travels at most its radius times the angle, and the cuff blend is
// monotone. Bound both over each group using its original coordinates.
// This avoids testing a fully stretched arm for every nearby pellet.
function sleeveRanges(r) {
  const b=r.boxes,limits=new Float64Array(b.length/6);
  for(let i=0,k=0;k<b.length;k+=6,i++){
    if(b[k+1]>=-.228)continue;
    const y=Math.max(Math.abs(b[k+1]+.305),Math.abs(Math.min(b[k+4],-.228)+.305));
    const z=Math.max(Math.abs(b[k+2]),Math.abs(b[k+5]));
    limits[i]=Math.min(.51,Math.sqrt(y*y+z*z)*smooth(-b[k+1],.228,.371));
  }
  return r.sleeve=limits;
}
function intersects(b,k,pad,xpad=pad) {
  let lo=.035,hi=best;
  for(let i=0;i<3;i++){
    const p=i===0?xpad:pad,a=b[k+i]-p-oa[i],c=b[k+i+3]+p-oa[i],d=reciprocal[i];
    if(d>0){lo=Math.max(lo,a*d);hi=Math.min(hi,c*d);}
    else if(d<0){lo=Math.max(lo,c*d);hi=Math.min(hi,a*d);}
    else if(a>0||c<0)return false;
    if(lo>hi)return false;
  }
  return true;
}
function smooth(x,a,b){const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);}
// Source actorRay.vertex, including the sleeve fold and the snarl morph.
function vertex(r,i,bend,face,snarl,build){
  const j=3*i,v=r.morphed,p=r.xyz;
  r.seen[i]=r.epoch;
  let x=p[j],y=p[j+1],z=p[j+2];
  if(bend&&y<-.228){
    const a=bend*smooth(-y,.228,.371),c=Math.cos(a),s=Math.sin(a),h=y+.305;
    y=c*h+s*z-.305;z=c*z-s*h;
  }
  if(face){
    const jaw=smooth(-y,.008,.055),cheek=jaw*(1-smooth(-y,.06,.11));
    const sag=(1.03-face.g)*jaw,jowl=smooth(Math.abs(x),.014,.054),weight=(face.r-1)*.06;
    x*=1+(.17*jaw+.092*cheek)*(build-.5)-.13*sag;
    y+=snarl.getX(i)*weight-.043*sag*jowl;
    z+=snarl.getY(i)*weight+(.009*jaw+.012*cheek*jowl)*(build-.5)-.015*sag*jowl;
  }
  v[j]=x;v[j+1]=y;v[j+2]=z;
}
// The incoming direction has unit length in world space. Leave its local
// transform unnormalised to keep the result in metres across joint scales.
function triangle(M,h,l,r) {
  h*=3;l*=3;r*=3;
  const x=M[l]-M[h],y=M[l+1]-M[h+1],z=M[l+2]-M[h+2],X=M[r]-M[h],Y=M[r+1]-M[h+1],Z=M[r+2]-M[h+2];
  const a=da[1]*Z-da[2]*Y,b=da[2]*X-da[0]*Z,c=da[0]*Y-da[1]*X;
  const det=x*a+y*b+z*c;
  if(Math.abs(det)<1e-13)return;
  const inv=1/det;
  const u=oa[0]-M[h],v=oa[1]-M[h+1],w=oa[2]-M[h+2],p=(u*a+v*b+w*c)*inv;
  if(p< -1e-10||p>1.0000000001)return;
  const i=v*z-w*y,j=w*x-u*z,k=u*y-v*x,q=(i*da[0]+j*da[1]+k*da[2])*inv;
  if(q< -1e-10||p+q>1.0000000001)return;
  const t=(i*X+j*Y+k*Z)*inv;
  if(t>=.035&&t<best)best=t;
}
function record(mesh,matrix,zone,side,slot,bend=0,color){
  const g=mesh.geometry;
  if(!g.attributes.position||!g.drawRange?.count)return;
  const r=section(g);
  if(!r)return;
  const rows=active.rows,j=active.size++;
  const row=rows[j]||(rows[j]={inverse:matrix.clone(),tint:{r:0,g:0}});
  row.inverse.copy(matrix).invert();
  // The wardrobe and the chosen draw ranges are fixed for this bank.
  // Resolve them once while recording the pose, even for a scattergun.
  row.surface=r;
  row.outline=null;
  if(active.street&&!mesh.material&&(slot===0||slot===1)){
    outlines??=streetOutlines();
    row.outline=outlines[slot];
    if(slot===1){
      row.surface=streetFace(r,active.face);
      row.outline=streetFace(row.outline,active.face);
    }
  }
  // actorMotion emits the two throat meshes (necks = pair(16)) while
  // still in the torso zone. The street suit includes them in the head.
  row.zone=zone==='torso'&&(mesh.index===16||mesh.index===17)?'head':zone;
  row.snarl=g.attributes.snarl;row.side=side;row.slot=slot;row.bend=bend;
  row.face=row.snarl&&!mesh.material.isShaderMaterial?row.tint:null;
  row.turn=Math.abs(bend);
  row.radius=row.turn&&!row.face?(r.sleeve||sleeveRanges(r)):null;
  row.xpad=row.face ? .000001+.04 : .000001;
  if(!bend&&!row.face){
    // Reject off-height shots before transforming the ray. Project the
    // local box onto world Y once per pose, including the other cut.
    const m=matrix.elements,b=row.surface.boxes,c=row.outline?.boxes;
    let lo=m[13],hi=lo;
    for(let i=0;i<3;i++){
      const k=m[1+4*i],a=k*(c?Math.min(b[i],c[i]):b[i]),z=k*(c?Math.max(b[i+3],c[i+3]):b[i+3]);
      lo+=Math.min(a,z);hi+=Math.max(a,z);
    }
    row.bottom=lo-.00001;row.top=hi+.00001;
  }else{row.bottom=-Infinity;row.top=Infinity;}
  if(row.face){
    const m=matrix.elements;
    row.tint.r=color.r;row.tint.g=color.g;
    row.build=Math.max(0,Math.min(1,(Math.hypot(m[0],m[1],m[2])-.91)*5.5));
  }
}
function test(row){
  const y=from[1],v=direction[1];
  if(v>=0?y>row.top||y+v*best<row.bottom:y<row.bottom||y+v*best>row.top)return;
  const t=row.inverse.elements;
  for(let i=0;i<3;i++){
    oa[i]=t[i]*from[0]+t[4+i]*from[1]+t[8+i]*from[2]+t[12+i];
    da[i]=t[i]*direction[0]+t[4+i]*direction[1]+t[8+i]*direction[2];
    reciprocal[i]=da[i]?1/da[i]:0;
  }
  const before=best;
  // Resolve coincident shirt and throat triangles in favour of the
  // head. Never extend the range or move the first physical contact.
  if(result&&row.zone==='head'&&result.zone!=='head')best+=1e-8;
  const limit=best;
  surface(row.surface,row);
  if(row.outline&&best===limit)surface(row.outline,row);
  if(best<limit)result=row;
  best=Math.min(before,best);
}
function surface(r,row){
  const {snarl,bend,face,build,turn,radius,xpad}=row;
  const {xyz,ids,boxes,groups,start,end}=r;
  if(!intersects(boxes,0,radius ? .000001+turn*radius[0]:xpad,xpad))return;
  const move=bend||face;
  if(move){
    if(!r.seen){
      r.morphed=new Float64Array(xyz.length);
      r.seen=new Uint32Array(r.pos.count);
    }
    if(++r.epoch>=4294967295){r.seen.fill(0);r.epoch=1;}
  }
  const coords=move?r.morphed:xyz;
  for(let j=start,k=6,group=0;j<end;j+=batchSize,k+=6){
    if(groups&&k===6+group*groupSize){
      // Sleeve folds have a varying per-batch bound. The whole
      // sleeve's bound is conservative for every one of its groups.
      const outer=radius ? .000001+turn*radius[0]:xpad;
      group+=6;
      if(!intersects(groups,group-6,outer,xpad)){
        j+=(groupSize-1)*batchSize;k+=(groupSize-1)*6;
        continue;
      }
    }
    const pad=radius ? .000001+turn*radius[k/6]:xpad;
    if(!intersects(boxes,k,pad,xpad))continue;
    const stop=Math.min(end,j+batchSize);
    for(let i=j;i<stop;i+=3){
      const a=ids?ids[i]:i,b=ids?ids[i+1]:i+1,c=ids?ids[i+2]:i+2;
      if(move){
        if(r.seen[a]!==r.epoch)vertex(r,a,bend,face,snarl,build);
        if(r.seen[b]!==r.epoch)vertex(r,b,bend,face,snarl,build);
        if(r.seen[c]!==r.epoch)vertex(r,c,bend,face,snarl,build);
      }
      triangle(coords,a,b,c);
    }
  }
}
