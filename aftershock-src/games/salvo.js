// Lift occupied lanes in a fan outside the centre of the sight.
// A later car needs room for its actual wheelbase and its pitch as
// it swings behind the first pair. Units are metres and solver ticks.
const sockets=[
 [ 3.58,8.59, .54,  .0, .0],
 [-3.53,8.49, .47,-2.46,-.44],
 [ 5.68,10.76,3.82,2.27, .63],
 [-5.8,10.86,3.93,-3.84,2.64],
 [ .19,11.18,3.58, .4,3.37]
];
export const places=sockets.length;
export function hook(e,slot){
 const s=sockets[slot],h=1/Math.max(.2,Math.sqrt(e.dx*e.dx+e.dz*e.dz));
 return [e.ox+e.dx*s[1]-e.dz*s[0]*h,
  e.oy+Math.max(-.18,e.dy*s[1])+s[2],
  e.oz+e.dz*s[1]+e.dx*s[0]*h];
}
// Place each mark on the same physical plane. A gap opened by the
// first car must not retarget its followers at the far end of town.
export function spread(e,d,slot){
 const s=sockets[slot],h=1/Math.max(.2,Math.sqrt(e.dx*e.dx+e.dz*e.dz));
 const drift=Math.min(1,d/14);
 return [e.ox+e.dx*d-e.dz*s[3]*drift*h,e.oy+e.dy*d+s[4]*drift,e.oz+e.dz*d+e.dx*s[3]*drift*h];
}
export function group(owner,start){
 return {owner,next:start+12,slots:1,waiting:[],weight:0};
}
export const stamp=(seed,n)=>(seed^Math.imul(n,0x9e3779b9))>>>0;

// Apply a restoring moment while the load hangs in the sling. We
// never write an orientation. Contact and inertia still win near a
// building or when the car crosses another moving vehicle.
export function steady(g,e,age){
 const b=g.body,r=b.r;
 const inv=1/Math.max(.26,Math.sqrt(e.dx*e.dx+e.dz*e.dz));
 const dx=e.dx*inv,dz=e.dz*inv;
 const j=b.hx>=b.hz?0:6;
 const skew=(g.slot&1?-.27:.26)+.056*Math.sin(age*.041);
 const U=-dz+dx*skew,V=dx+dz*skew;
 if(g.face==null)g.face=r[j]*U+r[j+2]*V<0?-1:1;
 const turn=(r[j+2]*U-r[j]*V)*g.face;
 const lift=Math.min(1,age*.067);
 const cant=.062*Math.sin(age*.069+g.slot*1.53);
 b.wx=b.wx*.757+(-r[5]+cant*dz)*1.74*lift;
 b.wy=b.wy*.795+turn*1.16*lift;
 b.wz=b.wz*.757+(r[3]-cant*dx)*1.74*lift;
}
