// A fitted car has independently replaceable groups. Every original
// cell and mark must still exist in this one body before a group is drawn.
// The packed collision packet (including glazing) is never rewritten.
import {saloonShapes} from './saloon.js';
import {writeRun} from './runs.js';
import {density} from './matter.js';
const matchMask=0xffe000ff;
// Bit zero of the fit mask means raw stock. The remaining 31 bits
// allow a separate integrity check for each part, including each tyre.
const groupMask=31,shadeFlag=32,parkedFlag=64;
function hash(x,y,z){
 let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
 return h^(h>>>16);
}
function group(a,c){
 const tag=a[10]&31;
 // Tall firewalls under the lids, handles and sill beams are separate
 // fittings. Only the drawn door skin has this mass per original row.
 if(tag===2||tag===3)return a[4]-a[1]<=8?tag-1:0;
 if(tag===4)return 3;
 if(tag===9&&c.nose>2.46)return 12;
 if(tag===6)return 17;
 if(tag===24)return 22;
 if(tag===7||tag===8||tag===15||tag===10||tag===11||tag===27){
  const x=(a[0]+a[3])/160-c.x,z=(a[2]+a[5])/160-c.z;
  const side=c.u*z-c.v*x;
  if(tag===15)return side>0?19:18;
  // Keep each tail lens, its reversing window and gasket together.
  // The trim between them belongs to the cross-panel. The number
  // plate and the two lamps can all survive a hole in that panel.
  if(c.u*x+c.v*z<c.tail+.23){
   if(tag===10&&a[4]-a[1]<4)return 22;
   return side>0?21:20;
  }
  if(tag===7||tag===8||tag===10&&a[6]===56&&c.u*x+c.v*z>c.nose-.32&&Math.abs(side)>.3)return side>0?16:15;
 }
 if(tag>=18&&tag<=20&&a[6]!==47){
  const x=(a[0]+a[3])/160-c.x,z=(a[2]+a[5])/160-c.z;
  return c.u*z-c.v*x>0?14:13;
 }
 if(tag===21||tag===22||tag===1&&Math.abs(a[8]*density[a[6]]*.0125-6.21)<.001){
  const x=(a[0]+a[3])/160-c.x,z=(a[2]+a[5])/160-c.z;
  return c.u*z-c.v*x>0?5:4;
 }
 if(tag===5||tag===25){
  const x=(a[0]+a[3])/160-c.x,z=(a[2]+a[5])/160-c.z;
  return c.u*x+c.v*z>0?10:11;
 }
 if((tag===12||tag===28)&&a[6]!==29&&a[9]>0&&a[9]<=4)return 5+a[9];
 return 0;
}
function reference(n,table,templates){
 // Stock saloons arrive in a packed table. Borrow one span at a time
 // rather than expanding thousands into arrays just to read them once.
 // Hand-built coaches retain their own grouping and sparse attributes.
 const stock=!n.coach&&!n.own?n.table:null;
 const runs=stock?null:n.peek(),size=stock?n.size:runs.length;
 const span=stock?new Array(12):null;
 let sample;
 if(stock){
  for(let i=0;i<size;i++){
   const key=stock.kinds[stock.rest[n.from+i]][4];
   if(key>=2048&&(key&31)===4){sample=stock.write(n,i,span);break;}
  }
 }else sample=runs.find(a=>a[10]>=2048&&(a[10]&31)===4);
 if(!sample)return null;
 const slot=(sample[10]>>5)&31;
 const [x,z,u,v,W,nose,tail,roof,front,rear,A,C,base,cap,back,hood]=table.slice(slot*16,slot*16+16);
 const die=n.coach;
 if(!die&&W!==.938&&W!==.889&&W!==.908)return null;
 if(x!==n.drive.origin[0]||z!==n.drive.origin[2])return null;
 const c={x,y:n.drive.origin[1],z,u,v,W,nose,tail,roof,front,rear,A,C,base,cap,back,hood,slot,paint:die?.model.paint??sample[6]};
 // A different body style can supply its own local pressings. Reuse
 // the same stock matching, damage fallback and packet as the saloons.
 let forms;
 if(die){
  forms=templates.get(die.model);
  if(!forms){forms=die.make(die.model);templates.set(die.model,forms);}
 }else forms=saloonShapes(c,nose>2.46||c.paint===56||c.paint===35,templates);
 if(forms.length>groupMask)return null;
 let limit=1;while(limit<size*2)limit*=2;
 const raw=new Uint32Array(size*4),bins=new Uint16Array(limit),label=new Uint8Array(size),counts=new Uint16Array(forms.length+1);
 // Every lamp reaches fillProbe. On a parked car fillAirWalls exits
 // before reading bounds and fillProbe ignores other stock below
 // .014 m² (89.6 lattice squares). Moving cars keep the air cutoff.
 const blocked=new Uint16Array(counts.length),parked=new Uint16Array(counts.length);
 let at=0;
 for(let j=0;j<size;j++){
  const kind=stock?stock.kinds[stock.rest[n.from+j]]:null;
  const key=stock?kind[4]:runs[j][10];
  if(!(key>=2048)||((key>>5)&31)!==slot)continue;
  // Copy all six bounds and the six fields through the surface key.
  // Overwrite sparse fields too, so no previous axle or mark survives.
  if(stock){
   const source=(n.from+j)*6;
   for(let k=0;k<6;k++){span[k]=stock.form[source+k];span[k+6]=kind[k];}
  }
  const a=stock?span:runs[j];
  const k=die?die.group(a,c):group(a,c);if(!k||!forms[k-1])continue;
  const i=at*4;
  writeRun(raw,i,a);
  let h=hash(raw[i],raw[i+1],raw[i+2])&(limit-1);
  while(bins[h])h=(h+1)&(limit-1);
  const dx=a[3]-a[0],dy=a[4]-a[1],dz=a[5]-a[2],m=a[6];
  const area=Math.max(dx*dy,dy*dz,dz*dx),lamp=m===18||m===50||m===52||m===53;
  const wall=area>70||lamp,still=die?wall:area>=90||lamp;
  bins[h]=at+1;label[at++]=k|(wall?shadeFlag:0)|(still?parkedFlag:0);
  counts[k]++;if(wall)blocked[k]++;if(still)parked[k]++;
 }
 return {c,forms,raw,bins,label,counts,blocked,parked,at};
}
// Hashing only locates candidates. Resolve collisions with all four
// source words. A changed gauge, cut, scorch or absent span stays raw.
// Body number is deliberately ignored so a released panel can travel.
function match(p,part){
 const {raw,bins,label,counts,at}=part,limit=bins.length-1;
 const moving=p.id>1000000,blocked=moving?part.blocked:part.parked,flag=moving?shadeFlag:parkedFlag;
 const used=new Uint8Array(p.n),seen=new Uint8Array(at),left=counts.slice();
 const src=p.data;
 for(let k=0;k<p.n;k++){
  const i=k*4,w=src[i+3];if(!(w&128))continue;
  const x=src[i],y=src[i+1],z=src[i+2];
  let h=hash(x,y,z)&limit;
  for(;bins[h];h=(h+1)&limit){
   const j=bins[h]-1,q=j*4;
   if(seen[j]||x!==raw[q]||y!==raw[q+1]||z!==raw[q+2]||((w^raw[q+3])&matchMask))continue;
   seen[j]=1;used[k]=label[j];left[label[j]&groupMask]--;break;
  }
 }
 let mask=0,count=0,walls=0;
 for(let k=1;k<counts.length;k++)if(counts[k]&&!left[k]){mask|=1<<k;count+=counts[k];walls+=blocked[k];}
 if(!mask)return null;
 const shade=new Uint32Array(walls*4),other=new Uint32Array((p.n-count)*4);
 let a=0,b=0;
 for(let k=0;k<p.n;k++){
  const i=k*4;
  if(mask&(1<<(used[k]&groupMask))){
   if(!(used[k]&flag))continue;
   shade[a++]=src[i];shade[a++]=src[i+1];shade[a++]=src[i+2];shade[a++]=src[i+3];
  }else{
   other[b++]=src[i];other[b++]=src[i+1];other[b++]=src[i+2];other[b++]=src[i+3];
  }
 }
 return pack(part,p.id>1000000?p.id-1000000:0,mask,shade,other);
}
// The shell profile bit keeps the smooth point normals without the
// mixed stone pigment. The enamel bit and the full original pattern key
// give the two street lighting paths identical plate coordinates.
function pack({c,forms},body,mask,shade,other){
 const dir=c.v?(c.v>0?3:1):c.u>0?0:2;
 const x=c.u?0:2,z=2-x,sx=c.u||-c.v,sz=c.u||c.v;
 let vertices=0,faces=0;
 for(let k=0;k<forms.length;k++)if(mask&(2<<k)){
  vertices+=forms[k].points.length/3;faces+=forms[k].quads.length;
 }
 const points=new Float32Array(vertices*4),quads=new Uint32Array(faces),words=new Uint32Array(points.buffer);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 const high=(body>>12)<<31,low=(body&4095)<<20,slot=c.slot<<25;
 let v=0,f=0;
 for(let k=0;k<forms.length;k++)if(mask&(2<<k)){
  const shape=forms[k],p=shape.points,a=shape.quads,n=shape.normal[dir],base=v/4;
  for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],shape.lo[i]);hi[i]=Math.max(hi[i],shape.hi[i]);}
  for(let j=0,i=0;j<p.length;j+=3){
   points[v]=c.x+sx*p[j+x];points[v+1]=c.y+p[j+1];points[v+2]=c.z+sz*p[j+z];
   words[v+3]=n[i++]&0xffffff;v+=4;
  }
  for(let j=0;j<a.length;j+=4){
   const m=(a[j+1]>>>20)||c.paint,side=n[a[j]]>>>24;
   quads[f++]=(base+a[j])|(m<<20)|(side<<27)|high;
   quads[f++]=(base+(a[j+1]&0xfffff))|low;
   quads[f++]=(base+a[j+2])|slot;quads[f++]=base+a[j+3];
  }
 }
 // Transform the combined bounds with the same rounding as the points.
 const X=p=>Math.fround(c.x+sx*p[x])*80,Z=p=>Math.fround(c.z+sz*p[z])*80;
 const lower=[X(sx>0?lo:hi),Math.fround(c.y+lo[1])*80,Z(sz>0?lo:hi)];
 const upper=[X(sx>0?hi:lo),Math.fround(c.y+hi[1])*80,Z(sz>0?hi:lo)];
 return {points,quads,lo:lower,hi:upper,shade,other};
}
export function coachFit(site,templates=new Map()){
 if(!site.finishes?.length)return null;
 const byId=new Map(),bySlot=[];
 for(const n of site.nodes){
  if(!n.drive||n.drive.truck&&!n.coach)continue;
  const part=reference(n,site.finishes,templates);
  if(part){byId.set(n.id,part);bySlot[part.c.slot]=part;}
 }
 if(!byId.size)return null;
 return p=>{
  if(p.n<48)return null;
  let part=byId.get(p.id);
  if(!part&&p.id>1000000){
   // Find a detached component by an original press tag, never by
   // its live pose. Only a complete stock match can supply a skin.
   for(let i=3;i<p.n*4;i+=4){
    const w=p.data[i],m=w&127,t=(w>>>21)&31;
    if((w&128)&&(m===37&&(t===12||t===15)||m>=31&&m<=36||m===54||m===56)&&t>0&&t<29){
     part=bySlot[(w>>>26)&31];if(part)break;
    }
   }
  }
  return part?match(p,part):null;
 };
}
