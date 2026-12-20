// A walker's limbs are posed no oftener than its picture can show. Ten meters
// off, a step carries a hand across a few pixels of a phone, and a straight
// line between two poses lies within a pixel of the arc. So the walker's place
// is new on every beat, and its limbs, as they lie about that place, are drawn
// between the last two poses. One that attacks, is hit, falls or stands in ice
// is posed on every beat, and so is every body that is near.
const most=4;
// How far a hand swings from its shoulder's line, in meters.
const swing=.5;
// The row of the shoes' contact, and the heights of the ground under one body.
const soleRow=52,soleBytes=242;
// `lights(a,array,at,part)`: a face's row was laid between two poses.
export function betweenPoses(parts,soles,lights){
 const kept=new WeakMap(),start=new Uint16Array(parts.length);
 const due=new Uint8Array(8),list=new Uint16Array(parts.length*2);
 const {leftPrint,streetFrame}=parts[soleRow].geometry.attributes;
 let beat=0,reach=0;
 const hasty=a=>a.boss||a.ragdoll||a.titlePose||a.impact||a.hurt>0||a.dead>0||a.attack>0||a.frozenUntil>0||a.gait?.drive>.02||a.charge>0||a.recover>0||a.fuse>0;
 // One that climbs in lies about the opening, and no place of its own.
 const place=(a,at)=>{
  if(a.entry)at[0]=at[1]=at[2]=0;
  // A held pose follows the current lens clearance, even when the
  // enemy clock is stopped during a solo rescue.
  else{at[0]=a.p[0]+(a.viewX||0);at[1]=a.p.floor;at[2]=a.p[1]+(a.viewZ||0);}
  return at;
 };
 const at0=new Float64Array(3);
 // `focal`: how many pixels a meter covers at one meter. With none, every body is
 // posed on every beat.
 function begin(focal){due[beat&7]=0;beat++;reach=focal?8/(focal*swing):0;}
 // True on the beats between two poses.
 function holds(a){
  const k=kept.get(a);
  return !!k&&k.last===beat-1&&beat<k.at+k.beats&&k.climbs===!!a.entry&&!hasty(a);
 }
 function mark(){for(let i=0;i<parts.length;i++)start[i]=parts[i].count;}
 // Every row made since the marks.
 function each(visit){
  for(let i=0;i<parts.length;i++){
   const {array,stride}=parts[i].instanceMatrix.data;
   for(let n=start[i];n<parts[i].count;n++)visit(i,array,n*stride);
  }
 }
 function lay(a,k,held){
  const {now,old,rows,size}=k,[x,y,z]=place(a,at0),f=k.blend?(beat-k.at+1)/k.beats:1;
  for(let s=0,at=0;s<size;s+=2){
   const i=rows[s],row=parts[i],{array,stride}=row.instanceMatrix.data;
   for(let n=rows[s+1];n>0;n--){
    const to=row.count++*stride;
    for(let j=0;j<stride;j++)array[to+j]=now[at+j];
    if(f<1){
     for(let j=0;j<15;j+=4)for(let c=j;c<j+3;c++)array[to+c]=old[at+c]+f*(now[at+c]-old[at+c]);
     if(i===soleRow)for(let c=leftPrint.offset;c<streetFrame.offset;c++)array[to+c]=old[at+c]+f*(now[at+c]-old[at+c]);
    }
    array[to+12]+=x;array[to+13]+=y;array[to+14]+=z;
    if(held)lights(a,array,to,i);
    at+=stride;
   }
  }
 }
 function hold(a){
  const k=kept.get(a),n=parts[soleRow].count;
  if(k.ground)soles.set(k.ground,n*soleBytes);
  lay(a,k,true);k.last=beat;
 }
 // The pose just made stands behind the marks. It says how many beats it
 // stands for: what the limbs swing in that time stays within a pixel.
 function keep(a,distance){
  let k=kept.get(a);
  if(!k){
   k={at:-9,last:-9,beats:1,phase:0,yaw:0,climbs:false,blend:false,size:0,rows:new Uint16Array(48),now:null,old:null,ground:null};
   kept.set(a,k);
  }
  const phase=a.gait?.phase??a.phase,yaw=a.gait?.yaw??a.yaw,climbs=!!a.entry,since=beat-k.at,follows=k.last===beat-1&&k.climbs===climbs;
  let beats=1;
  if(follows&&!hasty(a)){
   const turn=Math.max(Math.abs(phase-k.phase),Math.abs(yaw-k.yaw))/since;
   const room=Math.sqrt(reach*Math.sqrt(distance))/Math.max(climbs?.08:.01,turn);
   beats=Math.max(1,Math.min(most,Math.floor(room/(k.beats>1?1:1.15))));
   // Bodies that came together are not all posed on one beat.
   if(beats>1&&due[beat+beats-1&7]<due[beat+beats&7])beats--;
  }
  const whole=follows&&k.beats>1&&since===k.beats;
  k.at=k.last=beat;k.beats=beats;k.phase=phase;k.yaw=yaw;k.climbs=climbs;
  due[beat+beats&7]++;
  if(beats===1)return;
  let size=0,floats=0;
  for(let i=0;i<parts.length;i++){
   const n=parts[i].count-start[i];
   if(n){list[size++]=i;list[size++]=n;floats+=n*parts[i].instanceMatrix.data.stride;}
  }
  let same=whole&&k.size===size;
  for(let s=0;same&&s<size;s++)same=k.rows[s]===list[s];
  const now=k.old?.length>=floats?k.old:new Float32Array(floats);
  k.old=k.now;k.now=now;k.blend=same;k.size=size;
  if(k.rows.length<size)k.rows=new Uint16Array(size);
  const [x,y,z]=place(a,at0);
  for(let s=0,at=0;s<size;s+=2){
   const i=k.rows[s]=list[s],n=k.rows[s+1]=list[s+1],row=parts[i],{array,stride}=row.instanceMatrix.data;
   let from=start[i]*stride;
   for(const end=from+n*stride;from<end;from+=stride,at+=stride){
    for(let j=0;j<stride;j++)now[at+j]=array[from+j];
    now[at+12]-=x;now[at+13]-=y;now[at+14]-=z;
   }
   if(i===soleRow){
    const ground=k.ground??=new Uint8Array(soleBytes),b=start[i]*soleBytes;
    for(let j=0;j<soleBytes;j++)ground[j]=soles[b+j];
   }
  }
  if(!same)return;
  for(let s=0;s<size;s+=2)parts[list[s]].count=start[list[s]];
  lay(a,k,false);
 }
 return {begin,holds,hold,mark,each,keep};
}
