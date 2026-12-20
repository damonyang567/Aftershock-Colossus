import {supportGrip} from './rescueGrip.js';
// The launcher is seen from a few centimetres away. Turn the rings
// and the rolled lip on the same bore axis. Edge normals come from
// each individual bevel, including inside the front sight.
export const gunLayout={steelNormal:"float32x3",stockCode:"float32x3"};
// Mesh creation and each level of detail reuse the same circle samples.
// Even entries are edges. Odd entries are normals of machined flats.
const rings=[];
function circle(segments){
 if(rings[segments])return rings[segments];
 const row=[],arc=6.283185307/segments;
 for(let i=0;i<=2*segments;i++)row.push([Math.cos(i*.5*arc),Math.sin(i*.5*arc)]);
 rings[segments]=row;
 return row;
}
export function lathe(m,closeCaps=false){
 function point(p,n,paint,edge=0,part=0){
  m.vertex(p[0],p[1],p[2]-.5,n[0],n[1],n[2],paint,edge,part);
 }
 function block(x,y,z,w,h,l,paint,edge=0,part=0){
  const mid=[x,y,z],half=[w*.5,h*.5,l*.5];
  for(let i=0;i<3;i++)for(const sign of [-1,1]){
   const n=[0,0,0];n[i]=sign;
   for(const j of [0,1,2,2,1,3]){
    const a=(i+1)%3,b=(i+2)%3,p=mid.slice();
    p[i]+=half[i]*sign;p[a]+=half[a]*(j&1?1:-1);p[b]+=half[b]*(j&2?1:-1);
    point(p,n,paint,edge,part);
   }
  }
 }
 function turn(x,y,profile,paint,segments=40,axis=2,part=0,flats=false){
  const ring=circle(segments);
  for(let k=0;k+1<profile.length;k++){
   const a=profile[k],b=profile[k+1],id=a[2]??paint;
   const dr=b[1]-a[1],dz=b[0]-a[0],len=Math.sqrt(dr*dr+dz*dz);
   if(len<.000001)continue;
   const nz=-dr/len;
   // A cap that ends at zero radius closes with one triangle per side.
   const corners=closeCaps&&a[1]===0?[2,1,3]:closeCaps&&b[1]===0?[0,1,2]:[0,1,2,2,1,3];
   for(let j=0;j<segments;j++){
    for(const f of corners){
     const v=f&1?b:a,radial=ring[2*j+(f&2)],face=flats?ring[2*j+1]:radial;
     const X=x+v[1]*radial[0],Y=y+v[1]*radial[1];
     const nx=face[0]*dz/len,ny=face[1]*dz/len,edge=v[3]||0;
     if(axis===2)m.vertex(X,Y,v[0]-.5,nx,ny,nz,id,edge,part);
     else if(axis===0)m.vertex(v[0],X,Y-.5,nz,nx,ny,id,edge,part);
     else m.vertex(X,v[0],Y-.5,nx,nz,ny,id,edge,part);
    }
   }
  }
 }
 return {point,block,turn};
}
// A cast body has a narrow bevel even where the casting is almost flat.
// Keep a continuous ribbon around each boss so highlights survive rotation.
export function rounded(m){
 const {turn,point}=lathe(m,true);
 function pad(x,y,z,w,h,l,r,paint,part=0){
  const mid=[x,y,z],d=[w*.5,h*.5,l*.5];
  r=Math.min(r,d[0]*.85,d[1]*.85,d[2]*.85);
  function pt(sign,i){
   const p=[];
   for(let j=0;j<3;j++){
    p[j]=mid[j]+sign[j]*(d[j]-(i===j?0:r));
   }
   return p;
  }
  function facet(a,b,c,d,n,t){
   for(const v of [a,b,c,c,b,d])point(v,n,paint,t,part);
  }
  for(let i=0;i<3;i++){
   const a=(i+1)%3,b=(i+2)%3;
   for(const u of [-1,1]){
    const quad=[],face=[0,0,0];face[i]=u;
    for(let j=0;j<4;j++){
     const s=[0,0,0];s[i]=u;s[a]=j&1?1:-1;s[b]=j&2?1:-1;
     quad.push(pt(s,i));
    }
    facet(quad[0],quad[1],quad[2],quad[3],face,.023);
    for(const v of [-1,1]){
     const s=[0,0,0];s[i]=u;s[a]=v;
     const n=s.map(q=>q*.707107);
     s[b]=-1;const A=pt(s,i),B=pt(s,a);s[b]=1;
     facet(A,B,pt(s,i),pt(s,a),n,.75);
    }
   }
  }
  for(let j=0;j<8;j++){
   const s=[j&1?1:-1,j&2?1:-1,j&4?1:-1],n=s.map(q=>q*.57735);
   for(let k=0;k<3;k++)point(pt(s,k),n,paint,.936,part);
  }
 }
 // Turn each fastener perpendicular to the curved tube. The recessed
 // socket and the edge of its washer are geometry, even in silhouette.
 function stud(angle,z,h,r,part=0){
  const u=Math.cos(angle),v=Math.sin(angle);
  const radial=lathe({vertex(x,y,t,nx,ny,nz,id,edge,p){
   m.vertex(x*u-y*v,x*v+y*u,t,nx*u-ny*v,nx*v+ny*u,nz,id,edge,p);
  }},true);
  radial.turn(0,z,[[h-.004,r*1.4],[h+.001,r*1.42,1,.46],[h+.003,r*1.21,1,.58],[h+.003,r*.62]],1,14,0,part);
  radial.turn(0,z,[[h+.002,r*.965],[h+r*.78,r*.965,1,.36],
    [h+r*.98,r*.781,3,.87],[h+r*.98,r*.43,1,.47],
    [h+r*.85,r*.356,2],[h+r*.31,r*.356,2],[h+r*.31,0]],1,6,0,part,true);
 }
 function band(z,w,p,r=.080,part=0){
  const a=z-w*.5,b=z+w*.5;
  turn(0,0,[[a,.073],[a,r-.0014,p,.56],[a+.0014,r,p,.21],
   [b-.0014,r,p,.26],[b,r-.0014,p,.71],[b,.073]],p,44,2,part);
 }
 // The sight wraps the stock instead of floating on a cuboid.
 function saddle(z,w){
  const a=z-w*.5,b=z+w*.5;
  const path=[[a,.073,0],[a,.088,.65],[a+.002,.09,.34],
   [b-.002,.09,.27],[b,.088,.73],[b,.073,0]];
  const arc=.459;
  for(let j=1;j<path.length;j++){
   const u=path[j-1],v=path[j],dz=v[0]-u[0],dr=v[1]-u[1],l=Math.sqrt(dz*dz+dr*dr);
   for(let i=0;i<10;i++)for(const f of [0,1,2,2,1,3]){
    const p=f&1?v:u,t=arc*((i+(f>>1))*.2-1),x=Math.sin(t),y=Math.cos(t);
    point([p[1]*x,p[1]*y,p[0]],[x*dz/l,y*dz/l,-dr/l],1,p[2]);
   }
  }
  for(const sign of [-1,1]){
   const x=sign*Math.sin(arc),y=Math.cos(arc);
   for(let j=1;j<path.length-1;j++)for(const p of [path[0],path[j],path[j+1]])
    point([p[1]*x,p[1]*y,p[0]],[sign*y,-sign*x,0],1,p[2]);
  }
 }
 return {pad,stud,band,saddle};
}
// Rolled rear lip of the peep sight. The cross section is round,
// including the inside shoulder, so a sky highlight travels around
// the ring as the player's heading changes.
function aperture(m){
 const {point}=lathe(m);
 const rim=circle(44),path=[];
 function arc(centre,start,steps){
  for(let i=0;i<=steps;i++){
   const theta=start+3.14159265359*i/steps;
   const radial=Math.sin(theta),along=-Math.cos(theta);
   path.push([.0291+.0051*radial,centre+.0051*along,radial,along]);
  }
 }
 arc(.7221,-1.57079632679,6);
 arc(.7349,1.57079632679,3);
 path.push(path[0]);
 for(let i=1;i<path.length;i++)for(let j=0;j<44;j++){
  for(const f of [0,1,2,2,1,3]){
   const [r,z,n,w]=path[i-1+(f&1)],[x,y]=rim[2*j+(f&2)];
   point([x*r,.125+y*r,z],[x*n,y*n,w],13,.27+.41*Math.abs(w));
  }
 }
}
export function tube(m){
 const {turn}=lathe(m,true);
 const {pad,stud,band,saddle}=rounded(m);
 // Continuous spun olive shell. The rear sleeve is a separate rubber
 // part, with two turned lips at the shoulder end and a knurled cuff.
 turn(0,0,[[.107,.078],[.242,.077],[.286,.075],[.709,.075],
  [.721,.073,0,.43],[.792,.073],[.798,.071,1],[.831,.071,1],
  [.837,.069,3,.67],[.84,.061,1,.64],[.839,.058,1],[.831,.057,1],[.181,.057]],0,56);
 turn(0,0,[[.109,.086],[.152,.088],[.163,.089],[.178,.089],[.188,.086],
  [.205,.086],[.213,.088],[.221,.088],[.227,.086],[.234,.084],[.238,.075]],2,56);
 band(.254,.033,2,.081);
 band(.3365,.018,1,.0788);
 band(.612,.021,0,.079);
 band(.756,.012,1,.0749);
 turn(0,0,[[.782,.073],[.79,.075,2],[.792,.08,2,.19],
   [.796,.083,2,.29],[.808,.083,2],[.813,.08,1,.61],[.817,.078,1],[.824,.076,1,.56],[.824,.071]],1,48);
 for(const z of [.279,.479,.612])for(const a of [1.06,2.221,3.14]){
  if(a===3.14&&z===.479)continue;
  stud(a,z,z===.612?.079:.075,.0061);
 }
 // The front leaf folds onto a trunnion. A bored blackened aperture
 // and a fine brass post sit at the original optical centre.
 pad(0,.078,.733,.049,.022,.049,.0047,1);
 pad(0,.094,.728,.022,.017,.025,.0032,1);
 turn(.087,.729,[[-.031,.0001],[-.031,.006,1,.7],[-.029,.008,1,.57],[.028,.008,1],[.03,.006,1,.6],[.03,0]],1,14,0);
 aperture(m);
 pad(0,.1135,.727,.0028,.0238,.004,.0008,1);
 turn(0,.125,[[.724,.0001],[.724,.00154],[.726,.00154],[.726,0]],7,10);
 // The breech slide travels on a steel tongue and wears a small
 // safety witness on the shooter's side. Its travel is from breech.js.
 pad(0,.074,.525,.014,.006,.144,.0023,1);
 pad(0,.082,.575,.035,.012,.042,.003,1,1);
 pad(-.013,.083,.57,.019,.009,.038,.002,1,1);
 turn(.081,.569,[[-.029,.0],[-.029,.0037,3,.91],[-.027,.0051,1],[.022,.0051,1],[.024,.0032,1],[.024,0]],1,9,0,1);
 pad(-.011,.082,.5513,.0075,.0024,.0015,.00042,12,1);
 // Low, steel tangent sight with a shallow rectangular notch. The
 // rear cheeks frame the front post when the shoulder comes up.
 saddle(.373,.052);
 pad(0,.09,.373,.045,.011,.041,.0023,1);
 for(const side of [-1,1]){
  pad(side*.0145,.106,.367,.010,.029,.017,.0027,1);
  pad(side*.0145,.116,.3583,.0031,.0014,.00055,.00018,4);
 }
 turn(.102,.371,[[-.022,.001],[-.022,.004,1,.52],[-.02,.0056,1,.69],[.02,.0056,1],[.022,.004,1,.51],[.022,.001]],1,14,0);
 // Shaped fore-end and gloved support hand.
 pad(-.011,-.077,.596,.069,.022,.136,.004,2);
 pad(-.026,-.111,.581,.051,.061,.058,.009,1);
 pad(-.046,-.104,.503,.043,.118,.073,.004,0);
 turn(-.083,.487,[[-.071,0],[-.071,.004,1,.71],[-.069,.006,1,.48],[-.066,.006]],1,10,0);
 turn(-.101,.487,[[-.071,0],[-.071,.004,1,.71],[-.069,.006,1,.48],[-.066,.006]],1,10,0);
 supportGrip(m);
}

export function missile(m){
 const {turn,block}=lathe(m);
 turn(0,0,[[.001,.007],[.001,.011],[.023,.013,0],[.078,.038],[.112,.047],[.127,.049,5],
  [.146,.049,0],[.163,.049],[.232,.025,3],[.284,.025,1],[.291,.026],[.331,.027,9],
  [.335,.021,8],[.338,.009]],0,24);
 for(const v of [-1,1]){
  block(v*.038,0,.26,.028,.004,.084,1);
  block(0,v*.038,.26,.004,.028,.084,1);
 }
}
