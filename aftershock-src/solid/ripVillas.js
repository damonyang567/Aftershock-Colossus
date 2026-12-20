// A run of west-bank villas. Local d faces the inlet. The broad east
// eave, glazed lounge, pool coping and gallery are all cuttable pieces.
import {pen,stock,cylinder,gauges} from './kit.js';
import {merge} from './runs.js';
import {sequence} from './matter.js';
function put(s,d,f,k,l,bay=0,tag=''){
 return s.add(k,merge(stock(gauges(d.take(),k))),f,l,{bay,tag});
}
function planting(s,d,f,u,y,v,l,seed){
 const rng=sequence(seed);
 d(u-.495,y,v-.49,u+.495,y+.53,v+.49,28);
 d(u-.43,y+.53,v-.43,u+.43,y+.59,v+.43,2);
 d(u-.087,y+.59,v-.075,u+.087,y+2.08,v+.075,15);
 for(let j=0;j<35;j++){
  const a=u+rng()*1.13-.565,b=v+rng()*1.13-.565,h=y+1.55+rng()*1.23;
  d(a-.24,h,b-.23,a+.24,h+.43,b+.23,[58,42,14][j%3]);
 }
 for(let i=0;i<14;i++){
  const a=u+rng()*.64-.32,b=v+rng()*.64-.32;
  d(a-.11,y+.59,b-.105,a+.11,y+.89,b+.105,i%4?14:38);
 }
 d.send(s,'prop',f,l);
}
function lounge(s,d,f,l,col){
 // Oak floor, low sectional sofa, cream cushions, inset cocktail table.
 d(-5.74,0,-6.8,-.77,.045,-2.1,46);
 d(-5.42,.045,-6.31,-1.24,.29,-5.31,40);
 d(-5.42,.29,-6.31,-1.24,1.01,-6.12,39);
 for(let i=0;i<4;i++){
  const a=-5.41+i*1.045;
  d(a,.29,-6.12,a+1.023,.54,-5.3,39);
  d(a,.54,-6.11,a+1.023,.945,-5.9,39);
  if(i!==1)d(a+.11,.54,-5.89,a+.62,.87,-5.7,i%2?col:60);
 }
 d(-5.42,.045,-5.3,-4.4,.535,-3.83,39);
 d(-3.89,.045,-4.89,-2.12,.37,-3.82,40);
 d(-4,.37,-5,-2,.45,-3.71,28);
 d(-3.17,.45,-4.62,-2.67,.51,-4.27,38);
 d(-3.21,.51,-4.65,-2.71,.555,-4.31,57);
 put(s,d,f,'furniture',l);
 // Three framed seascapes behind the sofa and a brass reading lamp.
 for(let i=0;i<3;i++){
  const u=-5.48+1.62*i;
  d(u,1.09,-9.04,u+1.46,2.91,-8.96,40);
  d(u+.07,1.16,-8.96,u+1.39,2.84,-8.93,39);
  d(u+.14,1.28,-8.93,u+1.32,2.73,-8.9,62);
  d(u+.14,1.28,-8.9,u+1.32,1.72+.18*i,-8.87,33);
  d(u+.31,2.16,-8.9,u+.67,2.52,-8.87,i===1?63:39);
 }
 d(-6.25,0,-6.21,-5.77,.085,-5.73,55);
 d(-6.04,.085,-6,-5.98,1.77,-5.94,55);
 d(-6.31,1.77,-6.27,-5.71,2.17,-5.67,39);
 d(-6.23,1.69,-6.19,-5.79,1.77,-5.75,18);
 put(s,d,f,'furniture',l);
 // Wine library, kitchen island, pendant lights.
 d(.72,0,-8.92,5.9,.92,-8.08,40);
 d(.68,.92,-8.98,5.98,1,-8.01,28);
 for(let j=0;j<3;j++){
  const y=1.26+j*.483;
  d(.75,y,-8.96,5.91,y+.057,-8.59,9);
  for(let k=0;k<8;k++){
   const a=1+k*.63;
   d(a,y+.057,-8.82,a+.127,y+.276,-8.69,(k+j)%2?35:24);
   d(a+.035,y+.276,-8.78,a+.093,y+.351,-8.73,35);
  }
 }
 d(1,0,-6.79,5,.94,-5.96,8);
 d(.84,.94,-6.91,5.15,1.02,-5.66,28);
 for(let j=0;j<3;j++){
  const u=1.6+j*1.37;
  d(u-.17,0,-5.35,u+.17,.05,-5.01,29);
  d(u-.035,.05,-5.22,u+.035,.73,-5.15,55);
  d(u-.22,.73,-5.39,u+.22,.83,-4.96,col);
  d(u-.021,2.47,-6.27,u+.021,3.53,-6.225,29);
  d(u-.213,2.36,-6.47,u+.213,2.49,-6.04,55);
  d(u-.16,2.31,-6.41,u+.16,2.36,-6.1,18);
 }
 put(s,d,f,'furniture',l);
}
function penthouse(s,f,z,l,y,depth,shift,col){
 const d=pen(-52,y,z,1),u0=-6.6+shift,u1=6.6+Math.min(0,shift);
 const mid=(u0+u1)*.5;
 for(const u of [u0,mid,u1])for(const v of [-8.8,depth]){
  d(u-.175,0,v-.175,u+.175,3.52,v+.175,6);
  d.send(s,'post',f,l,u===u0?0:1,{strength:12e6});
 }
 for(const i of [0,1]){
  const a=i?mid:u0-.68,b=i?u1+.68:mid;
  d(a,3.52,-9.89,b,3.6,depth+2.15,8);
  d(a,3.6,-9.89,b,3.91,depth+2.15,6);
  d(a,3.91,-9.89,b,4,depth+2.15,34);
  d.send(s,'slab',f,l+1,i);
  d(a,3.51,depth+2.15,b,4,depth+2.24,34);
  d(a,3.435,depth+2.02,b,3.51,depth+2.24,40);
  d(a,3.405,depth+2.15,b,3.435,depth+2.22,55);
  d(a,3.47,depth+1.86,b,3.52,depth+1.93,18);
  for(let j=0;j<15;j++){
   const u=a+j*(b-a)/15;
   d(u,3.46,depth+.19,u+.061,3.52,depth+1.83,9);
  }
  d.send(s,'trim',f,l+1,i);
  const w=(b-a-.68-.35)/4,start=i?mid+.175:u0+.175;
  for(let j=0;j<4;j++){
   const u=start+w*j;
   if(i&&j===0||!i&&j===3)continue;
   d(u,0,depth-.057,u+.065,3.52,depth+.051,55);
   d(u+.065,0,depth-.025,u+w,3.52,depth+.025,47);
   d(u,.04,depth+.025,u+w,.096,depth+.1,29);
  }
  put(s,d,f,'sash',l,i);
 }
 d(u0-.175,0,-9.31,u1+.175,3.52,-9.04,12);
 for(const a of [u0,u1]){
  d(a-.135,0,-9.04,a+.135,3.52,-8.975,28);
  d(a-.135,0,-8.625,a+.135,3.52,-5.15,28);
  d(a-.055,0,-5.15,a+.055,3.52,depth-.175,47);
  for(let j=0;j<6;j++){
   const v=-5.15+(depth+4.975)*j/6;
   d(a-.085,0,v,a+.085,3.52,v+.08,29);
  }
 }
 put(s,d,f,'wall',l);
 if(l===1)lounge(s,d,f,l,col);
 else{
  for(const a of [-2,3]){
   d(a-1.34,0,-9.04,a+1.34,1.41,-8.84,8);
   for(const b of [-1.65,1.65]){
    const p=a+b;
    d(p-.29,0,-8.85,p+.29,.6,-8.23,40);
    d(p-.29,.6,-8.85,p+.29,.65,-8.23,28);
    d(p-.045,.65,-8.58,p+.045,1.01,-8.49,55);
    d(p-.18,1.01,-8.72,p+.18,1.26,-8.36,18);
   }
   d(a-1.21,0,-8.84,a+1.21,.41,-6.26,40);
   d(a-1.14,.41,-8.78,a+1.14,.73,-6.31,39);
   d(a-1.14,.73,-7.19,a+1.14,.775,-6.31,col);
   for(const b of [-.54,.54])d(a+b-.44,.73,-8.62,a+b+.44,.89,-8.21,41);
  }
  put(s,d,f,'furniture',l);
 }
}
function pool(s,f,z,H,k){
 const d=pen(-52,H,z,1),left=k%2||k===4?-6.85:-2.42,right=left+9.27;
 d(left,0,4.33,right,.055,9.28,62);
 d(left,.055,4.33,right,.087,9.28,10);
 d(left-.14,0,4.16,right+.14,.12,4.33,34);
 for(const u of [left-.14,right])d(u,0,4.33,u+.14,.12,9.35,34);
 // The blue spill edge wraps the exposed corner and floats above a pale ledge.
 d(left,-.81,9.28,right,.087,9.355,62);
 d(left-.26,-.99,9.28,right+.26,-.81,9.65,34);
 d(left-.09,-1.08,9.28,right+.09,-.99,9.55,40);
 d(left-.26,-.81,9.28,left,.087,9.46,34);
 d(right,-.81,9.28,right+.26,.087,9.46,34);
 d(left,-.81,9.355,right,.087,9.41,10);
 for(let j=0;j<11;j++)d(left+.47+j*.822,-.38,9.41,left+.69+j*.822,-.34,9.44,50);
 put(s,d,f,'prop',1,1,'Infinity pool');
 const c=k%2||k===4?4.61:-4.61;
 for(const u of [c-.73,c+.73]){
  for(const a of [-.342,.342])for(const v of [5.11,6.82])d(u+a-.046,0,v-.05,u+a+.046,.32,v+.05,8);
  d(u-.43,.32,4.91,u+.43,.42,7.14,9);
  d(u-.39,.42,5.59,u+.39,.55,7.1,39);
  for(let i=0;i<8;i++)d(u-.39,.42+i*.0625,5.49-i*.078,u+.39,.55+i*.0625,5.59-i*.078,39);
  d(u-.37,.55,6.27,u+.37,.58,6.66,k%2?38:33);
  put(s,d,f,'furniture',1);
 }
 cylinder(d,c,0,5.88,.077,.51,55,8);
 cylinder(d,c,.51,5.88,.29,.052,9,12);
 cylinder(d,c,.562,5.88,.058,.18,10,6);
 put(s,d,f,'prop',1);
 planting(s,d,f,c,0,8.45,1,839+k);
}
// Tapered cypress crowns rise out of the planted stone terraces.
// The shaded half stays dark even in direct light from across the bay.
function garden(s,d,f,h,k){
 const rnd=sequence(1827+k);
 for(let t=0;t<4;t++){
  const u=-8.685,v=[-8.38,-5.92,1.97,4.41][t]+rnd()*.32;
  const base=h/2+.33,high=base+6.1+rnd()*3.5+(t===0?3.2:0);
  d(u-.115,base,v-.115,u+.115,base+.86,v+.115,15);
  for(let j=0;j<10;j++){
   const dy=(high-base-.86)/10,y=base+.86+j*dy;
   const w=(.81+rnd()*.19)*[.68,.92,1,1,.95,.82,.67,.54,.34,.18][j];
   d(u-w*.75,y,v-w,u+w*.75,y+dy,v+w*.76,42);
   d(u-w,y,v-w*.58,u-w*.75,y+dy,v+w*.58,j%3?42:14);
   d(u-w*.58,y,v+w*.76,u+w*.55,y+dy,v+w,j%4?14:58);
  }
  put(s,d,f,'prop',0);
 }
 // Small outcrops, hedge cushions and sunlit crowns cover the cliff toe.
 for(let i=0;i<9;i++){
  const v=-9.56+i*1.87,top=h*(.28+rnd()*.27);
  const face=-9.82-rnd()*.11;
  d(face,0,v,-9.66,top*.44,v+1.41,i%3?20:43);
  d(face+.13,top*.44,v+.09,-9.66,top*.66,v+1.27,51);
  for(let j=0;j<3;j++){
   const a=face+.18+j*.45,b=v+.48*rnd(),y=j===0?top*.66:h*(j+1)/6+.33;
   d(a-.19,y-.15,b,a+.5,y+.47+rnd()*.58,b+1.11,j===0?42:14);
   d(a-.24,y+.36,b+.08,a+.39,y+.71+rnd()*.43,b+.86,(j+i)%3?58:14);
  }
 }
 d.send(s,'prop',f,0);
 // Trailing flowers break up the long stone face facing the bridge.
 for(let i=0;i<18;i++){
  const v=-7.8+i*.74,y=h/6+.33,drop=.24+rnd()*Math.min(y-.25,1.08);
  d(-9.83,y-drop,v,-9.66,y+.12,v+.74,i%3?42:14);
  d(-9.89,y-drop+.06,v+.13,-9.83,y-drop+.21,v+.48,i%4?38:39);
 }
 put(s,d,f,'prop',0);
}
function screens(s,d,f,k){
 // Travertine portals and walnut fins frame alternate ends of the salon.
 const start=k%2?2.52:-6.94,end=start+4.42;
 for(const u of [start,end-.19])d(u,0,.92,u+.19,3.46,1.6,34);
 d(start+.19,3.18,1.42,end-.19,3.46,1.6,34);
 for(let i=0;i<[9,6,4,10,7][k];i++){
  const u=k%2?end-.34-i*.33:start+.23+i*.33;
  d(u,0,1.04,u+.084,3.18,1.47,k===2?55:40);
  d(u,0,1.47,u+.084,3.18,1.51,9);
 }
 put(s,d,f,'trim',1);
 // Deep troughs at the exposed corner spill vines over the return.
 const rng=sequence(941+37*k),a=-7.28;
 const startV=k%2?-4.62:-7.74;
 d(a,4,startV,a+.57,4.38,startV+5.02,34);
 d(a+.035,4.38,startV+.035,a+.54,4.42,startV+4.985,2);
 for(let i=0;i<14;i++){
  const v=startV+.358*i,drop=.37+1.23*rng();
  d(a-.22,4.42,v,a+.48,4.67+rng()*.36,v+.358,i%3?14:58);
  d(a-.22,4.42-drop,v,a,4.42,v+.358,i%3?42:14);
  d(a-.31,4.57-drop,v+.03,a-.22,4.74-drop,v+.28,i%4?38:39);
 }
 put(s,d,f,'prop',2);
 // Offset rooftop shade with open slats and a deep bronze fascia.
 if(k===4||k===1||k===0){
  const h=k===1?4:8,a=k===0?-5.21:.25,b=a+5.65;
  for(const u of [a,b])for(const v of [-7.21,-3.36])
   d(u,h,v,u+.14,h+2.27,v+.14,40);
  for(const v of [-7.21,-3.36])d(a-.28,h+2.27,v,b+.42,h+2.51,v+.14,55);
  for(let i=0;i<19;i++){
   const u=a-.26+i*.34;
   d(u,h+2.51,-7.64,u+.135,h+2.65,-2.91,8);
  }
  put(s,d,f,'prop',k===1?2:3);
 }
}
function villa(s,z,k,steps){
 const f=s.frame(['Villa Livia','Casa Azzurra','Villa del Sole','Mirador','Casa Bianca'][k]);
 f.fitted=true;f.x=-52;f.z=z;
 const h=steps*.175,H=.15+h,d=pen(-52,.15,z,1);
 for(const u of [-6.6,0,6.6])for(const v of [-8.8,0,7.52]){
  d(u-.29,0,v-.29,u+.29,h-.37,v+.29,6);
  d.send(s,'post',f,0,u<0?0:1,{strength:15e6});
 }
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const a=i?0:-7.3,b=i?7.3:0,c=j?0:-10.04,e=j?9.28:0;
  d(a,h-.37,c,b,h-.06,e,6);d(a,h-.06,c,b,h,e,45);
  d.send(s,'slab',f,1,i+2*j);
 }
 // Planted retaining courses set the terrace into the mountain.
 d(-7.72,0,-10.81,7.3,h,-10.04,20);
 for(let i=0;i<6;i++){
  const u=-9.66+i*.39;
  d(u,0,-10.31,u+.39,h*(i+1)/6,7-i*.46,51);
  d(u,h*(i+1)/6,-10.31,u+.39,h*(i+1)/6+.33,7-i*.46,i%2?58:42);
 }
 d.send(s,'road',null,0,-1,{pinned:true});
 d(-6.31,0,-8.91,6.31,h-.37,-8.7,28);
 for(const u of [-6.6,6.6])d(u-.13,0,-8.51,u+.13,h-.37,7.23,20);
 for(let j=0;j<2;j++){
  const a=-6.31+j*6.6;
  d(a,2.77,7.43,a+6.02,h-.37,7.62,28);
  d(a,2.63,7.53,a+6.02,2.77,8.02,40);
  d(a+.19,2.59,7.88,a+5.83,2.63,7.98,18);
  if(j===k%2)for(let i=0;i<15;i++)d(a,i*.184,7.43,a+6.02,i*.184+.175,7.53,8);
  for(let i=0;i<12;i++)d(a+.5*i,2.77,7.62,a+.05+.5*i,h-.37,7.79,9);
 }
 put(s,d,f,'wall',0);
 // The planted end wall continues around the return to the garage.
 for(let i=0;i<8;i++){
  const a=-9.6+i*.38,v=7.85+.31*Math.sin(i*.7),y=.61+.27*Math.sin(i*2.1);
  d(a,0,v,a+.38,y,v+1.18,i%3?20:51);
  d(a-.04,y,v-.05,a+.42,y+.68+(i%3)*.24,v+1.21,i%2?14:42);
  d(a-.04,y+.44,v+.53,a+.42,y+.87+(i%3)*.24,v+1.23,58);
 }
 d.send(s,'prop',f,0);
 const start=10.95;
 for(let i=0;i<steps;i++){
  const v=start-i*.30,y=(i+1)*.175;
  d(7.3,Math.max(0,y-.39),v-.3,9.45,y,v,28);
  d(7.3,y-.1,v,9.45,y-.04,v+.022,55);
  d(9.31,y,v-.3,9.42,y+1,v,10);
  d(9.29,y+1,v-.3,9.44,y+1.07,v,55);
  if(!(i%6))d(9.31,0,v-.24,9.42,y,v-.12,29);
 }
 d(7.3,h-.39,start-steps*.3-1.86,9.45,h,start-steps*.3,28);
 put(s,d,f,'prop',0);
 penthouse(s,f,z,1,H,-.45,0,[62,38,35,33,63][k]);
 if(k%2===0)penthouse(s,f,z,2,H+4,k===4?-2.35:-3.75,k===4?2.07:1.32,62);
 pool(s,f,z,H,k);
 garden(s,d,f,h,k);
 const court=pen(-52,H,z,1);
 screens(s,court,f,k);
 const u=k%2||k===4?4.61:-4.61;
 if(k===0||k===3){
  for(const a of [u-1.96,u+1.96])for(const v of [3.91,7.76])
   court(a-.08,0,v-.08,a+.08,2.85,v+.08,8);
  for(const v of [3.91,7.76])court(u-2.18,2.85,v-.09,u+2.18,3.06,v+.09,40);
  for(let i=0;i<21;i++){
   const a=u-2.14+i*.21;
   court(a,3.06,3.65,a+.098,3.2,8.15,9);
   if(k===3)for(let j=0;j<5;j++){
    const v=3.78+.79*j;
    court(a,3.2,v,a+.28,3.36+(j+i)%3*.19,v+.82,j%2?42:58);
   }
  }
  put(s,court,f,'prop',1);
 }else{
  court(u-.04,.745,5.84,u+.04,2.54,5.92,55);
  for(let i=0;i<8;i++){
   const w=1.76-.21*i,v=5.88;
   court(u-w,2.48+i*.075,v-w,u+w,2.555+i*.075,v+w,[60,39,38,39,39][k]);
  }
  put(s,court,f,'prop',1);
 }
 const roof=pen(-52,H+(k%2?4:8),z,1);
 for(let i=0;i<=k;i++)planting(s,roof,f,4.6-i*1.86,0,-8.87,k%2?2:3,1904+i+k*5);
 if(k===2||k===1){
  const canopy=pen(-52,H+4,z,1);
  for(let i=0;i<17;i++){
   const a=-6.38+i*.77;
   canopy(a,0,.56,a+.68,.45,1.31,28);
   canopy(a,.45,.56,a+.68,.73+.12*(i%4),1.31,i%3?14:42);
   for(let j=0;j<4;j++)canopy(a+.15*j,.68,.8,a+.16+.15*j,.86+.11*(j%2),1.29,j%2?38:39);
  }
  put(s,canopy,f,'prop',2);
 }
 if(k%2===0){
  const b=pen(-52,H+4,z,1);
  b(-7.22,0,1.53,7.22,1,1.58,47);
  b(-7.22,1,1.51,7.22,1.065,1.6,55);
  for(let t=0;t<9;t++){
   const a=-7.22+t*1.8;
   b(a,0,1.49,a+.046,1,1.61,55);
  }
  b(-7.22,0,-2.46,-7.16,1,1.53,47);
  b(-7.24,1,-2.46,-7.14,1.065,1.51,55);
  put(s,b,f,'sash',2);
 }
}
export function villas(s){
 for(let j=0;j<5;j++)villa(s,-69+21*j,j,[29,43,50,55,35][j]);
}
