// World marks on physical stock. Both aiming help and the HUD use these
// in metres, independent of glass shape, resolution or aim sensitivity.
export const marquee=[9.025,3.53,-14.75],cab=[13.55,.72,-17.15],crossing=[14.4,11.30,-29.125];
export const lobby=[5.36,1.47,-14.735],curb=[12.38,.48,-10.44],sign=[25.55,12.53,12.55],hotel=[-2.2,10.2,-14.75];
export const posts=Array.from({length:20},(_,j)=>[j===13||j===14?2.367:-10.6+4.2*(j>>2),1.49,-21.05+4.2*(j%4)]);
export const start=[14,.03,-8,Math.atan2(14-marquee[0],-8-marquee[2]),Math.atan2(marquee[1]-1.65,Math.hypot(14-marquee[0],-8-marquee[2]))];
export const retryView=[14,.03,-8,Math.atan2(14-cab[0],-8-cab[2]),-.105];
// Two pairs of approach lamps on the face of the elevated.
export const signals=[10.4375,19.45],signalY=7.175,signalZ=-27.1625;
export const inCatch=(x,y,z)=>x>22.18&&x<28.92&&y>11.30&&y<13.64&&z>12.48&&z<13.1;
// This sign has a sprung take-up. Fastest in mid-air, the winch
// brakes before the foot of the sign. It acts only through velocity.
// A release, a severed hook or a blocked flight still costs the swing.
export function haul(t,p,v,dt,line){
 const x=t.x-p.x,z=t.z-p.z,d=Math.max(.01,Math.hypot(x,z));
 const speed=Math.max(0,Math.min(24,Math.sqrt(Math.max(0,(d-1.94)*63)),(d-1.84)*6));
 const u=x/d*speed-v.vx,w=z/d*speed-v.vz,rate=Math.min(1,dt*46/Math.max(.01,Math.hypot(u,w)));
 v.vx+=u*rate;v.vz+=w*rate;
 const up=Math.min(14,(t.y-p.y-2.42)*3.9);
 v.vy+=Math.max(-dt*49,Math.min(dt*57,up+dt*16-v.vy));
 line.tension=Math.min(1,Math.max(.32,d*.18));
 line.slack=0;
 return d<2.23&&Math.hypot(v.vx,v.vz)<3.5||t.time>2.85;
}
