// A yielded post has a short curved length between the fixed socket and
// the straight upper tube. Keep this skin entirely on the display. A new
// cut replaces its pages and the replay retains the untouched rest mesh.
const stations=[0,.13,.32,.55,.79,1],length=.285;

// Refine just the first side band. The original ends stay closed so a
// torn post can immediately show its own free end without another mesh.
export function joinNeck(row,skin){
 const {at,face,sides,x,z}=skin.neck;
 const p=skin.points,q=skin.quads,stride=sides*4,end=at+stride;
 const extra=stride*(stations.length-1),h=p[at+1],rise=p[end+1]-h;
 if(!(rise>length)||Math.abs(h-(sides===12?.8875:.75))>.00001)return skin;
 const points=new Float32Array(p.length+extra),quads=new Uint32Array(q.length+extra);
 points.set(p.subarray(0,end));points.set(p.subarray(end),end+extra);
 for(let j=1;j<stations.length;j++){
  const t=stations[j]*length/rise;
  for(let i=at;i<end;i+=4){
   const d=i+j*stride;
   for(let k=0;k<3;k++)points[d+k]=p[i+k]+t*(p[i+stride+k]-p[i+k]);
   points[d+3]=p[i+3];
  }
 }
 // All other faces keep the same vertices, material and owner. The
 // original band connects rings zero and one. Copy it along the sleeve.
 for(let i=0;i<q.length;i++)quads[i]=q[i]+((i<face||i>=face+stride)&&(q[i]&1048575)>=end/4?extra/4:0);
 for(let i=0;i<extra;i++)quads[q.length+i]=q[face+i%stride]+(1+Math.floor(i/stride))*sides;
 const rest=points.slice(at,at+extra),posed=new Float32Array(extra);
 row.neck={at,h,x,z,stride,rest,posed,base:new Uint32Array(rest.buffer),words:new Uint32Array(posed.buffer),active:false};
 return {...skin,points,quads};
}

function linked(posts,body){
 if(posts)for(let i=0;i<posts.length;i+=4)if(posts[i]===body)return true;
 return false;
}
function release(k){
 if(!k.active)return null;
 k.active=false;return k.base;
}
// In the upper body's coordinates a Hermite centreline starts at the
// fixed rim, pointing vertically, and ends on the rigid shaft with its
// exact tangent. Transport each ring without shrinking its diameter.
export function formNeck(k,f,j,posts){
 if(!linked(posts,j/16))return release(k);
 const {x,z,h,stride,rest,posed,words}=k;
 const a=x-f[j+12],b=h-.0015-f[j+13],c=z-f[j+14];
 const dx=a*f[j]+b*f[j+1]+c*f[j+2]-x;
 const dy=a*f[j+4]+b*f[j+5]+c*f[j+6]-h;
 const dz=a*f[j+8]+b*f[j+9]+c*f[j+10]-z;
 const u=f[j+1],v=f[j+5]-1,w=f[j+9];
 // Never bridge a detached or recycled body, even for a stale pose.
 if(!(v>-.065&&dx*dx+dy*dy+dz*dz<.0081))return release(k);
 if(k.active&&Math.abs(u-k.u)+Math.abs(v-k.v)+Math.abs(w-k.w)<.00012&&
    Math.abs(dx-k.dx)+Math.abs(dy-k.dy)+Math.abs(dz-k.dz)<.00002)return null;
 k.active=true;k.u=u;k.v=v;k.w=w;k.dx=dx;k.dy=dy;k.dz=dz;
 for(let n=0;n<stations.length-1;n++){
  const t=stations[n],s=1-t,A=s*s*(1+2*t),B=length*t*s*s;
  const X=x+A*dx+B*u,Y=h+t*length+A*dy+B*v,Z=z+A*dz+B*w;
  const C=-6*t*s/length,D=s*(1-3*t);
  const ax=C*dx+D*u,ay=1+C*dy+D*v,az=C*dz+D*w;
  const inv=1/Math.sqrt(ax*ax+ay*ay+az*az);
  const tx=ax*inv,ty=ay*inv,tz=az*inv,turn=1/(1+ty);
  for(let i=n*stride;i<(n+1)*stride;i+=4){
   const r=rest[i]-x,d=rest[i+2]-z,dot=r*tx+d*tz;
   const rx=r-tx*dot*turn,ry=-dot,rz=d-tz*dot*turn;
   posed[i]=X+rx;posed[i+1]=Y+ry;posed[i+2]=Z+rz;
   const gain=127/Math.sqrt(r*r+d*d),taper=(k.base[i+3]<<16)>>24;
   words[i+3]=(Math.round(rx*gain+tx*taper)&255)|((Math.round(ry*gain+ty*taper)&255)<<8)|
    ((Math.round(rz*gain+tz*taper)&255)<<16);
  }
 }
 return words;
}
