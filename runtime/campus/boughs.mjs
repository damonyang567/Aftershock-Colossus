import {Mesh,random,P,TAU} from './mesh.mjs';
// Master trees are 3-D branch networks. Dense and distant shapes use the
// same scaffold, colours and main lobes so a change of detail keeps its outline.
const palettes=[
  [0x32663a,0x39763a,0x537f36,0x6e903e,0x3b712d,0x4d7e3f,0x86a349,0x498344],
  [0x586a2c,0x73842f,0x81913c,0x999f45,0x778330,0x9eaa49,0x909d32,0xb1a43a]
];
const lerp=(A,B,k)=>A.map((a,i)=>a+k*(B[i]-a));
function fan(m,r,x,y,z,yaw,radius,dense){
 const s=Math.sin(yaw),c=Math.cos(yaw),slope=r()*.19-.3;
 const up=.067+r()*.18;
 const p=(t,f)=>{
   const q=t*radius;
   return [x+q*c-f*s,y+Math.sin(Math.PI*t)*up+q*slope+f*.037,z+q*s+f*c];
 };
 const green=r()>.4?0x56813b:0x3e6d38;
 for(let j=0;j<4;j++){
   const a=j*.25,b=a+.25;
   const w=t=>Math.sin(Math.PI*t)**.43*.28;
   m.quad(p(a,-w(a)),p(b,-w(b)),p(b,w(b)),p(a,w(a)),green,P.foliage,1,1,1.15);
 }
 if(dense){
   for(let j=1;j<=14;j++){
     const a=j/15;
     for(const sign of [-1,1]){
       const w=sign*.33*Math.sin(Math.PI*a)**.54;
       const v=p(a+.143,w);v[1]-=.067;
       m.tri(p(a,0),p(a+.06,0),v,green,P.foliage,1.06);
     }
   }
 }
}
function palm(m,r,dense){
 const trunk=0x80644c;
 m.frustum(0,0,0,.068,.043,.85,trunk,0,dense?9:5,0,1);
 if(dense){
   for(let i=1;i<24;i++)m.frustum(0,i*.034,0,.069-i*.001,.068-i*.001,.004,0x746251,0,7);
 }
 for(let i=0;i<16;i++)fan(m,r,0,.871,0,i*2.399,.86+r()*.16,dense);
 m.frustum(0,.85,0,.091,.02,.172,0x6b8e45,P.foliage,8);
}
function crown(m,r,dense,warm,index){
 const palette=palettes[warm?1:0],wood=0x655035;
 const trunk=warm?.048:.055;
 m.frustum(0,-.006,0,trunk,trunk*.58,.388,wood,P.wood,dense?10:6);
 if(dense){
   for(let j=0;j<6;j++){
     const a=j*TAU/6;
     m.beam([0,.079,0],[Math.sin(a)*.126,.003,Math.cos(a)*.119],.023,0x584634);
   }
 }
 const count=warm?9:12;
 for(let j=0;j<count;j++){
   const a=j*2.39996+r()*.37;
   const u=j/(count-1),c=Math.cos(a),s=Math.sin(a);
   const span=.182+.512*Math.pow(1-u,.74);
   const x=c*span,z=s*span;
   const y=.491+.351*u+.063*r();
   const branch=[0,.224+.163*u,0],mid=[x*.44,y-.135,z*.44],end=[x,y,z];
   const rad=.326+r()*.135;
   const rise=(.119+r()*.092)*(warm?1.22:1.);
   const dye=palette[(j+index*2)%palette.length];
   m.beam(branch,mid,(1.-u*.31)*.039,wood,P.wood);
   m.beam(mid,end,.019,wood,P.wood);
   if(dense){
     const stub=[mid[0]*1.34+.21*s,mid[1]+.062,mid[2]*1.34-.21*c];
     m.beam(lerp(branch,mid,.76),stub,.015,wood,P.wood);
     if(j%3===0&&!warm)for(let t=0;t<4;t++){
       const q=lerp(mid,end,.05+.071*t);
       m.beam(q,[q[0]-.012,q[1]-.13-.027*Math.cos(a+t),q[2]+.016],.0028,0x614b34,P.wood);
     }
   }
   // Seed per lobe rather than per LOD, retaining trunk and branch geometry.
   const shape=random(index*97113+299*j+49);
   function mass(x,y,z,rx,ry,rz,n,colour,ao){
     const a=[x-.047,y+ry,z+.027],b=[x+.038,y-ry*.826,z-.051];
     const pts=[];
     for(let i=0;i<n;i++){
       const ang=i*TAU/n,w=.74+.36*shape();
       pts.push([x+Math.sin(ang)*rx*w,y+ry*(shape()-.53)*.61,z+Math.cos(ang)*rz*w]);
     }
     for(let i=0;i<n;i++){
       const u=pts[i],v=pts[(i+1)%n];
       m.tri(a,u,v,colour,P.foliage,ao*(.85+.24*shape()));
       m.tri(b,u,v,colour,P.foliage,ao*(.465+.18*shape()));
     }
   }
   mass(x,y,z,rad,rise,rad,7,dye,.86+u*.36);
   if(dense)for(let i=0;i<5;i++){
     const angle=a+TAU*i/5;
     const k=rad*(.475+shape()*.483);
     const tone=palette[Math.floor(shape()*palette.length)];
     const v=shape()*.95-.34;
     const u0=x+Math.cos(angle)*k,v0=y+v*rise,w0=z+Math.sin(angle)*k;
     mass(u0,v0,w0,.56*rad,.66*rise,.54*rad,5,tone,1.+v*.53);
     for(let l=0;l<7;l++){
       const b=shape()*TAU,x1=u0+Math.cos(b)*rad*.38,y1=v0+(shape()-.38)*rise,z1=w0+Math.sin(b)*rad*.38;
       m.tri([x1-.062,y1,z1],[x1+.084,y1+.038,z1-.041],[x1+.024,y1-.046,z1+.099],tone,P.foliage,1.17);
     }
   }
 }
}
export function template(id,hi){
 const seed=random(42991+id*78903),m=Mesh();m.cell(0,0);
 if(id>=6)palm(m,seed,hi);
 else crown(m,seed,hi,id>=3,id%3);
 return m.finish().data;
}

