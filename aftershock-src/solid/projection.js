// Split collision motion. The real impulse controls energy, damage,
// friction and load. A separate projected displacement opens any
// overlap left by time integration. Never feed it back as velocity.
export function displace(b,x,y,z,nx,ny,nz,f){
 const k=f*b.inv;
 b.dx+=k*nx;b.dy+=k*ny;b.dz+=k*nz;
 const u=(y*nz-z*ny)*f,v=(z*nx-x*nz)*f,w=(x*ny-y*nx)*f;
 b.du+=u*b.xx+v*b.xy+w*b.xz;
 b.dv+=u*b.xy+v*b.yy+w*b.yz;
 b.dw+=u*b.xz+v*b.yz+w*b.zz;
}
function overlap(list,reverse,start=0,stop=list.length,check=false){
 const step=reverse?-1:1,end=reverse?start-1:stop;
 let i=reverse?stop-1:start;
 while(i!==end){
  const a=list[i].a;
  let adx=a.dx,ady=a.dy,adz=a.dz,adu=a.du,adv=a.dv,adw=a.dw;
  do{
   const c=list[i];i+=step;
   if(check&&c.normal>=c.cap)continue;
   const {b,ax,ay,az,bx,by,bz,nx,ny,nz}=c;
   let dx=adx+adv*az-adw*ay,dy=ady+adw*ax-adu*az,dz=adz+adu*ay-adv*ax;
   if(b){
    dx-=b.dx+b.dv*bz-b.dw*by;dy-=b.dy+b.dw*bx-b.du*bz;dz-=b.dz+b.du*by-b.dv*bx;
   }
   // A trapped piece must not be driven back and forth by the full
   // depth of two incompatible corrections. Relax persistent overlap
   // over several solves. A swept impact always closes in this solve.
   const gap=c.crossing?(c.depth-.001)*.9995:c.quiet?Math.min(.019,(c.depth-.0015)*.48):Math.min(.226,c.depth-.0015)*.92;
   const d=(gap-(dx*nx+dy*ny+dz*nz))*c.inv;
   const f=Math.max(-c.separate,d);
   if(f===0)continue;
   c.separate+=f;
   {
    const k=f*a.inv;
    adx+=k*nx;ady+=k*ny;adz+=k*nz;
    const u=(ay*nz-az*ny)*f,v=(az*nx-ax*nz)*f,w=(ax*ny-ay*nx)*f;
    adu+=u*a.xx+v*a.xy+w*a.xz;
    adv+=u*a.xy+v*a.yy+w*a.yz;
    adw+=u*a.xz+v*a.yz+w*a.zz;
   }
   if(b)displace(b,bx,by,bz,nx,ny,nz,-f);
  }while(i!==end&&list[i].a===a);
  a.dx=adx;a.dy=ady;a.dz=adz;a.du=adu;a.dv=adv;a.dw=adw;
 }
}
// The separation pass exists only to correct overlap. Passing it
// through the live joints prevents it from ripping a frame apart
// without any impulse. Use the same effective mass and the same
// common point on both sides as the actual velocity solve. Keep
// accumulated physical flex and any past permanent set untouched.
function align(j){
 if(!j.b){
  // A column can only push, and a yielded cap cannot open a gap.
  // The normal effective mass includes the arm to the loaded point.
  if(!j.recovery)return;
  const a=j.a.body,x=j.ax,y=j.ay,z=j.az,nx=j.nx,ny=j.ny,nz=j.nz;
  const normal=j.fx*nx+j.fy*ny+j.fz*nz;
  if(normal<=0||normal>=.999999*j.bearing)return;
  const u=y*nz-z*ny,v=z*nx-x*nz,w=x*ny-y*nx;
  const diff=j.recovery-(a.dx*nx+a.dy*ny+a.dz*nz+a.du*u+a.dv*v+a.dw*w);
  if(diff<=1e-9)return;
  const inv=a.inv+a.xx*u*u+a.yy*v*v+a.zz*w*w+2*(a.xy*u*v+a.xz*u*w+a.yz*v*w);
  displace(a,x,y,z,nx,ny,nz,diff/inv);
  return;
 }
 const a=j.a.body,b=j.b.body;
 const ax=j.ax,ay=j.ay,az=j.az,bx=j.bx,by=j.by,bz=j.bz;
 let x=b.dx+b.dv*bz-b.dw*by-a.dx-a.dv*az+a.dw*ay;
 let y=b.dy+b.dw*bx-b.du*bz-a.dy-a.dw*ax+a.du*az;
 let z=b.dz+b.du*by-b.dv*bx-a.dz-a.du*ay+a.dv*ax;
 // Resolve the gap separately from physical shear and bearing loads.
 if(a.refine&&b.refine){x-=j.px*a.dt;y-=j.py*a.dt;z-=j.pz*a.dt;}
 if(x*x+y*y+z*z<1e-13)return;
 const fx=j.ix*x+j.xy*y+j.xz*z;
 const fy=j.xy*x+j.iy*y+j.yz*z;
 const fz=j.xz*x+j.yz*y+j.iz*z;
 const g=1.-j.damage*j.damage;
 displace(a,ax,ay,az,fx,fy,fz,g);
 displace(b,bx,by,bz,fx,fy,fz,-g);
}
// Several fibres can tie the same two bays. Apply each correction
// immediately to the pair and keep the forward and reverse order.
function carry(work,reverse){
 const step=reverse?-1:1,end=reverse?-1:work.length;
 let i=reverse?work.length-1:0;
 while(i!==end){
  let j=work[i];
  const left=j.a,right=j.b;
  if(!right||left.body===right.body){align(j);i+=step;continue;}
  const a=left.body,b=right.body,close=a.refine&&b.refine;
  let adx=a.dx,ady=a.dy,adz=a.dz,adu=a.du,adv=a.dv,adw=a.dw;
  let bdx=b.dx,bdy=b.dy,bdz=b.dz,bdu=b.du,bdv=b.dv,bdw=b.dw;
  const ai=a.inv,axx=a.xx,axy=a.xy,axz=a.xz,ayy=a.yy,ayz=a.yz,azz=a.zz;
  const bi=b.inv,bxx=b.xx,bxy=b.xy,bxz=b.xz,byy=b.yy,byz=b.yz,bzz=b.zz;
  do{
   const ax=j.ax,ay=j.ay,az=j.az,bx=j.bx,by=j.by,bz=j.bz;
   let x=bdx+bdv*bz-bdw*by-adx-adv*az+adw*ay;
   let y=bdy+bdw*bx-bdu*bz-ady-adw*ax+adu*az;
   let z=bdz+bdu*by-bdv*bx-adz-adu*ay+adv*ax;
   if(close){x-=j.px*a.dt;y-=j.py*a.dt;z-=j.pz*a.dt;}
   if(x*x+y*y+z*z>=1e-13){
    const fx=j.ix*x+j.xy*y+j.xz*z;
    const fy=j.xy*x+j.iy*y+j.yz*z;
    const fz=j.xz*x+j.yz*y+j.iz*z;
    const g=1.-j.damage*j.damage;
    const ka=g*ai,kb=-g*bi;
    adx+=ka*fx;ady+=ka*fy;adz+=ka*fz;
    bdx+=kb*fx;bdy+=kb*fy;bdz+=kb*fz;
    const u=(ay*fz-az*fy)*g,v=(az*fx-ax*fz)*g,w=(ax*fy-ay*fx)*g;
    adu+=u*axx+v*axy+w*axz;adv+=u*axy+v*ayy+w*ayz;adw+=u*axz+v*ayz+w*azz;
    const r=(by*fz-bz*fy)*-g,s=(bz*fx-bx*fz)*-g,t=(bx*fy-by*fx)*-g;
    bdu+=r*bxx+s*bxy+t*bxz;bdv+=r*bxy+s*byy+t*byz;bdw+=r*bxz+s*byz+t*bzz;
   }
   i+=step;if(i===end)break;
   j=work[i];
  }while(j.a===left&&j.b===right);
  a.dx=adx;a.dy=ady;a.dz=adz;a.du=adu;a.dv=adv;a.dw=adw;
  b.dx=bdx;b.dy=bdy;b.dz=bdz;b.du=bdu;b.dv=bdv;b.dw=bdw;
 }
}
export function project(m,orient,relay,impulse,rhs){
 const list=m.contacts;
 // Unconnected debris need not revisit the joints of a distant frame.
 // A frame can sit entirely on column bearings, with no surface
 // contacts in this substep. Its quiet ties still need gap correction.
 const work=m.joints?.length&&(list.some(c=>c.a.part||c.b?.part)||
  m.joints.some(j=>j.recovery||j.b&&j.a.body.refine&&j.b.body.refine))?m.joints:null;
 // Collision depth and impulse caps stay fixed through the pass.
 // Keep the original contact order, including swept impact groups.
 const active=m.overlaps??=[],held=m.joinedOverlaps??=[];
 let deep=false,na=0,nh=0;
 for(let i=0;i<list.length;i++){
  const c=list[i];
  if(c.crossing&&c.depth>=.045)deep=true;
  if(c.depth<=.0015&&!c.crossing||c.normal>=c.cap)continue;
  active[na++]=c;
  if(work&&(c.a.part||c.b?.part))held[nh++]=c;
 }
 if(active.length!==na)active.length=na;
 if(held.length!==nh)held.length=nh;
 overlap(active,false);
 if(work)carry(work,0);
 for(let j=1;j<4;j++){
  overlap(active,j%2);
  if(work)carry(work,j%2);
 }
 // A deep swept contact must resolve before it can turn over.
 // Repeat only those constraints that crossed most of a face.
 if(deep)for(let i=0;i<list.length;i++){
  const c=list[i];if(!c.crossing||c.depth<.045)continue;
  let n=i+1;
  while(n<list.length&&list[n].crossing&&list[n].a===c.a&&list[n].b===c.b)n++;
  for(let j=0;j<5;j++)overlap(list,false,i,n,true);
  i=n-1;
 }
 relay(m,impulse,rhs);
 if(work){
  // Edges connected through multiple storeys transfer corrections
  // more slowly than a free fragment. Revisit only the pairs actually
  // coupled to the joints, preserving the solved free contacts.
  for(let j=0;j<3;j++){
   overlap(held,false);
   carry(work,j%2);
  }
  carry(work,true);
 }
 active.fill(null);held.fill(null);
 for(let i=0,{all}=m;i<all.length;i++){const b=all[i];
  if(!(b.dx||b.dy||b.dz||b.du||b.dv||b.dw))continue;
  b.x+=b.dx;b.y+=b.dy;b.z+=b.dz;
  const x=b.qx,y=b.qy,z=b.qz,w=b.qw;
  const u=b.du*.5,v=b.dv*.5,h=b.dw*.5;
  const k=1/Math.sqrt(1+u*u+v*v+h*h);
  b.qx=(x+u*w+v*z-h*y)*k;
  b.qy=(y+v*w+h*x-u*z)*k;
  b.qz=(z+h*w+u*y-v*x)*k;
  b.qw=(w-u*x-v*y-h*z)*k;
  orient(b);
 }
}
