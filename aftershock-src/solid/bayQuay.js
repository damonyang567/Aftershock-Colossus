// Local +Z points out over the channel. Leave gaps between lookout
// rails for boarding, and end the stone facing short of each stair.
import {pen,gauges} from './kit.js';
import {sequence} from './matter.js';

function lifeRing(d){
 // Project the ring landward of the cables, on two cradles off the
 // centre post. The four reflective wraps stand proud of the canvas.
 for(const y of [.425,1.025])d(-.0375,y,-.125,.0375,y+.05,-.0375,55);
 for(let i=0;i<20;i++){
  const y=.375+i*.0375,v=y+.01875-.75;
  const a=Math.sqrt(.375**2-v*v),b=Math.sqrt(Math.max(0,.225**2-v*v));
  const wrap=Math.abs(v)>.1375&&Math.abs(v)<.25;
  const face=wrap?-.2625:-.2375,paint=wrap?39:38;
  if(!b)d(-a,y,face,a,y+.0375,-.125,paint);
  else{
   d(-a,y,face,-b,y+.0375,-.125,paint);
   d(b,y,face,a,y+.0375,-.125,paint);
  }
 }
 // A rescue cross above the ring is readable down the esplanade.
 d(-.0375,1.025,-.0375,.0375,1.1625,.0375,35);
 d(-.175,1.1625,-.0625,.175,1.5125,.0625,32);
 for(const e of [-1,1]){
  const v=e*.075;
  d(-.0375,1.2125,v-.0125,.0375,1.4625,v+.0125,41);
  for(const u of [-.08125,.08125])d(u-.04375,1.3,v-.0125,u+.04375,1.375,v+.0125,41);
 }
}
function lookout(s,e,z,rescue){
 const d=pen(18.19*e,.15,z,e===1?3:1);
 // The long west run stops short of both the bridge and boarding stair.
 const posts=e<0&&z===55?[-7.4,-5.2,-3,0,3,5.6,8.2,10.8,13.5]:[-3,0,3];
 for(const u of posts){
  d(u-.1375,0,-.1375,u+.1375,.0625,.1375,29);
  d(u-.0875,.0625,-.0875,u+.0875,.1375,.0875,35);
  d(u-.0375,.1375,-.0375,u+.0375,.925,.0375,35);
  d(u-.1,.925,-.1,u+.1,.975,.1,55);
  d(u-.075,.975,-.075,u+.075,1.025,.075,35);
 }
 for(let k=1;k<posts.length;k++){
  const a=posts[k-1]+.0375,b=posts[k]-.0375;
  d(a,.15,-.0375,b,.2,.0375,35);
  // The cable stops at its swaged terminal. Alternate the tensioning
  // end so the fittings sit in pairs on the long West Quay railing.
  for(const y of [.35,.5125,.675]){
   const sleeve=k%2?a:b-.1125;
   d(sleeve,y-.0125,-.025,sleeve+.1125,y+.0375,.025,55);
   d(k%2?a+.1125:a,y,-.0125,k%2?b:b-.1125,y+.025,.0125,36);
  }
  d(a,.8375,-.0375,b,.875,.0375,29);
  d(a,.875,-.05,b,.925,.05,9);
 }
 if(rescue)lifeRing(d);
 else{
  d(-.1125,1.025,-.1125,.1125,1.075,.1125,29);
  d(-.0875,1.075,-.0875,.0875,1.2875,.0875,18)[10]=3;
  d(-.1375,1.2875,-.1375,.1375,1.3375,.1375,35);
  d(-.075,1.3375,-.075,.075,1.4,.075,55);
 }
 const runs=gauges(d.take(),'prop');
 for(const a of runs){
  if(a[6]===35||a[6]===29||a[6]===55)a[8]=.18;
  if(a[6]===32||a[6]===18)a[8]=.055;
 }
 s.add('prop',runs,null,0,{tag:rescue?'Rescue rail':'Harbour lookout'});
}

