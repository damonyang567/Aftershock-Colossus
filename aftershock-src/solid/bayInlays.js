import {pen,cylinder} from './kit.js';

// One cell of thermoplastic paint. All the junction markings stop at
// the ends of the movable bridge so they stay behind if it falls.
function seal(s,d){
 d.send(s,'road',null,0,-1,{pinned:true});
}
function arrow(s,x,z,side){
 const d=pen(x,0,z,side);
 d(-.123,0,-1.54,.123,.0125,.28,22);
 for(let j=0;j<12;j++){
  const w=.642-j*.051;
  d(-w,0,.28+.106*j,w,.0125,.28+.106*(j+1),22);
 }
 seal(s,d);
}
function cover(s,x,z){
 const d=pen(x,0,z);
 cylinder(d,0,0,0,.365,.0125,29,12);
 // Raised harbour casting. The eye is open to the iron underneath.
 // Keep the stock, shank, flukes and grip ribs on the same tread plane.
 const stamp=(l,b,r,t,m=55)=>d(l,.0125,b,r,.025,t,m);
 stamp(-.0625,-.25,.0625,-.2125);
 stamp(-.0625,-.1625,.0625,-.125);
 stamp(-.15,-.125,.15,-.0875);
 stamp(-.025,-.0875,.025,.1625);
 stamp(-.0875,.1625,.0875,.2125);
 for(const e of [-1,1]){
  const u=e*.175;
  stamp(e*.04375-.01875,-.2125,e*.04375+.01875,-.1625);
  stamp(e*.1375-.05,.125,e*.1375+.05,.175);
  stamp(u-.0375,.075,u+.0375,.125);
  stamp(u-.05,.0375,u+.05,.075);
  const v=e*.2625;
  stamp(v-.01875,-.15,v+.01875,.15,11);
 }
 seal(s,d);
}
// A two-tone compass at the rescue rails. The long pale point always
// faces north, even across the channel. Each tessera sits on the paving.
function compass(d,z){
 for(const e of [-1,1]){
  for(const [near,far,w] of [[.0625,.1875,.15],[.1875,.425,.0875],[.425,.7875,.0375]]){
   const a=z+(e<0?-far:near),b=z+(e<0?-near:far);
   d(-.275,0,a,-w,.0125,b,43);
   d(-w,0,a,w,.0125,b,e<0?28:51);
   d(w,0,a,.275,.0125,b,43);
  }
  const v=z+e*.85;
  d(-.275,0,v-.05,.275,.0125,v+.05,51);
 }
 d(-.275,0,z-.0625,-.0625,.0125,z+.0625,28);
 d(-.0625,0,z-.0625,.0625,.0125,z+.0625,55);
 d(.0625,0,z-.0625,.275,.0125,z+.0625,51);
}
// A curling white wake between green and blue water. Reverse the
// pattern on the opposite quay so the deep side faces the channel.
function wake(d,z,e){
 const crest=[-.05,.0625,.1375,.1125,.0125,-.1,-.1375,-.0625];
 for(let i=0;i<crest.length;i++){
  const a=z-.8+.2*i,b=a+.1875,c=e*crest[i],w=i===2||i===6?.1:.075;
  d(-.275,0,a,c-w,.0125,b,e>0?33:35);
  d(c-w,0,a,c+w,.0125,a+.2,28);
  d(c+w,0,a,.275,.0125,b,e>0?35:33);
 }
}
// One cell of paving shows between the stones and the bronze fillets.
// Stop the border on both sides of the moving bridge.
function esplanade(s,e){
 const d=pen(18.75*e,.15,0);
 for(const [a,b] of [[-81,31],[41,86]]){
  for(const k of [-1,1]){
   const q=k*.35625;
   d(q-.04375,0,a,q+.04375,.0125,b,51);
   const r=k*.3;
   d(r-.0125,0,a,r+.0125,.0125,b,55);
   const u=e*(k===1?40.255-18.75:31.94-18.75);
   if(k===1)d(u-.158,0,a,u+.158,.0125,b,28);
   else d(u-.05,0,a,u+.05,.0125,a<0?-14:b,28);
  }
 }
 for(const z of [-60,-10,24,76])compass(d,z);
 for(const z of [-44,7,12,55])wake(d,z,e);
 seal(s,d);
}
export function bayInlays(s){
 for(const e of [-1,1]){
  esplanade(s,e);
  const d=pen(e*36,0,0);
  for(const k of [-1,1]){
   // Recessed bays are indicated by four L-shaped corners.
   for(const z of [-55,-16,8,55]){
    const v=z+e*2+k*2.48;
    for(const h of [-1,1]){
     const u=e*2.65+h*.832;
     d(u-.044,0,v-.365,u+.044,.0125,v+.365,22);
     const a=u-h*.293;
     d(a-.245,0,v-.052,a+.245,.0125,v+.052,22);
    }
   }
   const z=36+k*8.64;
   const x=1.91*k;
   d(x-1.72,0,z-.135,x+1.72,.0125,z+.135,22);
   arrow(s,e*36+x,36+12.42*k,k>0?2:0);
   arrow(s,e*36+x,-34+6*k,k>0?2:0);
  }
  for(let z=-97;z<=85;z+=5){
   if(z>26&&z<46)continue;
   d(-.056,0,z,.056,.025,z+.088,54);
  }
  seal(s,d);
  // The span's twin gold lines and white shoulders continue to the crossing.
  const p=pen(0,0,36,e>0?1:3);
  for(const k of [-1,1]){
   p(k*.106-.047,0,18,k*.106+.047,.0125,28.42,23);
   p(k*3.27-.067,0,18,k*3.27+.067,.0125,28.42,22);
   p(k*3.27-.067,0,43.58,k*3.27+.067,.0125,64,22);
  }
  for(let a=44;a<64;a+=5)p(-.0625,0,a,.0625,.0125,a+2.49,22);
  for(const a of [29,41]){
   for(let j=0;j<12;j++){
    const u=(j-5.5)*.76;
    p(u-.198,0,a,u+.198,.0125,a+2,22);
   }
  }
  p(-3.13,0,28.1,-.25,.0125,28.37,22);
  p(.25,0,43.63,3.13,.0125,43.9,22);
  seal(s,p);
  arrow(s,e*24.5,36+e*1.68,e>0?1:3);
  arrow(s,e*47.5,36-e*1.68,e>0?3:1);
  for(const z of [-74,-24,17,67])cover(s,e*35.13,z);
 }
}
