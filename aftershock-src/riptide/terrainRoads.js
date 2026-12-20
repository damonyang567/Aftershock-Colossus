// The Strada Alta is a scenic continuation beyond the west play boundary.
// Lateral offsets use a common sampled tangent: on the two narrow returns
// the parapet, arch soffit and white edge all meet at the same stations.
const stone=[.49,.396,.262], limestone=[.695,.598,.427], ivory=[.89,.787,.62],
 shade=[.16,.125,.091], pavement=[.073,.081,.091], iron=[.044,.058,.059],
 white=[.795,.761,.673], amber=[1,.46,.075,2], dark=[.014,.018,.021];
const route=[];
function section(bays,fn){
 const n=bays*6;
 for(let j=route.length?1:0;j<=n;j++)route.push(fn(j/n));
}
const pi=Math.PI;
section(1,t=>[-82+11*Math.sin(t*pi*.5),8+1.1*t,39+11*Math.cos(t*pi*.5)]);
section(8,t=>[-71-3*t-1.4*Math.sin(t*2*pi),9.1+7.9*t,39-91*t]);
section(3,t=>[-82.5+8.5*Math.cos(t*pi),17+3*t,-52-8.5*Math.sin(t*pi)]);
section(8,t=>[-91+3*Math.sin(2*pi*t)*Math.sin(pi*t),20+8*t,-52+87*t]);
section(3,t=>[-99.5+8.5*Math.cos(t*pi),28+3*t,35+8.5*Math.sin(t*pi)]);
section(9,t=>[-108-2*t+3.8*Math.sin(2*pi*t)*Math.sin(pi*t),31+7*t,35-99*t]);
section(1,t=>[-119+9*Math.cos(t*pi*.5),38+t,-64-9*Math.sin(t*pi*.5)]);
const end=route.length-1;
export function nearRoad(x,z){
 if(x> -65||x< -125||z< -78||z>56)return false;
 for(let j=0;j<=end;j+=2){
  const p=route[j];
  if((x-p[0])**2+(z-p[2])**2<32)return true;
 }
 return false;
}
const frames=route.map(([x,y,z],i)=>{
 const a=route[Math.max(0,i-1)],b=route[Math.min(end,i+1)];
 const dx=b[0]-a[0],dz=b[2]-a[2],r=1/Math.hypot(dx,dz);
 return (u,v=0,w=0)=>[x+r*(dz*u+dx*w),y+v,z+r*(dz*w-dx*u)];
});
function coupe(d,j,side,paint){
 const p=frames[j],a=p(0),b=frames[j+1](0);
 const grade=(b[1]-a[1])/Math.hypot(b[0]-a[0],b[2]-a[2]);
 const q=(x,y,z)=>p((1.36+x)*side,y+grade*z*side,z*side);
 // Seat both axles on the grade and darken the footprint under the sill.
 d.face(q(-.9,.023,-1.84),q(-.9,.023,1.84),q(.9,.023,1.84),q(.9,.023,-1.84),[.022,.026,.03]);
 const panel=(y,z,len,w,h,c)=>d.steel(q(0,y,z-len*.5),q(0,y,z+len*.5),w,c,h);
 panel(.36,0,3.72,1.57,.36,paint);
 panel(.61,0,3.65,1.53,.19,paint);
 panel(.85,-.18,1.98,1.37,.38,[.032,.067,.092]);
 panel(1.08,-.25,1.61,1.36,.11,paint);
 for(const sign of [-1,1]){
  for(const k of [-1,1]){
   d.tube(q(sign*.683,.299,k*1.2),q(sign*.842,.299,k*1.2),.305,dark,6,.305,false,true);
  }
  d.rail(q(.41*sign,.49,1.87),q(.71*sign,.49,1.87),.123,ivory);
  d.rail(q(.42*sign,.49,-1.87),q(.71*sign,.49,-1.87),.132,[.89,.027,.01,2]);
 }
}
function mouth(d,j){
 const p=frames[j],k=j?1:-1;
 // A short stone-lined barrel vault runs into a rock buttress.
 const at=(u,v,w)=>p(k*u,v,k*w);
 for(let i=0;i<12;i++){
  const arc=(a,r,t)=>at(r*Math.cos(a*pi/12),.65+r*Math.sin(a*pi/12),t);
  d.face(arc(i,3.36,0),arc(i+1,3.36,0),arc(i+1,3.36,5),arc(i,3.36,5),shade);
  d.face(arc(i,3.36,0),arc(i,4.04,0),arc(i+1,4.04,0),arc(i+1,3.36,0),i%2?limestone:stone);
  d.face(arc(i,4.04,0),arc(i+1,4.04,0),arc(i+1,4.04,5),arc(i,4.04,5),stone);
 }
 d.steel(at(0,1.8,5),at(0,1.8,5.3),7.7,dark,4.73);
 d.steel(at(0,-.22,0),at(0,-.22,6),7.5,pavement,.44);
 for(const a of [-3.72,3.72])d.steel(at(a,-3,0),at(a,-3,5),.72,stone,7.3);
}
// Mature stone pines break into offset, wind-sheared umbrellas. The crowns
// share a branch fork but differ in depth and in their exposure to sunlight.
function grove(d,height){
 let seed=61125;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const beds=[],bark=[.141,.076,.037];
 for(let j=0;j<380&&beds.length<43;j++){
  const [x,,z]=frames[(j*89)%end]((j%3?1:-1)*(6.2+rand()*4.1));
  if(x> -68||x< -121||nearRoad(x,z)||beds.some(([u,v])=>(u-x)**2+(v-z)**2<12))continue;
  const y=height(x,z);
  if(!(y>1))continue;
  beds.push([x,z]);
  const h=4.6+rand()*6,lean=h*(rand()-.29)*.21,r=h*(.15+rand()*.073);
  const tint=rand()<.32?[.18,.239,.043]:[.059,.131,.047];
  const fork=[x+lean*.43,y+h*.47,z+.1];
  d.rail([x,y-1.5,z],fork,h*.046,bark);
  const phase=pi*rand();
  for(let j=0;j<3;j++){
   const a=phase+j*2.4,u=Math.cos(a),v=Math.sin(a);
   const w=r*(.76+rand()*.43),cx=x+lean+u*r*.81,cz=z+v*r*.87,cy=y+h*(.63+j*.118);
   const tone=.68+j*.19+rand()*.31;
   const col=t=>tint.map(c=>c*t*tone).concat(27);
   const lower=[[cx,cy-w*.6,cz],col(.38),[0,-1,0]];
   const top=[[cx+w*.16,cy+w*.64,cz-w*.21],col(1.51),[0,1,0]];
   d.rail(fork,[cx,cy,cz],h*.022,bark);
   const ring=[];
   for(let k=0;k<6;k++){
    const phi=a+k*pi/3,c=Math.cos(phi),s=Math.sin(phi),reach=w*(.68+rand()*.62);
    ring.push([[cx+reach*c,cy+w*(rand()*.48-.21),cz+reach*s],col(.56+rand()*.71),[c,.22,s]]);
   }
   for(let k=0;k<6;k++){
    const n=(k+1)%6;
    d.slope(ring[k],top,ring[n]);d.slope(ring[k],ring[n],lower);
   }
  }
 }
}
// Creepers wind across the exposed downstream corner of selected piers.
function ivy(d,a,j,height){
 const s=a(1)[0]>a(-1)[0]?1:-1;
 const [x,y,z]=a(3.04*s),bottom=height(x,z)-y-.37;
 const rise=Math.min(5.9,-bottom-4.22);
 if(rise<.76)return;
 for(let k=0;k<3;k++){
  const length=rise*(.57+.42*Math.cos(k*4+j)),offset=(k-1)*.49;
  let last;
  for(let i=0;i<=4;i++){
   const f=i/4,w=(.47-.4*f)*(.85+.24*Math.cos(j+k+i*2.5));
   const u=offset+.14*Math.sin(j+2*i+k),v=bottom+f*length;
   const wall=3.08+.21*Math.min(1,Math.max(0,(-v-6.5)/(y-4.5)));
   const p=a(s*(wall+.08*Math.cos(i*3+j)),v,u-w);
   const q=a(s*(wall+.08*Math.sin(k+i)),v+.2,u+w);
   // Alternate spreading leaves and a shadowed fold that tucks into the stone.
   if(i>0){
    const side=(i+k)%2?1:-1;
    const leaf=a(s*(wall+.24),v-.26,u+side*(w+.28));
    const fold=a(s*(wall-.21),v-.52,u);
    d.face(p,q,leaf,null,[.081+.024*i,.167+.031*i,.028,27]);
    d.face(p,leaf,fold,null,[.037,.106,.021,27]);
   }
   if(last)d.face(last[0],last[1],q,p,[.042+.022*i,.092+.032*i,.024,27]);
   last=[p,q];
  }
 }
}
// Two cantilevered belvederes. Each follows the grade of its two approach
// spans, so the landing and the outside curb share the same endpoints.
const lookouts=[[96,1],[162,-1]];
function lookout(d,j,s){
 const a=frames[j],q=(u,v,w)=>a(u*s,v,w*s);
 const edge=[[2.82,-2.06],[5.4,-2.06],[6.65,-1.05],[6.65,1.05],[5.4,2.06],[2.82,2.06]];
 const deck=q(4.3,.055,0);
 for(let i=0;i<edge.length;i++){
  const [u,v]=edge[i],[r,t]=edge[(i+1)%edge.length];
  const pt=(x,z,y)=>q(x,y+z*s*.081,z);
  d.face(deck,pt(r,t,.055),pt(u,v,.055),null,limestone);
  d.face(pt(u,v,.055),pt(r,t,.055),pt(r,t,-.33),pt(u,v,-.33),stone);
  d.rail(pt(u,v,.03),pt(u,v,1.09),.108,iron);
  if(i<5){
   d.rail(pt(u,v,1.07),pt(r,t,1.07),.104,iron);
   d.rail(pt(u,v,.5),pt(r,t,.5),.064,iron);
  }
 }
 for(const w of [-.77,.77])d.steel(q(2.77,-3.89,w),q(6.28,-.23,w),.29,stone);
 d.rail(q(4.8,-.11,0),q(4.8,3.25,0),.121,iron);
 for(const w of [-1.61,1.61]){
  d.tube(q(4.94,-.13,w),q(4.94,.67,w),.27,[.496,.158,.064],6,.41,false,true);
  for(let i=0;i<6;i++){
   const t=i*pi/3;
   const center=q(4.94,.61,w),tip=q(4.94+.53*Math.cos(t),.96+.22*Math.sin(4*t),w+.53*Math.sin(t));
   const side=q(4.94+.27*Math.cos(t+1),1.16,w+.27*Math.sin(t+1));
   d.face(center,side,tip,null,i%3?[.108,.235,.032,27]:[.7,.033,.122]);
  }
 }
 const hem=i=>q(4.8+1.56*Math.cos(i*pi/5),2.57,1.56*Math.sin(i*pi/5));
 for(let i=0;i<10;i++)d.face(hem(i),q(4.8,3.18,0),hem(i+1),null,i%2?ivory:[.77,.114,.022]);
 d.steel(q(5.72,.62,-.82),q(5.72,.62,.82),.52,[.358,.152,.05],.14);
 for(const w of [-.63,.63])d.rail(q(5.72,-.1,w),q(5.72,.62,w),.13,iron);
}
// The joints step back towards the springing. Base courses sit below
// grade on the uphill face, and widen where exposed on the valley side.
function pier(d,a,h,height){
 let previous;
 for(const [y,w,r,f] of [[-h,3.27,1.13,.48],[-6.5,3.06,.91,.76],[-6.28,3.09,.96,.99],[-6.17,3,.83,.61],[-5.2,2.99,.8,.87],[-4.5,2.96,.77,.94]]){
  const ring=[a(-w,y,-r),a(w,y,-r),a(w,y,r),a(-w,y,r)];
  if(previous)for(let i=0;i<4;i++){
   const n=(i+1)%4;
   if(height&&ring[i][1]<height(ring[i][0],ring[i][2])-.6&&ring[n][1]<height(ring[n][0],ring[n][2])-.6)continue;
   d.face(previous[i],ring[i],ring[n],previous[n],stone.map(c=>c*f));
  }
  previous=ring;
 }
 d.steel(a(-3.11,-4.18),a(3.11,-4.18),1.93,limestone,.39);
 d.steel(a(-3.03,-4.48),a(3.03,-4.48),1.74,shade,.19);
}
// Short ribbons of broken limestone, juniper and flowering broom follow
// the contour between cuts. Each group leans into the valley together.
function ledges(d,height){
 let seed=306;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let j=0;j<54;j++){
  const valley=j>=48,pos=frames[valley?9+8*(j-48):(j*83)%end],side=valley?-1:j%2?1:-1;
  const dist=valley?-pos(0)[0]-68.5:4.6+rand()*3.9,scale=1.2+rand()*1.7,dip=rand()-.41;
  for(let k=0;k<4;k++){
   const [x,,z]=pos(side*(dist+rand()*.7),0,(k-2)*scale*.6);
   if(x> -66.9||x< -122)continue;
   const y=height(x,z);
   if(y<.3&&!valley)continue;
   const shrub=k===3||rand()<.31, r=(.49+rand()*.46)*scale;
   const h=shrub?r*.78:r*(.68+rand()*1.21),tone=.65+rand()*.55;
   const tint=shrub?(rand()<.19?[.53,.31,.025]:[.106,.173,.031]):[.372,.323,.27];
   const upper=[],root=[x-r*.12,y-r*2.35,z];
   for(let i=0;i<5;i++){
    const a=2*pi*i/5+.37,b=r*Math.sin(a)*.86,c=r*Math.cos(a)*.8;
    upper.push([x+c*.72+r*.26,y+h*(.47+rand()*.35)+c*dip*.37,z+b*.77]);
   }
   const top=[x+r*.29,y+h,z+h*dip*.32];
   for(let i=0;i<5;i++){
    const n=(i+1)%5,base=tone*(.45+.33*rand()),cap=tone*(.87+.48*rand());
    d.face(root,upper[i],upper[n],null,tint.map(c=>c*base).concat(shrub?27:0));
    d.face(upper[i],top,upper[n],null,tint.map(c=>c*cap).concat(shrub?27:0));
   }
  }
 }
}
// The deck only needs a new cross section every third sample on open
// grades. Keep every station on hairpins and at the belvedere thresholds.
// Arch stones and paint share interpolated cross sections along each chord.
const spans=new Map();
for(let i=0;i<end;){
 const straight=(i>=6&&i<54)||(i>=72&&i<120)||(i>=138&&i<192);
 const n=straight&&!lookouts.some(([j])=>i>=j-3&&i<j+3)?3:1;
 const a=frames[i],b=frames[i+n];
 spans.set(i,b);
 for(let k=1;k<n;k++){
  const t=k/n;
  frames[i+k]=(u,v,w)=>{
   const p=a(u,v,w),q=b(u,v,w);
   return p.map((x,l)=>x+t*(q[l]-x));
  };
 }
 i+=n;
}
export function roads(d,height){
 for(let i=0;i<end;i++){
  const a=frames[i],b=frames[i+1],far=spans.get(i);
  function band(l,y,r,h,c){d.face(a(l,y),far(l,y),far(r,h),a(r,h),c);}
  if(far)band(-3.16,0,3.16,0,pavement);
  if(i%3===0)d.face(a(-.063,.018),b(-.063,.018),b(.063,.018),a(.063,.018),white);
  const arch=t=>-.86-3.45*(1-Math.sqrt(Math.max(0,1-(2*t/6-1)**2)));
  const lo=arch(i%6),hi=arch(i%6+1);
  d.face(a(-2.9,lo),a(2.9,lo),b(2.9,hi),b(-2.9,hi),shade);
  for(const s of [-1,1]){
   const landing=lookouts.some(([j,k])=>s===k&&(i===j-1||i===j));
   if(far){
    band(2.51*s,.019,2.62*s,.019,white);
    const edge=(x,y,z,w,c)=>s>0?band(x,y,z,w,c):band(-z,w,-x,y,c);
    if(!landing){
     edge(2.84,0,2.84,.38,stone);
     edge(2.84,.38,3.18,.38,ivory);
     edge(3.18,.38,3.18,-.23,limestone);
     edge(3.18,-.23,2.9,-.23,shade);
     d.rail(a(s*3,.91),far(s*3,.91),.089,iron);
    }
    edge(2.9,-.23,2.9,-.44,stone.map(c=>c*.54));
   }
   const u=s*2.9,ashlar=(p,q,r,t,c)=>s<0?d.face(p,q,r,t,c):d.face(t,r,q,p,c);
   const streak=.92+.08*Math.sin(i*38.06);
   ashlar(a(u,-.44),a(u,lo+.31),b(u,hi+.31),b(u,-.44),stone.map(c=>c*streak));
   ashlar(a(u,lo),b(u,hi),b(u,hi+.31),a(u,lo+.31),i%2?ivory:limestone);
   if(landing)continue;
   if(!(i%2)){
    d.rail(a(3*s,.38),a(3*s,.94),.112,iron);
    if(!(i%6))d.rail(a(3*s,.75),a(3*s,.86),.143,amber);
   }
  }
 }
 for(let j=0;j<=end;j+=6){
  const a=frames[j],h=route[j][1]+2;
  pier(d,a,h,height);
  if(height&&j%18!==6)ivy(d,a,j,height);
 }
 for(const [j,k,c] of [[15,1,white],[29,-1,[.81,.046,.018]],[59,1,[.93,.46,.02]],[77,1,white],[98,-1,[.053,.25,.38]],[134,1,[.73,.052,.014]],[171,-1,ivory]])coupe(d,j,k,c);
 for(const [j,s] of lookouts)lookout(d,j,s);
 mouth(d,0);mouth(d,end);
 if(height){grove(d,height);ledges(d,height);}
}
