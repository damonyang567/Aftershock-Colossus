// The native engine also draws the split spans. Recess them within the
// visible boards and legs, leaving the openings of each object clear.
// Values are local to the object; the lattice rounds to 25 mm on campus.
export function amenityStock(a,y,ceiling,list,rectangle){
 const {width:w,height:h,depth:d,tag}=a,D=.5*d;
 const C=Math.round(Math.cos(a.angle)),S=Math.round(Math.sin(a.angle));
 const body=(u,lo,v,width,hi,depth,density=.33)=>{
   const shape={x:a.x+C*u-S*v,z:a.z+S*u+C*v,w:S?depth:width,d:S?width:depth};
   const part=rectangle(shape,y+lo,Math.min(y+hi,ceiling-.076),a.core,density);
   list.push(part);
   return part;
 };
 if(tag==='bookcase'||tag==='pigeonholes'||tag==='clinical'){
   body(0,0,-D+.048,w-.054,h-.058,.062,.83);
 }else if(tag==='console'){
   body(0,0,-.025,w-.144,.532,d-.109,.19);
   body(0,.532,-.08,w*.771,.667+.424*w,.061,.34);
 }else if(tag==='writing'||tag==='vanity'){
   body(0,0,-D+.081,w-.184,h-.027,.061,.824);
   body(0,.71,.043,w-.093,.793,d-.137,.826);
 }else if(tag==='teaSet'){
   body(0,.666,0,1.19,.74,.74,.79);
   for(const t of [-1,1]){
     body(t*.477,0,0,.061,.666,.578,.78);
     body(t*.822,0,0,.391,.477,.481,.24);
   }
 }else if(tag==='hallChair'||tag==='poolBench'){
   const seat=tag==='hallChair';
   body(0,.387,seat?.022:0,w-.052,.448,seat?d-.158:d-.038,.81);
   // Two feet connect the seat to the floor. The back is supported
   // by the same seat, never a second mass occupying the same region.
   for(const side of [-1,1])body(side*w*.33,0,0,.051,.387,d-.203,.355);
   if(seat)body(0,.448,-D+.103,w-.056,h-.053,.102,.56);
 }else if(tag==='trolley'){
   body(-w*.5+.047,0,D-.049,.047,h-.104,.046,.85);
   body(0,h-.104,0,w-.047,h-.061,d-.047,.85);
 }else if(tag==='poolGear'){
   body(0,0,-D+.045,w-.061,h-.169,.051,.78);
 }else if(tag==='screen'){
   body(0,.341,0,w-.118,h-.043,.047,.41);
   body(w*.5-.069,0,0,.036,.341,.047,.81);
 }else{
   const H=tag==='plantpot'?.343:tag==='copier'?.969:tag==='water'?1.004:h-.035;
   const width=tag==='plantpot'?w*.711:w-.104;
   body(0,0,0,width,H,d-.133,.208);
 }
 return list;
}
