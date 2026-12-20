// Put the chair on the open side of its desk. Positions are shared
// between the renderer and solver. Only use space inside this room.
const tables=new Set(['pupil','desk','computer','meal','bench']);
const overlaps=(a,b,gap)=>Math.abs(a.x-b.x)<(a.w+b.w)*.5+gap&&Math.abs(a.z-b.z)<(a.d+b.d)*.5+gap;
export function splitSeats(layer,items,solids){
 const seats=[],zones=layer.rooms.map(()=>[]);
 for(const a of items)zones[a.k].push(a);
 for(let k=0;k<layer.rooms.length;k++){
   const r=layer.rooms[k],area={x:r.x,z:r.z,w:r.spin?r.d:r.w,d:r.spin?r.w:r.d};
   const room=zones[k],fixed=solids.filter(v=>overlaps(area,v,.15));
   const avoid=fixed.concat(room);
   for(const a of room){
     const tag=a.tag;if(!tables.has(tag))continue;
     a.separateSeats=true;
     const meal=tag==='meal',lab=tag==='bench',computer=tag==='computer',desk=tag==='desk';
     const office=computer||desk;
     const n=desk?1:Math.max(1,Math.floor(a.width/(computer?1.12:lab?1.5:meal?.865:.735))),pitch=a.width/n;
     const c=Math.cos(a.angle),s=Math.sin(a.angle),spin=Math.abs(s)>.5;
     const width=office?.483:.427,depth=.448;
     for(let i=0;i<n;i++){
       if(lab&&i%2===1)continue;
       for(const sign of meal?[-1,1]:desk?[-Math.sign(a.variant||1),Math.sign(a.variant||1)]:[-1]){
         const x=(i+.5)*pitch-a.width*.5+(desk?.123:0),z=sign*(a.depth*.5+.247);
         const seat={seat:true,x:0,z:0,w:spin?depth:width,d:spin?width:depth,tag:office?'officeChair':meal?'canteenChair':'classChair',
            width,height:meal?.814:.851,depth,angle:a.angle,core:office?8:9,variant:sign,k,rank:i,lab};
         let fit=false;
         for(const du of [0,.093,-.093,.177,-.177,.31,-.31,.422,-.422,.532,-.532]){
           if(Math.abs(x+du)+width*.5>a.width*.5+.017)continue;
           seat.x=a.x+(x+du)*c-z*s;seat.z=a.z+(x+du)*s+z*c;
           if(Math.abs(seat.x-r.x)+seat.w*.5>area.w*.5-.012||Math.abs(seat.z-r.z)+seat.d*.5>area.d*.5-.012)continue;
           if(avoid.some(b=>overlaps(seat,b,.019)))continue;
           fit=true;break;
         }
         if(!fit)continue;
         seats.push(seat);avoid.push(seat);
         if(desk){a.variant=-sign;break;}
       }
     }
   }
 }
 items.push(...seats);
}
// A backrest meets the cushion, which sits on a short underframe.
// All coordinates are rounded by the same builder as the floor.
// Open space under the overhanging lip remains targetable.
export function chairStock(a,h,list,rectangle){
 const office=a.tag==='officeChair',spin=Math.abs(Math.sin(a.angle))>.5;
 const c=Math.cos(a.angle),s=Math.sin(a.angle);
 const part=(l,u,x0,z0,w,d,m,density)=>{
   const x=a.x+c*x0-s*z0,z=a.z+s*x0+c*z0;
   list.push(rectangle({x,z,w:spin?d:w,d:spin?w:d},h+l,h+u,m,density));
 };
 if(office){
   part(0,.065,0,0,.353,.067,11,.29);
   part(.065,.425,0,0,.059,.061,11,.44);
 }else{
   // Two side supports leave the middle clear down to the tile.
   for(const side of [-1,1])part(0,.425,side*.164,0,.037,.099,11,.27);
 }
 part(.425,.467,0,0,a.width-.037,.406,a.core,office?.81:1.48);
 part(.467,a.height-.014,0,a.variant*.18,a.width-.043,.036,a.core,office?.76:1.25);
 return list;
}
