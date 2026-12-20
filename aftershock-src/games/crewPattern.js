// Spawn stores a completed mesh per discrete equipment choice. Their bodies
// share the exact same vertex stream. Keep one local copy per requested cut,
// independent of identity, pose, weapon finish, map or number of people.
import {crewBody} from './crewBody.js';
const patterns=[];
const pageSize=8192; // 1,024 vertices per 32 KiB page
export function cachedCrewBody(m,tier,weapon,slot=0){
 // The runner's open fingers are unique to one close mesh. Let the native
 // mesh cache keep it instead of making a second copy of the full uniform.
 if(tier===0&&weapon===11)return crewBody(m,tier,weapon);
 const pattern=patterns[tier];
 if(pattern&&pattern.build===crewBody){
  const pages=pattern.pages;
  for(let j=0;j<pages.length;j++){
   const data=pages[j],end=j===pages.length-1?pattern.end:pageSize;
   for(let k=0;k<end;k+=8)
    m.vertex(data[k],data[k+1],data[k+2],data[k+3],data[k+4]+slot,data[k+5],data[k+6],data[k+7]);
  }
  return;
 }
 // Forward the first draw as we collect it, without a second traversal or
 // a temporary boxed array. Position, part and normal are native float32.
 const pages=[];
 let page,at=pageSize,enabled=true;
 crewBody({vertex(x,y,z,paint,joint,nx,ny,nz){
  m.vertex(x,y,z,paint,joint+slot,nx,ny,nz);
  if(!enabled)return;
  if(at===pageSize){
   try{page=new Float32Array(pageSize);}
   catch(error){
    if(!(error instanceof RangeError))throw error;
    enabled=false;pages.length=0;page=null;return;
   }
   pages.push(page);at=0;
  }
  page[at++]=x;page[at++]=y;page[at++]=z;
  page[at++]=paint;page[at++]=joint;
  page[at++]=nx;page[at++]=ny;page[at++]=nz;
 }},tier,weapon);
 if(enabled)patterns[tier]={build:crewBody,pages,end:at};
}
