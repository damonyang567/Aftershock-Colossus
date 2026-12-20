// Last Light v3 guardView, in the original jacket frame (+Z faces the player).
// The pole and its collars ride the back of the paddle. Its foot stays in
// the socket on the battery rail when the Guard throws a shoulder forward.
export const socketX=.349,socketY=.036,socketZ=-.207,poleLength=.55;
export const beaconX=.228,beaconY=.243,faceDepth=.0355,lensDepth=.054;
const iron=[.041,.054,.07],rubber=[.012,.018,.027],steel=[.283,.328,.319];
const alloy=[.55,.61,.58],amber=[1,.385,.019],orange=[.79,.138,.006],white=[1,1,1];

// Sampled from the donor Catmull-Rom strap, in mm. Straight runs need
// fewer stations. Keep the curved return, where the vest meets the neck.
const strap=[
 [-337,176],[-211,176],[-170,176],[-88,179],[-49,177],[-18,169],
 [9,158],[33,144],[53,126],[68,105],[79,81],[87,54],[92,26],
 [95,-6],[93,-41],[88,-75],[77,-103],[64,-125],[46,-145],
 [25,-161],[-8,-177],[-57,-188],[-113,-193],[-213,-196],[-340,-188]
];

function fittings(){
 const rows=Array.from({length:8},()=>({p:[],n:[],color:[],uv:[],index:[]}));
 const [vest,back,face,left,right,gate,west,east]=rows;
 function vertex(row,p,n,color,u=0,v=0){
  const i=row.p.length/3;
  row.p.push(...p);row.n.push(...n);row.color.push(...color);row.uv.push(u,v);
  return i;
 }
 function quad(row,a,b,c,d,n,color,reflector=false){
  // U=2 lets the centre reflector repeat the corresponding beacon.
  const lo=reflector?2:0,hi=reflector?2:1;
  const i=vertex(row,a,n,color,lo,0);
  vertex(row,b,n,color,hi,0);vertex(row,c,n,color,hi,1);vertex(row,d,n,color,lo,1);
  row.index.push(i,i+1,i+2,i,i+2,i+3);
 }
 // Convex counter-clockwise plate. Share vertices across each cap, but
 // keep a hard normal break along each edge of the steel stamping.
 function plate(row,outline,z0,walls,color,openFront=false){
  const count=outline.length,z1=walls[walls.length-1][0];
  for(const side of [-1,1]){
   if(openFront&&side>0)break;
   const start=row.p.length/3;
   for(const [x,y] of outline)vertex(row,[x,y,side<0?z0:z1],[0,0,side],color);
   for(let i=1;i<count-1;i++){
    if(side>0)row.index.push(start,start+i,start+i+1);
    else row.index.push(start,start+i+1,start+i);
   }
  }
  for(let i=0;i<count;i++){
   const [x,y]=outline[i],[u,v]=outline[(i+1)%count],length=Math.hypot(u-x,v-y);
   const normal=[(v-y)/length,(x-u)/length,0];
   let from=z0;
   for(const [to,paint] of walls){
    quad(row,[x,y,from],[u,v,from],[u,v,to],[x,y,to],normal,paint);
    from=to;
   }
  }
 }
 function bar(row,x,y,w,h,z,depth,color,roll=0){
  const c=Math.cos(roll),s=Math.sin(roll);
  plate(row,[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>
   [x+(u*c-v*s)/2,y+(u*s+v*c)/2]),z-depth/2,[[z+depth/2,iron]],color);
 }
 // Turn the beacon sockets and Fresnel lenses around Z. Adjacent
 // rings share their vertices, even where the lens changes brightness.
 function turned(row,x,y,profile){
  let previous,point;
  for(const [r,z,color,nz] of profile){
   const start=row.p.length/3,radial=Math.sqrt(1-nz*nz);
   for(let j=0;j<(r?10:1);j++){
    const angle=j*Math.PI/5,c=Math.cos(angle),s=Math.sin(angle);
    vertex(row,[x+r*c,y+r*s,z],[radial*c,radial*s,nz],color);
   }
   if(previous!==undefined){
    for(let j=0;j<10;j++){
     const next=(j+1)%10;
     if(!point)row.index.push(previous+j,previous+next,r?start+next:start);
     if(r)row.index.push(point?previous:previous+j,start+next,start+j);
    }
   }
   previous=start;point=!r;
  }
 }
 // One fitted ribbon per tape, replacing three overlapping surfaces.
 // The U coordinate runs across the reflective bands. V=2 marks webbing.
 function tape(a,b,n){
  const i=vertex(vest,a,n,white,0,2);
  vertex(vest,b,n,white,1,2);
  return i;
 }
 for(const side of [-1,1]){
  for(let j=0;j<strap.length;j++){
   const [y,z]=strap[j],p=strap[Math.max(0,j-1)],q=strap[Math.min(strap.length-1,j+1)];
   const x=side*(.11+.000057*y),dy=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dy,dz);
   const i=tape([x-.05,y*.001,z*.001],[x+.05,y*.001,z*.001],[0,-dz/l,dy/l]);
   if(j)vest.index.push(i-2,i-1,i,i,i-1,i+1);
  }
 }
 for(const y of [-.336,-.211]){
  const start=vest.p.length/3;
  for(let j=0;j<28;j++){
   const a=j*Math.PI/14,c=Math.cos(a),s=Math.sin(a),x=.215*s,z=.002+.186*c;
   const i=tape([x,y-.038,z],[x,y+.038,z],[.865*s,0,c]),next=j===27?start:i+2;
   vest.index.push(i,next,i+1,i+1,next,next+1);
  }
 }
 bar(vest,0,-.105,.35,.405,-.174,.11,iron);
 bar(vest,.155,.014,.456,.065,-.208,.11,steel,.18);
 // Sweep the outside corners up like the teeth on a road barrier. The
 // two reflective slashes point in at the face, even with the pole down.
 const shoulderStart=vest.uv.length;
 for(const side of [-1,1]){
  const shell=[[.144,.034],[.188,-.055],[.346,-.061],[.43,-.009],
   [.445,.129],[.375,.147],[.194,.092]].map(([x,y])=>[x*side,y]);
  plate(vest,side<0?shell.reverse():shell,-.157,
   [[.061,iron],[.09,orange],[.119,rubber],[.146,steel]],rubber);
  for(let i=0;i<3;i++){
   const x=.181+.073*i,y=.068+.021*i;
   const bottom=i===2?-.01:-.038;
   const points=[[x+.043,bottom],[x+.09,bottom+.008],[x+.048,y+.014],[x,y]]
    .map(([u,v])=>[u*side,v,.148]);
   if(side<0)points.reverse();
   quad(vest,...points,[0,0,1],i===1?alloy:amber,i===1);
  }
 }
 // V=3 identifies the hinged shoulder caps in the existing vest row.
 for(let i=shoulderStart+1;i<vest.uv.length;i+=2)vest.uv[i]=3;
 bar(vest,socketX,socketY,.102,.103,socketZ,.146,rubber);
 bar(back,0,-.314,.064,.502,0,.063,steel);
 for(const y of [-.505,-.405,-.328])bar(back,0,y,.081,.045,0,.077,y===-.405?orange:iron);

 // The thick rolled edge is faceted. The enamel keeps the original
 // radial UVs, including the half-step that gives STOP a flat top.
 const rim=[],lip=[],front=[0,0,1],rear=[0,0,-1];
 vertex(face,[0,0,0],front,white,.5,.5);
 for(let i=0;i<8;i++){
  const a=(i+.5)*Math.PI/4,x=Math.cos(a),y=Math.sin(a);
  rim.push([.361*x,.361*y]);
  lip.push([.339*x,.339*y,faceDepth]);
  vertex(face,[.339*x,.339*y,0],front,white,.5+.5*x,.5+.5*y);
  face.index.push(0,i+1,1+(i+1)%8);
 }
 // The enamel closes this shell. Omit the hidden, fully lit steel cap.
 plate(back,rim,-.035,[[.022,rubber]],iron,true);
 for(let i=0;i<8;i++){
  const [x,y]=rim[i],[u,v]=rim[(i+1)%8],a=(i+1)*Math.PI/4;
  const bevel=[.53*Math.cos(a),.53*Math.sin(a),.848];
  quad(back,[x,y,.022],[u,v,.022],lip[(i+1)%8],lip[i],bevel,alloy);
 }
 // A bolted spine and a diagonal warning band read from behind without
 // exposing a reversed command. The two lamp cans have closed backs.
 for(let j=-2;j<=2;j++){
  const x=.093*j;
  quad(back,[x-.055,-.076,-.037],[x+.001,.076,-.037],
   [x+.057,.076,-.037],[x+.001,-.076,-.037],rear,amber);
 }
 bar(back,0,-.033,.074,.546,-.053,.034,steel);
 for(const y of [-.235,.164])bar(back,0,y,.105,.044,-.065,.03,iron);
 for(const side of [-1,1]){
  turned(back,side*beaconX,beaconY,[
   [0,-.037,iron,-1],[.057,-.037,steel,-1],[.072,-.013,iron,0],
   [.072,.044,rubber,0],[.059,lensDepth,alloy,1]
  ]);
  turned(side<0?left:right,0,0,[
   [.059,0,[.22,.22,.22],0],[.053,.02,white,.43],[.046,.024,[.5,.5,.5],.68],
   [.042,.03,white,.8],[.03,.039,[.74,.74,.74],.95],[0,.039,[1.75,1.75,1.75],1]
  ]);
 }
 // Original gate hinge, travel and independently folding lane indicators.
 function panel(row,x0,x1,h){
  quad(row,[x0,-h,0],[x1,-h,0],[x1,h,0],[x0,h,0],[0,0,1],white);
 }
 panel(gate,-.92,0,.06);panel(west,0,.86,.095);panel(east,0,.86,.095);
 return rows;
}
export const parts=fittings();
