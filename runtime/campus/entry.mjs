import {byKey,ENTRY_START,CELLS} from './records.mjs';
import {plans} from './entryPlans.mjs';
import {baseY} from './spaces.mjs';

const faces=[[0,1],[1,0],[0,-1],[-1,0]];
export const entries=[],entryFor=[];
export const jamb=1,panel=64,threshold=1,soffit=95,head=101;
export const stopped=128,opening=64,travelMask=63;
for(const [id,side,x,z,w,back,front,leaf,stand,inside] of plans){
 const f=byKey.get(id),[nx,nz]=faces[side],slot=ENTRY_START+f.index;
 const floor=Math.round(baseY(f,0)*CELLS);
 const d={f,slot,nx,nz,side,x,z,w,back,front,leaf,stand,inside,floor,
    width:w/CELLS,length:w-2,angle:Math.atan2(-nx,nz),
    cx:(x+leaf*nx)/CELLS,cy:floor/CELLS,cz:(z+leaf*nz)/CELLS};
 entries.push(d);entryFor[f.index]=d;
}
export function entryPosition(d,v,u=0){
 return [(d.x+d.nz*u+d.nx*v)/CELLS,(d.z-d.nx*u+d.nz*v)/CELLS];
}
// Real cell coordinates for the box in the doorway's tangent / up / outward axes.
export function entryRun(d,l,y,b,r,Y,t,mat=6,mass=1){
 const {x,z,nx,nz,floor}=d;
 const x1=x+l*nz+b*nx,x2=x+r*nz+t*nx,z1=z-l*nx+b*nz,z2=z-r*nx+t*nz;
 const a=[Math.min(x1,x2),y+floor,Math.min(z1,z2),Math.max(x1,x2),Y+floor,Math.max(z1,z2),mat];
 if(mass!==1)a[8]=mass;
 return a;
}
// Both sides operate the same switch. Keep the action local to the
// street or ground floor, including when the player is just inside.
export function nearEntry(d,x,y,z){
 const dx=x-d.cx,dz=z-d.cz;
 return y>=d.cy+.18&&y<d.cy+2.89&&Math.abs(dx*d.nz-dz*d.nx)<d.width+2.04&&
        Math.abs(dx*d.nx+dz*d.nz)<=5.15;
}
export function inRunner(d,x,y,z){
 const dx=x-d.cx,dz=z-d.cz;
 return Math.abs(dx*d.nz-dz*d.nx)<2*d.width+.34&&
        Math.abs(dx*d.nx+dz*d.nz)<.59&&y>=d.cy-.1&&y<d.cy+4.23;
}
