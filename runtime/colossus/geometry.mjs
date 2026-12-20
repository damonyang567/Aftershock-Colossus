// Parametric anatomy: lofted sections, tendon bundles and surface ribbons.
// No external model, image, or network resource is needed at play time.
import {add,sub,cross,unit,mul,middle,TAU,clamp} from './rig.mjs';
export const rgb=hex=>[(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255];
export const RED=0xb33730, LIGHT=0xd65242, DEEP=0x752025, DARK=0x42181e,
  BONE=0xecc4ad, BROWN=0xb5796b, IVORY=0xffdfc7, INK=0x260f18;

export function spline(rows,t) {
  const f=clamp(t,0,1)*(rows.length-1), i=Math.min(rows.length-2,Math.floor(f)),u=f-i;
  const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
  return b.map((x,k)=>x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(3*(x-c[k])+d[k]-a[k]))));
}

export function sculptor(indexed=false){
  let buf=new Float32Array(16*65536),offset=0;
  const levels=indexed?[[],[],[]]:null;
  function vertex(v){
    if(offset===buf.length){const next=new Float32Array(buf.length*2);next.set(buf);buf=next}
    buf.set(v,offset);offset+=16;
  }
  // Bone blend and UV follow the rest surface so striations do not slide.
  function patch(bone,pigment,mat,nu,nv,fn,closed=false,tag=0) {
    const mesh=[],vtx=[],stride=nu+1;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)mesh.push(fn(i/nu,j/nv));
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const k=j*stride+i,p=mesh[k],u=i/nu,v=j/nv;
      const a=mesh[i===0?(closed?k+nu-1:k):k-1],b=mesh[i===nu?(closed?k-nu+1:k):k+1];
      const c=mesh[j===0?k:k-stride],d=mesh[j===nv?k:k+stride];
      const normal=unit(cross(sub(b,a),sub(d,c)));
      const col=typeof pigment==='function'?pigment(p,u,v):pigment;
      const idx=typeof bone==='function'?bone(p,u,v):bone;
      const link=typeof idx==='number'?[idx,idx,0]:idx;
      vtx.push([...p,...normal,...rgb(col),...link,u,v,mat,tag]);
    }
    if(indexed){
      // All distances use the same anatomical patches, UVs, skin weights
      // and normals. Only change which samples form the triangles. Keep
      // the original boundary and a closed section even on tiny digits.
      const base=offset/16;
      for(const v of vtx)vertex(v);
      for(let k=0;k<levels.length;k++){
        const index=levels[k],strideLevel=[1,2.4,4.8][k];
        const w=Math.min(nu,Math.max(closed?5:2,Math.round(nu/strideLevel)));
        const h=Math.min(nv,Math.max(2,Math.round(nv/strideLevel)));
        for(let j=0;j<h;j++){
          const top=base+stride*Math.round(j*nv/h),bottom=base+stride*Math.round((j+1)*nv/h);
          let a=0;
          for(let i=1;i<=w;i++){
            const b=Math.round(i*nu/w);
            index.push(top+a,top+b,bottom+a,bottom+a,top+b,bottom+b);
            a=b;
          }
        }
      }
      return;
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const k=j*stride+i,l=k+stride;
      vertex(vtx[k]);vertex(vtx[k+1]);vertex(vtx[l]);
      vertex(vtx[l]);vertex(vtx[k+1]);vertex(vtx[l+1]);
    }
  }
  // rows = [height, horizontal radius, front/back radius, centre z, centre x]
  function loft(bone,color,mat,rows,n=24,steps=2,tag=0) {
    const s=rows.map(([y,rx,rz,z=0,x=0])=>[y,rx,rz,z,x]);
    patch(bone,color,mat,n,(rows.length-1)*steps,(u,v)=>{
      const [y,rx,rz,z,x]=spline(s,v);
      return [x+Math.max(.01,rx)*Math.sin(u*TAU),y,z+Math.max(.01,rz)*Math.cos(u*TAU)];
    },true,tag);
  }
  function oval(bone,color,mat,[x,y,z],[rx,ry,rz],roll=0,n=16,tag=0){
    const co=Math.cos(roll),si=Math.sin(roll);
    patch(bone,color,mat,n,Math.max(6,Math.round(n*.59)),(u,v)=>{
      const a=(v-.5)*3.133,q=Math.cos(a),j=rx*q*Math.sin(TAU*u),k=ry*Math.sin(a);
      return [x+j*co-k*si,y+j*si+k*co,z+rz*q*Math.cos(TAU*u)];
    },true,tag);
  }
  // Each section consists of a centre, tangent-plane radius and normal radius.
  function bundle(bone,color,mat,rows,normal=[0,0,1],n=12,steps=3,tag=0) {
    const points=rows.map(([x,y,z,r,h=r])=>[x,y,z,r,h]);
    let last=-1,c,e1,e2;
    patch(bone,color,mat,n,steps*(rows.length-1),(u,v)=>{
      if(last!==v){
        last=v;c=spline(points,v);
        const A=spline(points,v-.001),B=spline(points,v+.001);
        const t=unit(sub(B.slice(0,3),A.slice(0,3)));
        e1=unit(cross(t,normal));e2=unit(cross(e1,t));
      }
      const a=Math.max(.003,c[3])*Math.sin(u*TAU),b=Math.max(.003,c[4])*Math.cos(u*TAU);
      return [0,1,2].map(i=>c[i]+e1[i]*a+e2[i]*b);
    },true,tag);
  }
  function stroke(bone,color,rows,normal=[0,0,1],tag=0) {
    bundle(bone,color,0,rows,normal,7,3,tag);
  }
  function finish(){
    const vertices=buf.slice(0,offset);
    if(!indexed)return vertices;
    return {vertices,indices:levels.map(rows=>new Uint32Array(rows))};
  }
  return {loft,oval,bundle,patch,stroke,finish};
}
