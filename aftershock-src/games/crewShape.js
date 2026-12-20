import {seamShade} from './crewShadows.js';
// A section is [height, half-width, half-depth, forward offset, finish,
// side offset]. Sections describe real garment landmarks without adding
// an animation field to the mesh key. All vertices are emitted in metres.
const tau=2*Math.PI;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{
 const l=Math.hypot(v[0],v[1],v[2]);
 return l>1e-12?[v[0]/l,v[1]/l,v[2]/l]:[0,1,0];
};
const soften=(v,q)=>q===1?v:Math.sign(v)*Math.pow(Math.abs(v),q);
const angles=[];
function arc(n){
 let values=angles[n];
 if(!values){
  values=[];
  for(let i=0;i<n;i++){
   const a=tau*i/n,s=Math.sin(a),z=-Math.cos(a);
   values.push([Math.abs(s)<1e-9?0:s,Math.abs(z)<1e-9?0:z,a]);
  }
  angles[n]=values;
 }
 return values;
}
export function tailor(m,joint){
 function write(p,n,id,shade,i){
  if(shade)id+=(shade.charCodeAt(i)-48)*(.44/9);
  m.vertex(p[0]/.6,p[1]/1.8,p[2]/.6,id,joint,n[0],n[1],n[2]);
 }
 function sheet(grid,id,closed=true,reverse=false){
  const count=grid.length,n=grid[0].length,limit=closed?n:n-1;
  const normal=[],pole=[];
  for(let j=0;j<count;j++){
   const a=grid[j],b=grid[j===0?j:j-1],c=grid[j+1<count?j+1:j],row=[];
   pole[j]=a[0][0]===a[1][0]&&a[0][1]===a[1][1]&&a[0][2]===a[1][2];
   for(let k=0;k<n;k++){
    const left=k>0?k-1:closed?n-1:0,right=k+1<n?k+1:closed?0:n-1;
    const p=pole[j]?(j===0?c:b):a;
    const across=sub(p[right],p[left]),along=sub(c[k],b[k]);
    row.push(unit(reverse?cross(across,along):cross(along,across)));
   }
   normal.push(row);
  }
  const shade=seamShade(grid,joint,closed,reverse);
  for(let j=0;j+1<count;j++){
   const a=grid[j],b=grid[j+1],x=normal[j],y=normal[j+1];
   for(let k=0;k<limit;k++){
    const r=(k+1)%n,mat=typeof id==='function'?id(j,k):id;
    if(!pole[j]){
     write(a[k],x[k],mat,shade,j*n+k);write(b[k],y[k],mat,shade,j*n+n+k);write(a[r],x[r],mat,shade,j*n+r);
    }
    if(!pole[j+1]){
     write(a[r],x[r],mat,shade,j*n+r);write(b[k],y[k],mat,shade,j*n+n+k);write(b[r],y[r],mat,shade,j*n+n+r);
    }
   }
  }
 }
 // y, z and x-oriented cross sections. +Z is the wearer's back.
 function loft(x,z,sections,id,n,shape=1,axis=1,warp){
  const ray=arc(n),rows=[];
  for(let i=0;i<sections.length;i++){
   const [y,w,h=w,f=0,,shift=0]=sections[i],ring=[];
   for(let k=0;k<n;k++){
    const [sn,co,a]=ray[k];
    const X=x+shift+w*soften(sn,shape),Z=z+f+h*soften(co,shape);
    const p=axis===1?[X,y,Z]:axis===2?[X,-Z,y]:[y,-X,Z];
    ring.push(warp?warp(p,a,i,sn,co):p);
   }
   rows.push(ring);
  }
  sheet(rows,typeof id==='function'?(j,k)=>id(j,k,sections[j][4]):j=>sections[j][4]??id);
 }
 // A soft pouch, a shaped hard plate or a fitting. The front is shaped
 // by the panel's cross section. A half turn places it on the back.
 function panel(x,y,z,w,h,d,id,n=8,yaw=0,power=.49){
  const c=Math.cos(yaw),s=Math.sin(yaw),rx=w*.5,ry=h*.5,rz=d*.5;
  const lip=Math.min(w*.13,h*.14,d*.26);
  const rings=[[0,0,-rz],[rx-lip,ry-lip,-rz],[rx,ry,-rz+lip],[rx,ry,rz-lip],[rx-lip,ry-lip,rz],[0,0,rz]];
  if(d<.043)rings.splice(4,1);
  const grid=rings.map(([a,b,f])=>arc(n).map(([sn,co])=>{
   const px=a*soften(sn,power),py=-b*soften(co,power);
   return [x+px*c+f*s,y+py,z+f*c-px*s];
  }));
  sheet(grid,id);
 }
 function line(points,radius,id,n=6,flat=1){
  const rows=[];
  let side;
  for(let j=0;j<points.length;j++){
   const p=points[j],t=unit(sub(points[Math.min(points.length-1,j+1)],points[Math.max(0,j-1)]));
   if(!side)side=Math.abs(t[0])<.84?[1,0,0]:[0,1,0];
   const front=unit(cross(t,side));side=unit(cross(front,t));
   const r=p[3]??radius;
   rows.push(arc(n).map(([s,c])=>[0,1,2].map(i=>p[i]+r*(side[i]*s-front[i]*c*flat))));
  }
  sheet(rows,id);
 }
 function web(points,width,id,normal=[0,0,-1]){
  const rows=points.map((p,j)=>{
   const tangent=unit(sub(points[Math.min(points.length-1,j+1)],points[Math.max(0,j-1)]));
   const right=unit(cross(normal,tangent)),r=(p[3]??width)*.5;
   return [-1,0,1].map(k=>[0,1,2].map(i=>p[i]+right[i]*r*k+normal[i]*(1-Math.abs(k))*.0021));
  });
  sheet(rows,id,false);
 }
 // A pad or strap follows a three-dimensional seam. Each station is
 // [x,y,z,half width,half loft,roll], with roll around the tangent.
 // Returning the fitted section points lets the binding and keeper
 // follow the surface exactly without another offset approximation.
 function track(sections,n,id,power=.74,warp=null){
  const grid=[],last=sections.length-1;
  for(let j=0;j<=last;j++){
   const p=sections[j],prev=sections[Math.max(0,j-1)],next=sections[Math.min(last,j+1)];
   const t=unit(sub(next,prev));
   const a=Math.abs(t[0])<.975?[1,0,0]:[0,0,1];
   const v=unit(cross(t,a)),u=unit(cross(v,t));
   const roll=p[5]||0,c=Math.cos(roll),s=Math.sin(roll);
   const row=[];
   for(let k=0;k<n;k++){
    const [sn,co,angle]=arc(n)[k];
    const w=p[3]*soften(sn,power),r=-p[4]*soften(co,power);
    const dx=w*c+r*s,dz=-w*s+r*c;
    const q=[p[0]+u[0]*dx+v[0]*dz,p[1]+u[1]*dx+v[1]*dz,p[2]+u[2]*dx+v[2]*dz];
    row.push(warp?warp(q,angle,j,sn,co):q);
   }
   grid.push(row);
  }
  sheet(grid,id);
  return grid;
 }

 return {sheet,loft,panel,line,web,track};
}
