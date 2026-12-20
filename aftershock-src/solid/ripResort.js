// Miramar. Measure along the facade in u and towards the sea in v.
// The promenade has its own detached furnishings. The upper pools,
// guest rooms and projecting balconies share the hotel's live frame.
import {pen,letters,cylinder,stock,gauges} from './kit.js';
import {merge} from './runs.js';
const deck=(h=0)=>pen(-52.5,.15+h,64.5,1);
function put(s,d,kind='prop',f=null,k=0,bay=0,tag=''){
 return s.add(kind,merge(stock(gauges(d.take(),kind))),f,k,{bay,tag});
}
function shade(s,d,x,z,m,f=null,l=0,bay=0){
 cylinder(d,x,0,z,.265,.12,20,8);
 d(x-.042,.12,z-.042,x+.042,2.55,z+.042,9);
 // Lay the fabric as continuous strips between the ribs. The linen
 // edge drops below the rim, with a raised vent on the sunward side.
 const bands=[8,8,8,7,7,6,5,3];
 const invert=x<0;
 for(let j=-8;j<8;j++){
  const row=j<0?-j-1:j,w=bands[row],a=z+j*.16;
  for(let k=-w;k<w;){
   const colour=k=>((k<0?-k-1:k)>row)!==invert?39:m;
   const height=k=>Math.floor(Math.sqrt((k+.5)**2+(row+.5)**2)*.64);
   let last=k+1;
   while(last<w&&colour(last)===colour(k)&&height(last)===height(k))last++;
   const y=2.54-height(k)*.092;
   d(x+k*.16,y-.132,a,x+last*.16,y,a+.16,colour(k));
   k=last;
  }
 }
 d(x-.28,2.54,z-.28,x+.28,2.59,z+.28,39);
 d(x-.06,2.59,z-.06,x+.06,2.68,z+.06,55);
 put(s,d,'awning',f,l,bay,'Sunshade');
}
function chaise(s,d,x,z,accent,f=null,l=0,bay=0){
 for(const a of [x-.35,x+.35]){
  for(const v of [z-.66,z+.66])d(a-.034,0,v-.06,a+.034,.285,v+.06,8);
  d(a-.034,.285,z-.92,a+.034,.36,z+1.01,9);
 }
 d(x-.39,.36,z-.36,x+.39,.46,z+1.01,39);
 for(let j=0;j<7;j++){
  const v=z-.36-j*.087,y=.4+.055*j;
  d(x-.39,y,v-.087,x+.39,y+.125,v,39);
 }
 d(x-.342,.8,z-.82,x+.342,.92,z-.57,accent);
 for(let i=0;i<5;i++)d(x-.39,.46,z+.49+i*.08,x+.39,.48,z+.57+i*.08,i%2?39:accent);
 put(s,d,'furniture',f,l,bay,'Sun lounger');
}
function flowers(s,d,x,z,w,f,k,bay){
 d(x-w,0,z-.28,x+w,.4,z+.28,28);
 d(x-w-.045,.4,z-.325,x+w+.045,.475,z+.325,34);
 for(let j=0;j<10;j++){
  const a=x-w+.2*w*j,h=.76+(j*7%4)*.092;
  d(a,.475,z-.24,a+w*.2,h,z+.24,j%2?14:42);
  d(a+.03,h,z-.1,a+.14,h+.065,z+.1,j%3?38:39);
 }
 put(s,d,'prop',f,k,bay,'Oleander');
}
function room(s,d,a,b,k,f,i){
 const x=(a+b)*.5;
 d(a+.25,0,-9.15,b-.25,3.75,-8.85,27);
 for(const v of [-2]){
  d(a+.25,3.46,v-.14,b-.25,3.75,v+.14,40);
  for(const j of [-1,1]){
   const u=j<0?a+.285:x+.85,w=j<0?x-.85:b-.285;
   // A darker transom above clear sliding doors, with bronze rails.
   d(u+.035,0,v-.025,w-.035,2.82,v+.025,10);
   d(u+.035,2.82,v-.055,w-.035,2.9,v+.055,55);
   d(u+.035,2.9,v-.025,w-.035,3.46,v+.025,47);
   for(const p of [u,w])d(p-.034,0,v-.055,p+.034,3.46,v+.055,55);
  }
 }
 // Warm recessed perimeter lights and a slatted teak screen.
 d(a+.27,3.66,-1.58,b-.27,3.75,-1.43,18);
 for(let j=0;j<6;j++){
  const p=a+.32+j*.136;
  d(p,0,-1.87,p+.052,3.74,-1.66,9);
 }
 put(s,d,'wall',f,k,i);
 d(x-1.24,0,-8.68,x+1.24,1.14,-8.46,40);
 d(x-1.11,0,-8.46,x+1.11,.35,-6.16,9);
 d(x-1.15,.35,-8.46,x+1.15,.62,-6.14,39);
 d(x-1.15,.62,-6.94,x+1.15,.71,-6.14,i%2?62:33);
 for(const e of [-1,1]){
  const t=x+e*1.58;
  d(t-.29,0,-8.45,t+.29,.64,-7.88,8);
  d(t-.03,.64,-8.2,t+.03,1.07,-8.14,55);
  d(t-.2,1.07,-8.36,t+.2,1.34,-7.98,18);
  const p=x+e*.55;
  d(p-.47,.62,-8.3,p+.47,.77,-7.83,41);
 }
 put(s,d,'furniture',f,k,i,'Miramar suite');
 if(k>1){
  d(a,0,-.07,b,.14,0,35);
  d(a,.14,-.07,b,1.05,0,10);
  d(a,1.05,-.08,b,1.12,.0125,55);
  put(s,d,'sash',f,k,i);
  const p=i%2?b-1.26:a+1.26;
  flowers(s,d,p,-.54,.87,f,k,i);
  // Cascading greenery runs outside the balcony, keeping the doors clear.
  for(let j=0;j<8;j++){
   const x=p-1.08+j*.27,y=1.18+.2*Math.sin(j*2.56+i);
   const low=.7-1.38*Math.pow(Math.max(0,Math.cos(j*.84+i)),2);
   d(x,.81,-.29,x+.27,Math.max(1.17,y),-.08,j%3?14:42);
   d(x,1.12,-.08,x+.27,Math.max(1.17,y),.33,14);
   d(x,low,.33,x+.27,Math.max(1.17,y),.61,j%3?42:14);
   d(x+.03,low+.06,.61,x+.22,low+.22,.71,j%4?38:39);
  }
  put(s,d,'prop',f,k,i,'Balcony garden');
 }
}
// Dark undersides and broken, sunlit tips keep the silhouettes readable
// against the limestone from the opposite bank.
function cypress(s,d,u,v,h,f,k,bay){
 d(u-.69,0,v-.69,u+.69,.56,v+.69,28);
 d(u-.74,.56,v-.74,u+.74,.65,v+.74,34);
 d(u-.62,.65,v-.62,u+.62,.71,v+.62,2);
 d(u-.115,.71,v-.115,u+.115,1.28,v+.115,15);
 for(let j=0;j<12;j++){
  const y=1.28+h*j/12,t=y+h/12,w=(j<2?.54+j*.12:.69*(12.8-j)/10.8)*Math.min(1,h/4);
  const a=u+Math.sin(j*1.8+u)*.081;
  d(a-w,y,v-w*.6,a+w,t,v+w*.56,42);
  d(a-w*.64,y,v-w,a+w*.64,t,v-w*.6,42);
  d(a-w*.72,y,v+w*.56,a+w*.72,t,v+w,j%3?14:42);
  if(j%2===1)d(a+w*.72,y,v+w*.56,a+w,t,v+w*.77,58);
 }
 for(let j=0;j<8;j++){
  const a=u+.45*Math.cos(j*Math.PI/4),b=v+.45*Math.sin(j*Math.PI/4);
  d(a-.135,.71,b-.135,a+.135,.99+(j%3)*.055,b+.135,j%2?58:14);
 }
 put(s,d,'prop',f,k,bay,'Italian cypress');
}
function skyLounge(s,d,f,sign){
 const u=sign*10.7,bay=sign<0?0:4;
 // White cantilevered canopy wraps the two outer ends of the pergola.
 d(u-4.85,3.04,-9.43,u+4.85,3.27,-1.18,41);
 d(u-4.85,2.87,-9.43,u+4.85,3.04,-1.45,8);
 const side=sign*14.95;
 for(let j=0;j<5;j++){
  const v=-8.85+j*1.33;
  d(side-.05,0,v,side+.05,2.66,v+.06,55);
  d(side-.025,0,v+.06,side+.025,2.66,v+1.33,10);
 }
 d(u-4.85,2.78,-1.45,u+4.85,3.04,-1.18,41);
 d(u-4.74,2.85,-1.62,u+4.74,2.96,-1.45,18);
 d(u-4.17,0,-8.9,u+4.17,2.66,-8.73,27);
 for(let i=-9;i<=9;i++)d(u+i*.42-.055,0,-8.73,u+i*.42+.055,2.66,-8.56,9);
 // Low sofas with individual loose cushions and a marble drinks table.
 for(const x of [u-1.94,u+1.94]){
  d(x-1.86,0,-7.8,x+1.86,.28,-6.62,40);
  d(x-1.86,.28,-7.8,x+1.86,1.02,-7.52,39);
  for(let j=-1;j<=1;j++){
   const a=x+1.235*j;
   d(a-.6,.28,-7.52,a+.6,.55,-6.62,39);
   d(a-.25,.55,-7.52,a+.25,1.04,-7.29,j?62:38);
  }
  d(x-.76,0,-5.88,x+.76,.36,-5.23,9);
  d(x-.84,.36,-5.95,x+.84,.44,-5.16,28);
 }
 put(s,d,'furniture',f,3,bay,'Sky lounge');
 // Trails of flowering vines cascade over the front canopy.
 for(let j=0;j<22;j++){
  const a=u-4.75+j*.43,h=3.69+Math.sin(j*1.81)*.19;
  const tail=2.81-1.14*Math.pow(Math.max(0,Math.cos(j*.93+sign)),2);
  d(a,3.27,-1.89,a+.43,h,-1.18,j%2?14:42);
  d(a,tail,-1.18,a+.43,h,-.87,j%3?42:14);
  d(a+.05,tail+.09,-.87,a+.27,tail+.26,-.77,j%4?38:39);
  if(j%2)d(a+.14,h,-1.44,a+.4,h+.124,-1.01,j%3?58:38);
 }
 // An asymmetric planted strip turns the corner onto each white roof.
 const edge=sign*15.55;
 for(let j=0;j<16;j++){
  const v=-9.36+j*.46,h=3.71+.24*Math.cos(j*1.34+sign);
  const drop=3.18-(.56+.49*Math.sin(j*2.41))*(1+.6*Math.cos(j*.77));
  const [a,b,c,e]=sign>0?[edge-1.08,edge,edge+.25,edge+.35]:[edge+1.08,edge,edge-.25,edge-.35];
  d(Math.min(a,b),3.27,v,Math.max(a,b),h,v+.46,j%2?14:42);
  d(Math.min(b,c),drop,v,Math.max(b,c),h,v+.46,j%3?42:14);
  d(Math.min(c,e),drop+.075,v+.04,Math.max(c,e),drop+.23,v+.27,j%3?38:58);
  if(j%2){
   const x=edge-sign*.66;
   d(x-.26,h,v+.09,x+.26,h+.16,v+.38,58);
  }
 }
 put(s,d,'prop',f,3,bay,'Flowering canopy');
}
function hotel(s){
 const f=s.frame('Hotel Miramar');f.x=-52.5;f.z=64.5;f.fitted=true;
 const U=[-15,-8,-2,2,8,15];
 for(let k=0;k<3;k++){
  const d=deck(k*4);
  for(let i=0;i<U.length;i++){
   const u=U[i],bay=Math.min(4,i);
   for(const v of k?[-9,-2]:[-9,-2,8]){
    d(u-.25,0,v-.25,u+.25,3.75,v+.25,6);
    d.send(s,'post',f,k,bay,{strength:15e6});
   }
   if(i===0||i===5){
    // Wrap the suites around both visible corners instead of a blind gable.
    d(u-.105,0,-8.75,u+.105,3.75,-6.25,28);
    d(u-.105,0,-6.25,u+.105,.26,-2.25,28);
    d(u-.105,3.41,-6.25,u+.105,3.75,-2.25,40);
    for(let j=0;j<4;j++){
     const v=-6.25+j;
     d(u-.06,.26,v,u+.06,3.41,v+.08,55);
     d(u-.03,.26,v+.08,u+.03,3.41,v+1,10);
    }
   }else d(u-.105,0,-8.75,u+.105,3.75,-2.25,28);
   put(s,d,'wall',f,k,bay);
   if(i===5)continue;
   const a=i?u:u-.53,b=i===4?15.53:U[i+1],front=k?.25:i===2?1.9375:9.65;
   const floor=(x1,z1,x2,z2)=>{
    d(x1,3.75,z1,x2,3.94,z2,6);
    d(x1,3.94,z1,x2,4,z2,34);
   };
   if(i===2&&k===1){
    floor(a,-9.55,b,-7.75);
    floor(a,-7.75,-1.7,-2.25);
    floor(1.7,-7.75,b,-2.25);
    floor(a,-2.25,b,front);
   }else floor(a,-9.55,b,front);
   d(a,3.68,front-.17,b,3.75,front,41);
   d(a,3.75,front,b,4,front+.065,41);
   if(k){
    // A deep limestone fascia and recessed walnut soffit throw bands of
    // shade across the glass, following the horizontal lines of the villas.
    d(a,3.49,front,b,3.75,front+.065,41);
    d(a,3.49,front-.98,b,3.68,front,8);
    d(a,3.43,front-.19,b,3.49,front,55);
    d(a,3.43,front-.32,b,3.49,front-.19,18);
    if(!i||i===4){
     const edge=i===0?a:b-.22;
     d(edge,3.49,-9.55,edge+.22,3.75,front-.98,41);
    }
   }
   put(s,d,'slab',f,k+1,i);
   if(i!==2)room(s,d,u,U[i+1],k,f,i);
   else{
    d(-1.75,0,-9.22,1.75,3.75,-8.8,40);
    if(k===2){
     d(-1.7,0,-7.77,1.7,1,-7.7,10);
     d(-1.7,0,-2.25,-.03,1,-2.18,10);
    }
    put(s,d,'wall',f,k,i);
   }
  }
  if(k===0)for(const side of [-1,1]){
   const a=side*8;
   for(const j of [-1,1]){
    const u=a+j*3;
    flowers(s,d,u,8.52,1.5,f,0,j<0?0:4);
    chaise(s,d,u,3.36,62,f,0,j<0?0:4);
   }
  }
 }
 const t=deck();
 // Continuous open shore-facing stair to the pool terrace.
 for(let j=0;j<22;j++){
  const v=2+(21-j)*.34,h=(j+1)*4/22;
  t(-1.72,Math.max(0,h-.21),v,1.72,h,v+.34,28);
  for(const a of [-1.64,1.64]){
   t(a-.045,h,v+.09,a+.045,h+.97,v+.17,55);
   t(a-.06,h+.91,v,a+.06,h+1,v+.34,40);
   if(j)t(a-.05,h+.79,v+.26,a+.05,h+.91,v+.34,40);
  }
 }
 put(s,t,'prop',f,0,2,'Grand stairs');
 const d=deck(4);
 // Switchback within the atrium, with an open landing between suites.
 d(-1.7,1.8,-7.75,1.7,2,-6.1,28);
 for(let j=0;j<11;j++){
  const v=-2.25-(j+1)*.35,y=(j+1)*2/11;
  d(-1.7,y-2/11,v,-.05,y,v+.35,28);
  d(.05,4-y,v,1.7,4-y+2/11,v+.35,28);
  for(const e of [-1,1]){
   const h=e<0?y:4-y+2/11;
   d(e*.085-.034,h,v+.14,e*.085+.034,h+1,v+.21,55);
   d(e*.085-.05,h+.87,v,e*.085+.05,h+1,v+.35,9);
  }
 }
 put(s,d,'prop',f,1,2,'Suite stairs');
 for(const sign of [-1,1]){
  const u=sign*8.68,bay=sign<0?0:4;
  // White stone rim, submerged mosaic and a blue glazed spill edge.
  for(const v of [3.95,9.38])d(u-6.25,0,v,u+6.25,.27,v+.2,v>9?10:28);
  for(const e of [-1,1]){
   const a=u+e*6.15;
   d(a-.1,0,4.15,a+.1,.27,9.38,28);
  }
  d(u-6.05,0,4.15,u+6.05,.083,9.38,62);
  // Thin caustic glints below the glazing, with a continuous overflow lip.
  for(let j=0;j<38;j++){
   const a=u-5.93+((j*83)%113)*.1,v=4.35+((j*41)%97)*.05;
   d(a,.083,v,a+.19+(j%4)*.09,.097,v+.03,j%4?34:50);
  }
  d(u-6.05,0,9.58,u+6.05,.24,9.72,62);
  d(u-6.05,-.53,9.72,u+6.05,.24,9.8,62);
  d(u-6.05,-.53,9.8,u+6.05,.24,9.85,10);
  d(u-6.12,-.62,9.7,u+6.12,-.53,9.91,34);
  for(let j=0;j<12;j++){
   const a=u-5.68+j*1.02;
   d(a,-.51,9.85,a+.18,-.46,9.88,50);
  }
  for(const x of [u-.47,u+.47]){
   d(x-.035,0,3.56,x+.035,1.08,3.63,54);
   d(x-.035,1.08,3.56,x+.035,1.15,4.52,54);
   d(x-.035,.24,4.45,x+.035,1.08,4.52,54);
  }
  for(let j=0;j<2;j++)d(u-.435,.32+j*.21,4.42,u+.435,.37+j*.21,4.56,54);
  d(u-6.05,.18,4.15,u+6.05,.236,9.38,10);
  put(s,d,'prop',f,1,bay,'Miramar infinity pool');
  for(const a of [-4.34,-2.97,2.97,4.34])chaise(s,d,u+a,1.75,sign<0?38:62,f,1,bay);
  shade(s,d,u,1.74,sign<0?38:62,f,1,bay);
  cypress(s,d,sign*14.63,1.73,3.17,f,1,bay);
  cypress(s,t,sign*16.52,7.3,7.6,f,0,bay);
  cypress(s,t,sign*16.78,4.87,5.91,f,0,bay);
  cypress(s,t,sign*16.54,-4.3,9.21,f,0,bay);
  // Stone planters frame the entrance at the upper landing.
  {
   const a=sign*3.29;
   d(a-.62,0,.37,a+.62,.43,3.63,28);
   d(a-.66,.43,.33,a+.66,.5,3.67,34);
   for(let m=0;m<12;m++){
    const v=.47+m*.25,h=.88+Math.sin(m*1.65)*.11;
    d(a-.52,.5,v,a+.52,h,v+.25,m%2?14:42);
    d(a-.31,h,v,a+.18,h+.08,v+.2,m%3?58:38);
   }
  }
  put(s,d,'prop',f,1,bay,'Terrace garden');
  // A planted screen below the spillway, open through the middle for cover.
  for(const a of [u-3.25,u+3.25]){
   t(a-1.67,0,9.02,a+1.67,.57,9.82,28);
   t(a-1.71,.57,8.98,a+1.71,.67,9.86,34);
   for(let m=0;m<13;m++){
    const x=a-1.56+m*.24,h=1.11+Math.cos(m*1.72+a)*.163;
    t(x,.67,9.09,x+.24,h,9.76,m%3?42:14);
    t(x+.04,h,9.36,x+.21,h+.13,9.69,m%2?58:38);
    t(x+.038,h,9.11,x+.095,3.68,9.18,9);
   }
   t(a-1.63,2.96,9.18,a+1.63,3,9.25,55);
   t(a-1.63,3,9.18,a+1.63,3.07,9.25,18);
  }
  put(s,t,'prop',f,0,bay,'Garden screen');
 }
 const roof=deck(12);
 for(const a of [-14.95,-2,2,14.95])for(const v of [-9,-2]){
  roof(a-.105,0,v-.105,a+.105,2.66,v+.105,40);
 }
 for(const v of [-9,-2])roof(-15.3,2.66,v-.11,15.3,2.87,v+.11,9);
 for(let j=-23;j<=23;j++)roof(j*.25-.0625,2.87,-9.4,j*.25+.0625,3.04,-1.66,9);
 roof(-5.44,1.14,-1.87,5.44,2.84,-1.65,35);
 letters(roof,'MIRAMAR',0,1.44,-1.65,.155,18,3);
 put(s,roof,'trim',f,3,2,'illuminated sign');
 for(const sign of [-1,1])skyLounge(s,roof,f,sign);
 for(const a of [-11,-5,5,11])flowers(s,roof,a,-.53,2.28,f,3,a<0?0:4);
}
function club(s){
 const beach=pen(-27.25,.15,64.5,1),d=pen(-27.25,.2125,64.5,1);
 // Salt-weathered boardwalk, recessed footlights and stepping trim.
 for(let j=0;j<32;j++){
  const v=-3.75+j*.24;
  beach(-4.6,0,v,4.6,.065,v+.226,j%6===0?8:9);
 }
 beach(-4.6,0,3.93,4.6,.065,4.01,40);
 for(let j=-4;j<=4;j++)beach(j-.12,.065,3.935,j+.12,.081,4,18);
 put(s,beach,'prop',null,0,0,'Teak boardwalk');
 for(const u of [-4,4])for(const v of [-3.36,1.86]){
  d(u-.13,0,v-.13,u+.13,3.15,v+.13,9);
  d(u-.23,0,v-.23,u+.23,.44,v+.23,28);
 }
 d(-4.16,0,-3.64,4.16,3.15,-3.49,35);
 d(-4.4,3.15,-3.9,4.4,3.37,2.68,9);
 for(let i=0;i<18;i++){
  const u=-4.41+i*.49;
  d(u,3.37,-3.93,u+.49,3.44,2.77,i%3?39:60);
  d(u,3.04,2.71,u+.49,3.37,2.77,i%3?39:60);
 }
 d(-2.41,3.45,1.81,2.41,4.36,1.96,35);
 letters(d,'LIDO BAR',0,3.62,1.96,.08,39,2);
 for(let j=-4;j<=4;j++){
  const a=j*.81,h=2.58+.12*Math.cos(j*.83);
  d(a-.018,h,2.34,a+.018,3.15,2.38,29);
  d(a-.094,h-.15,2.27,a+.094,h,2.45,18);
  d(a-.139,h,2.23,a+.139,h+.04,2.49,55);
 }
 for(const sign of [-1,1]){
  const u=sign*3.91;
  d(u-.45,3.44,-3.74,u+.45,3.67,2.58,40);
  for(let j=0;j<13;j++){
   const v=-3.7+j*.48,h=3.95+.16*Math.cos(j*1.53);
   d(u-.45,3.67,v,u+.45,h,v+.48,j%2?14:42);
   const a=sign*4.36,b=sign*4.63;
   d(Math.min(a,b),3.48,v,Math.max(a,b),h,v+.48,j%3?42:14);
   d(u-.16,h,v+.06,u+.22,h+.12,v+.33,j%3?58:38);
  }
 }
 put(s,d,'awning',null,0,0,'Lido Bar');
 for(let k=0;k<3;k++){
  const y=.86+k*.61;
  d(-3.74,y,-3.48,3.74,y+.05,-3.06,9);
  for(let i=0;i<22;i++){
   const a=-3.53+i*.33,m=[33,35,24,62,38][(i+k)%5];
   d(a-.075,y+.05,-3.29,a+.075,y+.31,-3.15,m);
   d(a-.036,y+.31,-3.25,a+.036,y+.43,-3.19,m);
   d(a-.045,y+.43,-3.26,a+.045,y+.46,-3.18,55);
   d(a-.066,y+.12,-3.15,a+.066,y+.22,-3.13,39);
  }
 }
 put(s,d,'prop',null,0,0,'Bottle shelf');
 d(-3.44,0,.6,3.44,1.03,1.22,8);
 for(let i=-22;i<=22;i++)d(i*.15-.043,.1,1.22,i*.15+.043,.96,1.29,9);
 d(-3.61,1.03,.49,3.61,1.15,1.44,28);
 put(s,d,'prop',null,0,0,'Walnut bar');
 for(let i=-2;i<=2;i++){
  const a=i*1.26;
  cylinder(d,a,0,1.96,.26,.075,55,8);
  d(a-.04,.075,1.92,a+.04,.75,2,55);
  cylinder(d,a,.75,1.96,.265,.1,38,10);
  put(s,d,'prop',null,0,0,'Bar stool');
 }
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const u=side*(6.75+i*4.47),m=i%2?62:38;
  shade(s,beach,u,.62,m);
  for(const e of [-1,1])chaise(s,beach,u+e*.93,1.64,m);
  flowers(s,beach,u,-2.7,1.8,null,0,0);
 }
}
export function resort(s){hotel(s);club(s);}