// Offset the exposed facets of each boulder toward the ends of the
// crescent. Keep the dark tide stain just above the -1.2 m waterline.
function outcrop(s,e,z){
 const r=sequence(739*z+91357*e),d=pen(18*e,0,z,e===1?3:1);
 const half=z===22?3.65:3.65+r()*1.48;
 const edges=[-half];
 for(let i=1;i<9;i++)edges.push(half*((i+r()*.48-.24)/4.5-1));
 edges.push(half);
 for(let j=0;j<9;j++){
  const a=edges[j],b=edges[j+1],w=b-a,t=(a+b)/2/half;
  const arc=Math.sqrt(1-t*t),reach=.42+arc*(1.48+.8*r());
  const height=-1.22+arc*(.52+r()*.98);
  const stone=[20,16,51,20,44][Math.floor(r()*5)];
  const lip=-1.19+.15*r(),foot=.3125;
  d(a,-3,foot,b,lip,reach,43);
  const left=a+.09*r()*w,right=b-.16*r()*w;
  const shoulder=lip+(height-lip)*.58;
  d(left,lip,foot,right,shoulder,reach*(.78+.14*r()),j%3===1?44:stone);
  const rim=.51+.16*r(),offset=t*.085*w;
  d(left+.1*w+offset,shoulder,.375,right-.1*w+offset,height,reach*rim,stone);
  const cap=height+.08+r()*.18;
  d(left+.2*w+offset,height,.425,right-.23*w+offset,cap,reach*(rim-.09),r()<.23?59:stone);
  if(j%3===1){
   const end=reach+.29+r()*.34;
   d(a+.1*w,-3,reach,b-.27*w,-1.17+r()*.3,end,16);
  }
 }
 s.add('road',d.take(),null,0,{pinned:true,tag:'Tidal rocks'});
}

// Read the decimetres from the water. The staff and rub strips stay
// inside the 30 cm fender line, clear of the foot of the boarding steps.
function tideStaff(d,u){
 d(u-.1,-1.45,.0875,u+.1,-.2625,.125,33);
 d(u-.075,-1.4,.125,u+.075,-.3,.1375,41);
 for(let i=0;i<11;i++){
  const y=-1.4+i*.1;
  d(u-.075,y,.1375,u+(i%5===0?.075:.0125),y+.05,.15,i<5?32:33);
 }
}
function facing(s,e,a,b){
 const d=pen(e*18,0,0,e===1?3:1);
 const n=Math.ceil((b-a)/2.28),pitch=(b-a)/n,lo=Math.min(a*e,b*e);
 // Three drip edges catch the light above a wet slate toe. Each
 // limestone coping block has a narrow open joint at the next stone.
 d(lo,-1.65,0,lo+b-a,-.975,.0875,43);
 d(lo,-.975,0,lo+b-a,-.175,.0875,20);
 d(lo,-.2625,.0875,lo+b-a,-.175,.15,51);
 for(let i=0;i<n;i++){
  const u=lo+pitch*i;
  d(u,-.175,0,u+pitch-.025,.15,.175,(i*7+Math.round(a))%5===0?51:28);
  if(i%3!==1)continue;
  // A timber wale on a rusted shoe, rubber jacket and two zinc studs.
  d(u-.15,-1.5375,.0875,u+.15,-.2625,.2,40);
  d(u-.15,-.2625,.175,u+.15,.15,.2,40);
  d(u-.1625,-.475,.2,u+.1625,-.3375,.25,30);
  d(u-.1625,-1.2875,.2,u+.1625,-.475,.3,37);
  for(const k of [-1,1])d(u+k*.1-.025,-.4375,.25,u+k*.1+.025,-.3875,.275,54);
  d(u-.1625,-.3375,.2,u+.1625,-.2875,.2375,54);
 }
 if(a===-72||a===-20||a===43)tideStaff(d,e*(b-.8));
 s.add('road',d.take(),null,0,{pinned:true,tag:'Quay facing'});
}

export function bayQuay(s){
 for(const e of [-1,1]){
  for(const z of e<0?[-84,-53,-32,-6,24,50,78]:[-88,-62,-39,4,22,55,73])outcrop(s,e,z);
  for(const [a,b] of [[-96,-76.4],[-72,-24.4],[-20,13.6],[18,29],[43,62.6],[67,87]])facing(s,e,a,b);
  for(const z of [-84,-60,-31,-10,7,24,55,76])lookout(s,e,z,[-60,-10,24,76].includes(z));
 }
}
