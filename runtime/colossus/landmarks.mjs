// All structures below are real 1/80 m spans in the structural frame's
// roof seat. Scenery is never used as a replacement for a destructible
// landmark. Remove overlapping cells before computing the dead load.
import {pen,stock,cylinder,letters} from '../../aftershock-src/solid/kit.js';
export const THEMES=Object.freeze([
  {name:'港区热电站',en:'POWER',wall:26,accent:32,edge:43,night:52},
  {name:'北岸信号塔',en:'RADIO',wall:28,accent:33,edge:54,night:50},
  {name:'棱镜大厦',en:'PRISM',wall:35,accent:62,edge:11,night:50},
  {name:'花园钟楼',en:'CLOCK',wall:7,accent:60,edge:25,night:18},
  {name:'中央城区',en:'CITY',wall:20,accent:33,edge:51,night:18},
  {name:'东港灯塔',en:'PORT',wall:34,accent:32,edge:29,night:18},
  {name:'西街水塔',en:'WATER',wall:25,accent:35,edge:26,night:18},
  {name:'南城影院',en:'CINEMA',wall:27,accent:32,edge:55,night:52},
  {name:'云顶酒店',en:'HOTEL',wall:33,accent:55,edge:11,night:18}
]);
export function markWards(lots,plan,counts){
  const order=counts.slice(),chosen=new Map();
  for(const lot of lots){
    if(lot.park)continue;
    const ward=lot.zone,index=order[ward]++;
    if(ward===4||lot.waterfront)continue;
    const {cx,cz}=plan.sectors[ward];
    const score=Math.hypot(cx-lot.cx,cz-lot.cz)+(lot.pair||!lot.twin&&index%9===1?0:400);
    if(!chosen.has(ward)||chosen.get(ward).score>score)chosen.set(ward,{lot,score});
  }
  for(const {lot} of chosen.values())lot.signature=true;
}