// At street distance the coarse mesh retains the trunk and individual limbs.
// At a few hundred metres the span of a lobe covers just a handful of pixels.
// Keep a multi-lobed crown in that range without the subpixel branch network.
export function silhouette(id){
 const m=Mesh(),rng=random(341691+id*431);
 m.cell(0,0);
 if(id>=6){
   m.frustum(0,0,0,.063,.032,.864,0x80644c,P.wood,4);
   for(let j=0;j<11;j++){
     let a=j*2.399,r=.73+.246*rng(),c=Math.cos(a),s=Math.sin(a);
     const centre=[0,.872,0],tip=[c*r,.583+rng()*.29,s*r];
     const p=[c*.446+s*.204,.964,s*.446-c*.204],q=[c*.446-s*.204,.955,s*.446+c*.204];
     m.tri(centre,p,q,0x54813b,P.foliage,1.15);
     m.tri(tip,p,q,0x416934,P.foliage,1.23);
   }
 }else{
   const palette=palettes[id>=3?1:0];
   m.frustum(0,0,0,.062,.039,.68,0x655035,P.wood,4);
   for(let j=0;j<5;j++){
     const angle=j*2.399+id*.26,r=j===4?0:.488;
     const x=r*Math.cos(angle),z=r*Math.sin(angle),y=j===4?.773:.542+.074*rng();
     const colour=palette[(j+id*2)%palette.length],span=j===4?.738:.584;
     const hi=[x,y+(j===4?.262:.27),z],lo=[x,y-.206,z];
     const p=i=>[x+span*Math.cos(i*TAU/5+angle),y+Math.sin(i*TAU/5)*.04,z+span*Math.sin(i*TAU/5+angle)];
     for(let i=0;i<5;i++){
       m.tri(hi,p(i),p(i+1),colour,P.foliage,1.062);
       m.tri(lo,p(i),p(i+1),colour,P.foliage,.521);
     }
   }
 }
 return m.finish().data;
}
