// Long-wave motion shared between the ocean surface and the five
// contact points on the hull. The frequencies follow deep-water
// dispersion (omega squared = g times the wave number).
import {smooth} from './floodplain.js';
export function swell(x,z,t){
 const gain=(.46+.54*smooth((z-52)/52))*(1-smooth((z-148)/35))*
  (1-smooth((Math.abs(x)-64)/60))*smooth((z+102)/9);
 const a=Math.sin(.154*x+.353*z-1.944*t);
 const b=Math.sin(-.527*x+.252*z-2.394*t);
 return gain*(.157*a+.081*b+.021*(a*a-.5));
}
export const swellGeometry=`
fn ripGround(p:vec2f,t:f32)->vec3f{
 let gain=(.46+.54*smoothstep(52.,104.,p.y))*(1.-smoothstep(148.,183.,p.y))*
  (1.-smoothstep(64.,124.,abs(p.x)))*smoothstep(-102.,-93.,p.y);
 let phase=vec2f(dot(p,vec2f(.154,.353)),dot(p,vec2f(-.527,.252)))-t*vec2f(1.944,2.394);
 let v=sin(phase);let dc=cos(phase)*vec2f(.157+.042*v.x,.081);
 let h=dot(v,vec2f(.157,.081))+.021*(v.x*v.x-.5);
 return gain*vec3f(h,-dc.x*vec2f(.154,.353)-dc.y*vec2f(-.527,.252));
}
`;
