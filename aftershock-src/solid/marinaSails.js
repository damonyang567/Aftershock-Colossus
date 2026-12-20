// Dayboats at the outer moorings. Local z points along the keel to
// the bow, with the waterline at zero. The same shell takes impacts.
import {pen,stock,gauges} from './kit.js';

export function sloop(s,x,z,side,scale,paint,cloth,trim,name,water=-1.2){
 const p=pen(x,water,z,side);
 function d(a,b,c,e,f,g,m){
  return p(a*scale,b*scale,c*scale,e*scale,f*scale,g*scale,m);
 }
 function finish(part){
  const runs=stock(gauges(p.take(),'prop'));
  for(const a of runs){
   if(part==='canvas')a[8]=.012;
   else if(a[6]===34||a[6]===paint||a[6]===56)a[8]=.067;
  }
  s.add('prop',runs,null,0,{tag:name+' '+part});
 }
 // Fine entry, flared topsides, contrasting boot stripe and teak cap.
 function beam(v){
  const bow=Math.max(0,v+.65)/5.65,aft=Math.max(0,-v-.65)/4.35;
  return 1.55*(1-bow*bow*(1.16-.19*bow)-aft*aft*(.21+.23*aft*aft));
 }
 // The rails and cap need the most stations in the fine entrance.
 const station=j=>5-10*(1-j/steps)*(1-.30*j/steps);
 const steps=39;
 for(let j=0;j<steps;j++){
  const a=station(j),b=station(j+1),v=(a+b)*.5,w=beam(v);
  const rise=Math.max(0,v)/5,stern=Math.max(0,-v)/5;
  const sheer=.85+.239*rise*rise+.11*stern*stern;
  const stripe=.14+.11*rise*rise*rise+.05*stern*stern;
  d(-w*.68,-.71+.48*rise*rise+.28*stern*stern,a,w*.68,-.06,b,56);
  d(-w*.88,-.06,a,w*.88,stripe,b,34);
  d(-w*.95,stripe,a,w*.95,stripe+.067,b,trim);
  if(j===8||j===12||j===16||j===20){
   d(-w,stripe+.067,a,w,.43,b,paint);
   d(-w,.43,a,w,.588,b,56);
   d(-w,.588,a,w,sheer-.12,b,paint);
  }else d(-w,stripe+.067,a,w,sheer-.12,b,paint);
  d(-w-.031,sheer-.12,a,w+.031,sheer-.035,b,34);
  d(-w,sheer-.035,a,w,sheer,b,9);
  // Life lines follow each station, with a pulpit at the stem.
  for(const k of [-1,1]){
   const u=k*beam(a)*.96,r=k*beam(b)*.96;
   d(Math.min(u,r)-.024,sheer+.417,a,Math.max(u,r)+.024,sheer+.47,b,54);
   if(j%5===0||j===steps-1)d(u-.026,sheer-.04,a,u+.026,sheer+.43,a+.055,54);
  }
 }
 d(-.065,-1.5,-.85,.065,-.71,.86,11);
 d(-.19,-1.58,-1,.19,-1.47,1.12,56);
 // Cabin trunk, raised hatch, wraparound glazing and cockpit seats.
 d(-.97,.835,-1.78,.97,1.13,1.76,34);
 d(-.92,1.13,-1.71,.92,1.41,1.63,33);
 for(const v of [-1.71,-.68,.28,1.56])d(-.94,1.13,v,.94,1.41,v+.065,34);
 d(-.95,1.41,-1.8,.95,1.49,1.68,41);
 d(-.45,1.49,-1.46,.45,1.55,-.66,56);
 d(-.38,1.55,-1.39,.38,1.58,-.73,47);
 for(const k of [-1,1]){
  const h=k*.87;
  d(h-.22,.83,-4.16,h+.22,1.08,-1.85,34);
  d(h-.22,1.08,-4.16,h+.22,1.17,-1.85,39);
  d(h-.24,1.17,-4.16,h+.24,1.31,-4.02,cloth);
  d(h-.075,1.31,-4.14,h+.075,1.4,-3.99,k===1?53:52);
 }
 d(-.093,.84,-3.98,.093,1.39,-3.8,54);
 d(-.38,1.39,-3.98,.38,1.47,-3.8,40);
 // A three-panel stern ensign ripples outboard of the pushpit.
 d(-.047,.93,-4.89,.047,2.14,-4.81,54);
 d(-.064,2.14,-4.91,.064,2.21,-4.79,55);
 for(let j=0;j<12;j++){
  const u=j/12,edge=-4.89-.075*j;
  const fold=u*(1-u)*(1-2*u);
  d(fold-.042,1.55-.12*u+fold*.41,edge-.075,fold+.042,2.08-.12*u+fold*.41,edge,
    j<4?cloth:j<8?41:trim);
 }
 finish('hull');
 // Two spreaders, masthead pennant, boom and cardinal light.
 d(-.068,1.49,.39,.068,13.56,.54,54);
 d(-.065,2.63,-4.45,.065,2.77,.39,54);
 for(const y of [5.5,9.1])d(-.98,y,.405,.98,y+.067,.512,54);
 d(-.075,13.56,.39,.075,13.69,.54,18);
 for(let i=0;i<12;i++){
  const u=i/12,v=.39-u*1.41,w=.74*u*(1-u)*(1-2*u);
  d(w-.033,13.06+.175*u+.57*w,v-.1175,w+.033,13.51-.21*u+.57*w,v,i<3?trim:i<5?41:cloth);
 }
 // Tension the jib between the mast and stem. Short lengths of stay
 // above and below the luff keep the tack clear of the deck.
 for(let i=0;i<12;i++){
  const a=i/12,b=(i+1)/12;
  d(-.021,1.04+.54*a,4.93-.085*b,.021,1.58-.54*(1-b),4.975-.085*a,11);
  d(-.02,12.37+.65*a,.622-.131*b,.02,12.37+.65*b,.659-.131*a,11);
 }
 finish('rig');
 // A broad roach on the main and a narrow slot beside the jib.
 // Both sails belly to leeward, then flatten out at the head.
 const rows=78;
 for(let j=0;j<rows;j++){
  const t=(j+.5)/rows,camber=4*t*(1-t);
  const a=2.77+j*10.16/rows,b=2.77+(j+1)*10.16/rows;
  const main=.39-4.72*(1-t)-.42*camber;
  const u=.094*camber;
  let colour=t>.86||t<.058||t>.56&&t<.673?cloth:t>.695&&t<.74?trim:39;
  if(cloth===62)colour=t<.047||t>.81||t>.17&&t<.29?cloth:t>.08&&t<.123?trim:39;
  if(cloth===31)colour=t>.67||t<.12?cloth:t>.55&&t<.63?trim:39;
  // A two-tone racing diamond is stitched into the white panel.
  if(j>=27&&j<38){
   const half=.085+.112*(5-Math.abs(32-j)),mid=-.99+.021*(j-32);
   d(u-.039,a,main,u+.039,b,mid-half,colour);
   d(u-.039,a,mid-half,u+.039,b,mid+half,j<32?trim:cloth);
   d(u-.039,a,mid+half,u+.039,b,.39,colour);
  }else d(u-.039,a,main,u+.039,b,.39,colour);
  if(t<.97)d(u-.04,a,main-.093,u+.04,b,main,trim);
  const lower=1.58+10.79*j/rows,upper=1.58+10.79*(j+1)/rows;
  const fore=.56+4.26*(1-t)-.067*camber;
  const v=.258*camber;
  d(v-.038,lower,.56+.89*(1-t)-.31*camber,v+.038,upper,fore,t<.13||t>.82?cloth:41);
  d(v-.042,lower,fore,v+.042,upper,fore+.089,trim);
 }
 finish('canvas');
 // White mooring ball with a contrasting equatorial stripe and eye.
 for(let j=0;j<10;j++){
  const h=(j-4.5)*.056,r=Math.sqrt(.28*.28-h*h);
  d(-r,h+.05,6.14-r,r,h+.106,6.14+r,j>4&&j<8?cloth:41);
 }
 d(-.044,.34,6.1,.044,.445,6.18,54);
 for(let j=0;j<16;j++){
  const a=j/16,b=(j+1)/16;
  d(-.02,1.07-.68*b,4.93+1.21*a,.02,1.111-.68*a,4.93+1.21*b,40);
 }
 finish('mooring');
}

export function sails(s){
 sloop(s,-34,113,0,.94,33,38,31,'Calypso');
 sloop(s,-47,124,1,1.09,35,62,33,'Laguna');
 sloop(s,-38,137,3,.83,34,31,38,'Sol');
}