function mast(d,x,y,z,h){
  for(let i=0;i<5;i++){
    const r=.1875-.024*i;
    d(x-r,y+h*i/5,z-r,x+r,y+h*(i+1)/5,z+r,i%2?41:32);
  }
  d(x-.172,y+h,z-.172,x+.172,y+h+.33,z+.172,52);
}
function marquee(d,label,y,z,w,hue,lettersColor){
  const pitch=Math.min(.31,w*1.77/(label.length*6-1)),height=7*pitch+.83;
  d(-w,y,z-.34,w,y+height,z,hue);
  d(-w-.09,y-.11,z-.39,w+.09,y,z+.095,11);
  d(-w-.072,y+height,z-.35,w+.072,y+height+.116,z+.12,54);
  d(-w+.18,y+.094,z,w-.18,y+.17,z+.063,lettersColor);
  d(-w+.18,y+height-.17,z,w-.18,y+height-.094,z+.063,lettersColor);
  letters(d,label,0,y+.415,z,pitch,lettersColor,1,.101);
}
function flues(d,w){
  for(const j of [-1,1]){
    const x=j*Math.min(2.86,w*.54),h=2.086;
    cylinder(d,x,0,0,1.73,2.17,43,12);
    for(let i=0;i<7;i++){
      const r=1.361-.086*i,y=2.17+i*h;
      cylinder(d,x,y,0,r,h,i%2?41:32,10);
    }
    const head=2.17+7*h;
    cylinder(d,x,head,0,1.009,.481,29,11,.54);
    cylinder(d,x,head+.482,0,.93,.103,52,10,.67);
    d(x-.078,0,1.461,x+.078,head-.36,1.58,11);
    for(let i=0;i<15;i++)d(x-.35,.81+i,1.438,x+.35,.904+i,1.641,54);
  }
  d(-3.81,7.18,-.5,3.81,7.48,.5,11);
  d(-3.81,8.31,.459,3.81,8.39,.531,23);
  for(let j=-3;j<=3;j++)d(j-.038,7.48,.46,j+.038,8.31,.532,23);
}
function radio(d){
  d(-2.62,0,-2.51,2.62,2.64,2.51,33);
  d(-2.76,2.64,-2.65,2.76,3.03,2.65,54);
  for(let i=0;i<5;i++){
    const n=2.28-.376*i,y=3.03+i*2.61;
    for(const a of [-1,1])for(const b of [-1,1]){
      d(n*a-.134,y,n*b-.134,n*a+.134,y+2.38,n*b+.134,i%2?41:32);
    }
    d(-n-.29,y+2.38,-n-.29,n+.29,y+2.61,n+.29,11);
  }
  cylinder(d,0,10.86,0,2.433,.68,36,10);
  cylinder(d,0,11.54,0,2.459,.16,50,10);
  for(const s of [-1,1]){
    d(s*2.04-.185,11.64,-.32,s*2.04+.185,14.27,.32,41);
    d(-.32,11.64,s*2.04-.18,.32,14.27,s*2.04+.18,41);
  }
  mast(d,0,16.08,0,6.1);
}
function prism(d,w,z){
  const r=Math.min(w,z)-.82;
  for(let i=0;i<7;i++){
    const v=r*(1-.112*i),y=i*1.738;
    d(-v,y,-v,v,y+1.58,v,33);
    d(-v-.042,y+1.58,-v-.042,v+.042,y+1.738,v+.042,i===6||i===3?50:62);
    for(const s of [-1,1]){
      const x=(v-.262)*s;
      d(x-.12,y,v,x+.12,y+1.58,v+.147,54);
      d(x-.12,y,-v-.147,x+.12,y+1.58,-v,54);
      d(-v-.15,y,x-.12,-v,y+1.58,x+.12,54);
      d(v,y,x-.12,v+.15,y+1.58,x+.12,54);
    }
  }
  mast(d,0,12.166,0,6.72);
}
function clock(d,x,y,z){
  d(-3.527,0,-3.527,3.527,1.286,3.527,51);
  d(-3.204,1.286,-3.204,3.204,8.83,3.204,7);
  d(-3.56,8.83,-3.56,3.56,9.18,3.56,25);
  for(const a of [-1,1])for(const b of [-1,1]){
    d(3.27*a-.204,1.286,3.27*b-.204,3.27*a+.204,8.83,3.27*b+.204,28);
  }
  for(let i=0;i<10;i++){
    const h=3.786-.348*i;
    d(-h,9.18+i*.493,-h,h,9.18+(i+1)*.493,h,60);
  }
  mast(d,0,14.11,0,2.4);
  const out=d.take();
  for(let k=0;k<4;k++){
    const b=pen(x,y,z,k);
    for(let j=-9;j<=9;j++){
      const r=Math.sqrt(2.22**2-(j*.222)**2);
      b(-r,5.4+j*.222-.111,3.204,r,5.4+j*.222+.111,3.334,18);
    }
    for(let j=0;j<12;j++){
      const u=Math.sin(j*Math.PI/6)*1.823,v=5.4+Math.cos(j*Math.PI/6)*1.823;
      b(u-.088,v-.108,3.334,u+.088,v+.108,3.412,29);
    }
    for(let j=0;j<7;j++){
      const u=j*.157,v=5.4+j*.148;
      b(-u-.141,v-.095,3.334,-u+.141,v+.14,3.431,29);
    }
    b(-.116,5.273,3.334,.116,7.031,3.449,11);
    b(-.17,5.23,3.449,.17,5.57,3.549,55);
    out.push(...b.take());
  }
  return out;
}
function beacon(d){
  for(let j=0;j<5;j++){
    const r=2.917-j*.267;
    cylinder(d,0,j*2.04,0,r,2.04,j%2?32:41,18);
  }
  cylinder(d,0,10.2,0,2.747,.54,11,16);
  cylinder(d,0,10.74,0,1.348,2.33,18,16);
  for(let i=0;i<8;i++){
    const x=1.392*Math.sin(i*.785398),z=1.392*Math.cos(i*.785398);
    d(x-.097,10.74,z-.097,x+.097,13.07,z+.097,29);
  }
  cylinder(d,0,13.07,0,2.16,.46,29,14);
  cylinder(d,0,13.53,0,1.52,.74,32,12);
  cylinder(d,0,14.27,0,.738,.72,32,10);
  mast(d,0,14.99,0,2.32);
}
function reservoir(d,w,z){
  const r=Math.min(3.927,Math.min(w,z)-1.3);
  for(const j of [-1,1])for(const k of [-1,1]){
    const x=j*r*.56,v=k*r*.56;
    d(x-.173,0,v-.173,x+.173,6.17,v+.173,11);
  }
  for(let i=0;i<2;i++)cylinder(d,0,2.11+i*2.74,0,r*.892,.24,29,12,r*.68);
  cylinder(d,0,6.17,0,r+.2,.28,11,18);
  for(let i=0;i<4;i++){
    cylinder(d,0,6.45+i*1.375,0,r,1.17,8,18);
    cylinder(d,0,7.62+i*1.375,0,r+.068,.205,11,18);
  }
  for(let i=0;i<6;i++)cylinder(d,0,11.95+i*.387,0,r*(1-.147*i)+.26,.387,60,18-i*2);
}
function cinema(d,w,z){
  const a=w-.89;
  for(const s of [-1,1]){
    const x=(a-.648)*s;
    d(x-.183,0,-.31,x+.183,3.83,.31,11);
    d(x-.183,0,.21,x+.183,1.02,3.536,29);
    d(x-.52,4.3,-.72,x+.52,8.7,.53,32);
    d(x-.28,8.7,-.41,x+.28,10.2,.313,18);
  }
  marquee(d,'CINEMA',3.83,.2,a,32,18);
  d(-2.41,6.29,-.51,2.41,7.32,-.04,55);
  for(let j=-3;j<=3;j++){
    const h=9.81-Math.abs(j)*.72;
    d(j*.56-.203,7.32,-.31,j*.56+.203,h,.144,55);
    d(j*.56-.142,h,.027,j*.56+.142,h+.231,.144,52);
  }
}
function hotel(d,w,z){
  const x=w-.86,v=z-1.12;
  for(const a of [-1,1])for(const b of [-1,1]){
    const m=(x-.93)*a,n=(v-.76)*b;
    d(m-.23,0,n-.23,m+.23,4.85,n+.23,11);
  }
  d(-x,4.85,-v,x,5.276,v,55);
  d(-x,5.276,-v,x,5.443,v,18);
  d(-x+.31,5.443,-v+.31,x-.31,8.53,v-.31,33);
  for(const k of [-1,1]){
    for(let i=0;i<=5;i++){
      const u=(x-.61)*(i/2.5-1);
      d(u-.108,5.443,v-.31,u+.108,8.53,v-.137,55);
      d(u-.108,5.443,-v+.137,u+.108,8.53,-v+.31,55);
    }
  }
  d(-x-.19,8.53,-v-.19,x+.19,8.93,v+.19,11);
  d(-x-.072,8.93,-v-.072,x+.072,9.071,v+.072,18);
  marquee(d,'HOTEL',9.18,v-.67,Math.min(5.23,x-.64),11,18);
  mast(d,-x+.41,9.071,-v+.37,6.47);
}

export function crown(lot,x,y,z,w,depth){
  const side=lot.cz>0?2:0;
  const d=pen(x,y,z,side);
  switch(lot.zone){
    case 0:flues(d,w);break;
    case 1:radio(d);break;
    case 2:prism(d,w,depth);break;
    case 3:return stock(clock(d,x,y,z));
    case 5:beacon(d);break;
    case 6:reservoir(d,w,depth);break;
    case 7:cinema(d,w,depth);break;
    case 8:hotel(d,w,depth);break;
    default:return [];
  }
  return stock(d.take());
}
