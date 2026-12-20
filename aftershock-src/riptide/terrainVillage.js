// The two hamlets are built in short terraces, with a line of older
// cottages following the narrow contour above each dam approach.
const cream=[.88,.74,.51,9],marble=[.82,.78,.66,9],gold=[.79,.43,.126,9],
 masonry=[.363,.298,.218,9],shade=[.125,.059,.036,9],
 green=[.034,.131,.088,9],bronze=[.072,.058,.037,9],lamp=[.48,.212,.047,2];
const tile=[[.64,.125,.041,9],[.48,.076,.024,9],[.78,.21,.063,9],[.39,.058,.027,9]];
// Open shells for joined masonry. The terrain seals the footings and
// the pantiles close the tops, so neither needs a hidden horizontal cap.
function shell(d,x,y,z,w,h,l,paint,caps){
 const left=x-w*.5,right=x+w*.5,near=z-l*.5,far=z+l*.5;
 const ring=k=>[[left,k,near],[right,k,near],[right,k,far],[left,k,far]];
 const a=ring(y-h*.5),b=ring(y+h*.5);
 if(paint===masonry){
  for(let i=0;i<4;i++)stoneWall(d,b[i],b[(i+1)%4],a[(i+1)%4],a[i]);
 }else d.join(a,b,paint);
 if(caps&1)d.face(...a,paint);
 if(caps&2)d.face(...b,paint);
}
// A cool, damp lower course fades into the sunlit cap of the stone
// retaining walls, using the same four corners as the unshaded wall.
const damp=[.119,.103,.086,9];
function stoneWall(d,a,b,c,e){
 const x=b[0]-a[0],z=b[2]-a[2],inv=1/Math.hypot(x,z);
 const n=[z*inv,0,-x*inv];
 const u=[a,masonry,n],v=[b,masonry,n],w=[c,damp,n],t=[e,damp,n];
 d.slope(u,v,w);d.slope(u,w,t);
}
// Single double-sided bands preserve the silhouette of distant ironwork
// and ridge tiles. Vertical posts face diagonally toward the bay.
function band(d,a,b,width,paint){
 const upright=a[0]===b[0]&&a[2]===b[2];
 const u=upright?width*.39:0,v=upright?0:width*.55,w=u*Math.sign(a[0]);
 const edge=(p,s)=>[p[0]+s*u,p[1]+s*v,p[2]+s*w];
 d.face(edge(a,-1),edge(b,-1),edge(b,1),edge(a,1),paint);
}
function roof(d,x,y,z,a,b,rise,paint){
 const p=(i,j)=>[x+i*a,y,z+j*b];
 const t=Math.max(.23,b-.77*a);
 const near=[x,y+rise,z-t],far=[x,y+rise,z+t];
 // Roman pantiles, long ridge cap, and two hipped gable ends.
 for(const s of [-1,1]){
  d.face(p(s,-1),p(s,1),far,near,paint);
  d.face(p(-1,s),p(1,s),s<0?near:far,null,paint);
  band(d,p(x>0?-1:1,s),s<0?near:far,.114,paint);
 }
 band(d,near,far,.163,paint);
}
function cypress(d,x,y,z,h){
 const p=k=>[x,y+h*k,z],r=h*.105;
 d.rail(p(-.23),p(.285),.24,bronze);
 d.tube(p(.088),p(.38),r*.46,[.027,.079,.021,27],5,r,false,false);
 d.tube(p(.38),p(.93),r,[.046,.126,.031,27],5,r*.29,false,false);
 const end=i=>[x+Math.sin(i*2*Math.PI/5)*r*.29,y+.93*h,z-Math.cos(i*2*Math.PI/5)*r*.29];
 for(let i=0;i<5;i++)d.face(end(i),end(i+1),p(1),null,[.064,.147,.044,27]);
}
function belfry(d,x,y,z,spire){
 const {box,rail,face,tube}=d;
 const chalk=[.94,.753,.437,9];
 const stone=[.91,.635,.326,9];
 box(x,y-4,z,3.14,17.8,3.14,stone);
 for(let i of [-1,1])for(let j of [-1,1])
  box(x+1.49*i,y-2.9,z+1.49*j,.28,15.18,.28,chalk);
 for(const [h,r] of [[.8,3.59],[3.99,3.45],[4.84,3.78],[8.75,3.64],[9.1,4.07]])
  box(x,y+h,z,r,.32,r,cream);
 // The belfry is open on four sides, with voussoirs above each pier.
 for(const s of [-1,1])for(const t of [-1,1])
  box(x+s*1.21,y+6.72,z+t*1.21,.66,3.62,.66,chalk);
 for(let k=0;k<4;k++){
  const a=k*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
  const pt=(u,v,w)=>[x+c*u+s*w,y+v,z-s*u+c*w];
  const arc=(i,w)=>pt(-.92*Math.cos(i*Math.PI/9),7.29+.91*Math.sin(i*Math.PI/9),w);
  for(let j=0;j<9;j++){
   const A=arc(j,1.53),B=arc(j+1,1.53);
   face(A,B,[B[0],y+8.69,B[2]],[A[0],y+8.69,A[2]],chalk);
   face(A,B,arc(j+1,1.06),arc(j,1.06),shade);
  }
  tube(pt(0,2.48,1.57),pt(0,2.48,1.63),1.1,bronze,12);
  tube(pt(0,2.48,1.63),pt(0,2.48,1.67),.94,marble,12);
  rail(pt(0,2.48,1.72),pt(.54,2.73,1.72),.13,bronze);
  rail(pt(0,2.48,1.72),pt(-.45,3.08,1.72),.12,bronze);
 }
 const center=h=>[x,y+h,z];
 tube(center(6),center(7.63),.86,gold,8,.34);
 tube(center(7.53),center(8.9),.11,bronze,6);
 tube(center(9.24),center(10.65),1.95,spire?green:tile[1],8,1.13);
 tube(center(10.64),center(13.98),1.13,spire?green:tile[1],8,.075);
 rail(center(13.97),center(15.54),.12,gold);
 rail([x,y+14.93,z-.58],[x,y+14.93,z+.58],.12,gold);
}
// A stepped processional path climbs past the cottages. Its outer
// parapet is continuous even when adjacent terraces are a storey apart.
function passage(d,a,b,old){
 const n=old?Math.max(4,Math.ceil(Math.abs(a[1]-b[1])/.66)):1;
 const along=old?2:0;
 const at=(i,offset)=>{
  const p=a.map((v,j)=>v+(b[j]-v)*i/n);
  p[along]+=offset;
  return p;
 };
 for(let j=0;j<n;j++){
  const p=at(j,-.71),q=at(j,.71),u=at(j+1,-.71),v=at(j+1,.71);
  const end=u[1];
  if(old){u[1]=p[1];v[1]=p[1];}
  d.face(p,q,v,u,marble);
  if(Math.abs(end-u[1])>.01)d.face(u,v,at(j+1,.71),at(j+1,-.71),cream);
  for(const pair of old||a[0]<0?[[q,v]]:[[p,u]]){
   const [f,g]=pair;
   stoneWall(d,f,g,[g[0],g[1]-8,g[2]],[f[0],f[1]-8,f[2]]);
  }
 }
 const side=old?.69:Math.sign(-a[0])*.69,l=at(0,side),r=at(n,side);
 band(d,l,[l[0],l[1]+.91,l[2]],.115,bronze);
 band(d,[l[0],l[1]+.91,l[2]],[r[0],r[1]+.91,r[2]],.104,bronze);
}
export function village(d,height){
 let key=491;
 const rand=()=>((key=(Math.imul(key,1664525)+1013904223)>>>0)/4294967296);
 const choose=a=>a[Math.floor(rand()*a.length)];
 const {face}=d;
 const box=(x,y,z,w,h,l,c,caps=3)=>shell(d,x,y,z,w,h,l,c,caps);
 const rail=(a,b,w,c)=>band(d,a,b,w,c);
 function villa(side,u,z,tower,old){
  const x=side*u,a=2.82+rand()*.69,b=2.88+rand()*.8;
  const h=[];
  for(const i of [-1,1])for(const j of [-1,1])h.push(height(x+i*a,z+j*b));
  const low=Math.min(...h),high=Math.max(...h);
  const floor=.15+3.328*Math.round((height(x,z)+.71)/3.328);
  const levels=old?2+Math.floor(rand()*2):2+Math.floor(rand()*2.8);
  const eave=Math.max(floor+levels*3.328,.15+3.328*Math.ceil((high+2)/3.328));
  const tint=choose([17,17,17,17,15,15,16,10]);
  const body=[.7,.6,.44,tint],roofTile=choose(tile);
  const foot=Math.min(floor-.43,low-1.16),front=x-side*a;
  box(x,(foot+eave)*.5,z,2*a,eave-foot,2*b,body,0);
  box(x,eave-.22,z,2*a+.48,.32,2*b+.53,cream,1);
  box(x,eave+.01,z,2*a+.69,.19,2*b+.67,shade,1);
  roof(d,x,eave+.11,z,a+.46,b+.43,1.23+rand()*.79,roofTile);
  const deck=front-.76*side;
  box(deck,(floor+low-2.68)*.5,z,1.85,floor-low+2.68,2*b+.69,masonry,0);
  box(deck,floor+.04,z,1.91,.23,2*b+.91,marble,2);
  const edge=deck-.9*side;
  rail([edge,floor+.94,z-b-.39],[edge,floor+.94,z+b+.39],.105,bronze);
  for(const k of [-1,0,1]){
   const v=z+k*(b+.32);
   rail([edge,floor+.08,v],[edge,floor+.96,v],.134,bronze);
  }
  if(rand()<.74){
   const cx=x+side*a*.51,cz=z+b*.44;
   box(cx,eave+1.35,cz,.67,2.38,.74,cream,0);
   box(cx,eave+2.55,cz,.94,.252,.99,roofTile,2);
  }
  if(rand()<.63){
   const balcony=eave-3.328,v=front-side*1.08;
   box(front-.51*side,balcony,z,1.19,.203,2*b-.74,cream);
   rail([v,balcony+.97,z-b+.39],[v,balcony+.97,z+b-.39],.096,bronze);
   for(const j of [-1,0,1]){
    const w=z+j*(b-.4);
    rail([v,balcony,w],[v,balcony+.984,w],.089,bronze);
   }
   const canvas=choose([green,tile[0],cream]);
   for(let i=0;i<5;i++){
    const zz=z-b+.41+i*(2*b-.82)/5,vv=zz+(2*b-.82)/5;
    face([front,balcony+2.93,zz],[front,balcony+2.93,vv],
      [v,balcony+2.49,vv],[v,balcony+2.49,zz],i%2?marble:canvas);
   }
  }
  if(tower)belfry(d,x+side*1.37,eave,z-1.62,side>0);
  else if(rand()<.72){
   const tx=front-side*(old?2.21:3.73),tz=z+(rand()<.5?-1:1)*(b-.56);
   cypress(d,tx,height(tx,tz)-.13,tz,6.4+rand()*5.45);
  }
  if(rand()<.51)rail([front-.18*side,floor+2.3,z+b-.44],[front-.18*side,floor+2.64,z+b-.44],.236,lamp);
  return old?[x,floor+.176,z+b+.96]:[edge-side*.59,floor+.176,z];
 }
 for(const side of [-1,1]){
  for(const north of [true,false]){
   const center=north?-65:35.6;
   for(let row=0;row<3;row++){
    let previous;
    for(let j=-2;j<=2;j++){
     const tower=row===1&&j===0&&north===(side>0);
     if(!tower&&((row===2&&j===2)||(row===0&&rand()<.18)))continue;
     const u=119.3+row*10.84+rand()*1.72;
     if(side<0&&north&&row===0&&j===-1)continue;
     const z=center+j*(north?8.54:7.93)+1.2*Math.sin(row*2+side)+rand()*.66;
     const current=villa(side,u,z,tower,false);
     if(previous&&current[2]-previous[2]<11)passage(d,previous,current,false);
     previous=current;
    }
   }
  }
  let lower;
  for(let i=0;i<5;i++){
   const upper=villa(side,76.9+8.59*i,-83.35+1.26*Math.sin(i*1.6+side),false,true);
   if(lower)passage(d,lower,upper,true);
   lower=upper;
  }
 }
 // Across the water from the switchback road, pairs of sea-facing
 // villas spill down through the gap below the hotel gardens.
 for(const [x,z] of [[73.4,-71],[81.9,-68.4],[72.8,-61.5],[81.5,-59.8],
  [74.1,-51.6],[82,-50.2],[79.8,-36.4],[78.5,-27.7],[81.3,-18.3]]){
  villa(1,x,z,false,true);
 }
 // Above the older cottages, the contours turn across the valley.
 // The narrow houses here face the bay and share a stepped roofline.
 function rowHouse(x,z,across,lots,chapel=false){
  const side=Math.sign(x),w=lots*.5,b=across?1.96:2.68;
  const pt=(u,y,v)=>across?[x+u,y,z+v]:[x-side*v,y,z+u];
  const slab=(u,y,v,width,h,depth,paint,caps=3)=>{
   const center=pt(u,y,v);
   box(...center,across?width:depth,h,across?depth:width,paint,caps);
  };
  const corners=[];
  for(const i of [-1,1])for(const j of [-1,1]){
   const [px,,pz]=pt(i*w,0,j*b);
   corners.push(height(px,pz));
  }
  const low=Math.min(...corners),high=Math.max(...corners);
  const ground=height(x,z),eave=.15+3.328*Math.ceil(Math.max(high+1.24,ground+5.3+rand()*4.89)/3.328);
  const foot=low-1.37,wall=choose([17,17,17,15,15,10,16]);
  const red=choose(tile),paint=choose([cream,marble,[.97,.57,.31,9]]);
  slab(0,(eave+foot)*.5,0,lots,eave-foot,2*b,[.9,.8,.64,wall],0);
  slab(0,eave-.22,0,lots+.3,.23,2*b+.37,paint,1);
  slab(0,eave+.025,0,lots+.52,.25,2*b+.5,shade,1);
  const top=eave+.18,rise=1.29+rand()*.67;
  const tip=i=>pt((w-b*.49)*i,top+rise,0);
  const gutter=(i,j)=>pt((w+.37)*i,top,(b+.39)*j);
  for(const s of [-1,1]){
   face(gutter(-1,s),gutter(1,s),tip(1),tip(-1),red);
   face(gutter(s,-1),gutter(s,1),tip(s),null,red);
   rail(gutter(s,1),tip(s),.147,red);
  }
  rail(tip(-1),tip(1),.187,red);
  const colors=choose([tile[1],green,[.086,.174,.254,9]]);
  const level=eave-3.328,reach=b+.89;
  slab(0,level,b+.39,lots-.39,.217,1,paint);
  rail(pt(-w+.26,level+.94,reach),pt(w-.26,level+.94,reach),.1,bronze);
  for(let k=-1;k<=1;k++){
   const u=k*(w-.26);
   rail(pt(u,level,reach),pt(u,level+.96,reach),.119,bronze);
  }
  if(rand()<.54){
   for(let j=0;j<7;j++){
    const u=(j/7-.5)*(lots-.34),v=u+(lots-.34)/7;
    face(pt(u,eave-.48,b),pt(v,eave-.48,b),pt(v,eave-1.03,reach+.13),pt(u,eave-1.03,reach+.13),j%2?cream:colors);
   }
  }else{
   // Paired cassettes of geraniums break up the iron balcony.
   for(const s of [-1,1]){
    const u=w*.55*s;
    slab(u,level+.71,reach+.07,1.12,.23,.27,red);
    slab(u,level+.91,reach+.1,1.22,.23,.35,s>0?[.414,.018,.096,9]:[.175,.24,.046,27]);
   }
  }
  if(across&&eave-low>11.8){
   // A deeply shaded loggia faces south above the stepped footpath.
   const base=level-3.328;
   slab(0,base,b+.48,lots-.27,.21,1.16,paint);
   rail(pt(-w+.19,base+.94,reach),pt(w-.19,base+.94,reach),.114,green);
   for(let j=0;j<=3;j++){
    const offset=(j/3-.5)*(lots-.43);
    rail(pt(offset,base,reach),pt(offset,level,reach),.186,cream);
   }
   const planter=(x>0?1:-1)*(w*.47);
   slab(planter,base+.76,reach+.17,2.06,.23,.36,red);
   slab(planter,base+1,reach+.17,2.18,.29,.43,[.062,.172,.051,27]);
  }
  if(chapel){
   const crown=h=>pt(0,top+h,0);
   d.tube(crown(.15),crown(4.19),1.87,cream,12,1.87,false,false);
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const window=(t,h)=>pt(1.89*Math.cos(t),top+h,1.89*Math.sin(t));
    face(window(a-.137,2.05),window(a+.137,2.05),window(a+.137,3.71),window(a-.137,3.71),i%3?green:lamp);
   }
   for(const [start,end,r,q] of [[4.17,4.5,2.18,2.14],[4.5,5.4,2.03,1.81],[5.4,6.18,1.81,1.31],[6.18,6.75,1.31,.56],[6.75,6.93,.56,.21]])
    d.tube(crown(start),crown(end),r,start<4.5?paint:tile[0],12,q,false,false);
   rail(crown(6.83),crown(8.4),.154,gold);
   rail(pt(-.58,top+7.86,0),pt(.58,top+7.86,0),.124,gold);
  }else if(rand()<.76){
   slab(w*.63,top+1.36,-b*.41,.58,2.13,.62,paint,0);
   slab(w*.63,top+2.43,-b*.41,.77,.19,.83,red,2);
  }
  if(rand()<.49){
   const [tx,,tz]=pt(w-.3,0,b+1.51);
   cypress(d,tx,height(tx,tz)-.54,tz,4.13+4.71*rand());
  }
 }
 for(const side of [-1,1]){
  for(let i=0;i<9;i++){
   const u=77.96+i*7.86+side*.56;
   rowHouse(side*u,-90.84+.62*Math.sin(i*1.64+side),true,6.43+rand()*.59,i===3&&side<0);
  }
  for(let j=0;j<2;j++)for(let k=0;k<5;k++){
   if(j&&k===2&&side<0)continue;
   const x=side*(150.94+8.6*j+1.29*Math.cos(k*1.9));
   rowHouse(x,-80.23+7.94*k+.8*j,false,6.59+rand()*.49);
  }
 }
 for(let k=0;k<3;k++)for(let j=0;j<3;j++)
  rowHouse(89.73+k*9.32,-73.83+7.76*j+.46*k,false,6.47+rand()*.41);
 for(const [x,z] of [[70.56,-36.6],[71.09,-28.31],[71.89,-19.44],[71.86,-10.5],[78.94,-9.1],[72.57,-2.23],[79.8,-.94],[71.69,6.81],[78.73,7.62]])
  rowHouse(x,z,false,6.44+rand()*.62);
}
