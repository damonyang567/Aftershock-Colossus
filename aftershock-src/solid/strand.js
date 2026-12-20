// Undisturbed centreline, shared by the cable solver and the display.
// Distance along the curve is measured from the first fitting, so a
// severed line separates exactly at the hit even when there is slack.
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export function lay(c,x,y,z,X,Y,Z,extra,pull,floor){
 const dx=X-x,dy=Y-y,dz=Z-z,run=Math.sqrt(dx*dx+dz*dz),chord=Math.sqrt(run*run+dy*dy);
 if(!(chord>.028&&chord<1000))return false;
 extra=clamp(extra||0,0,200);
 const length=chord+extra;
 c.x=x;c.y=y;c.z=z;c.dx=dx;c.dy=dy;c.dz=dz;c.length=length;c.chord=chord;
 c.l=run>.0001?dx/run:1;c.k=run>.0001?dz/run:0;
 c.droop=Math.min(.092,.0026*chord)*(1-.86*clamp(pull||0,0,1));
 c.floor=Math.min(floor,y,Y);
 c.bow=0;c.scale=0;
 if(extra>.00005&&run>.01){
  const level=Math.sqrt(length*length-dy*dy),ratio=level/run;
  let q=ratio<1.9?Math.sqrt(6*(ratio-1)):Math.log(2*ratio)+Math.log(Math.log(2*ratio));
  for(let i=0;i<5;i++)q-=(Math.sinh(q)-ratio*q)/(Math.cosh(q)-ratio);
  const first=Math.asinh(dy/level)-q;
  c.scale=run/(2*q);c.first=first;c.origin=Math.sinh(first);c.base=Math.cosh(first);
 }else if(run<=.01&&extra>0)c.bow=.31*Math.sqrt(length*length-chord*chord);
 c.n=Math.min(48,Math.max(8,Math.ceil(14+length*.76)));
 return true;
}
export function strand(c,t,out,i=0){
 let x=c.x+c.dx*t,y=c.y+c.dy*t,z=c.z+c.dz*t;
 if(c.scale&&t>0&&t<1){
  const v=c.origin+t*c.length/c.scale,a=c.scale*(Math.asinh(v)-c.first);
  x=c.x+c.l*a;z=c.z+c.k*a;y=c.y+c.scale*(Math.sqrt(1+v*v)-c.base);
 }
 const f=4*t*(1-t);
 out[i]=x+f*c.bow;out[i+1]=y-c.droop*f;out[i+2]=z;
}

// A loose loop and both raised ferrules fit inside the prolate spheroid
// whose foci are the two pins. Use its minor radius to reject far shots
// without evaluating a single segment or allocating a work list.
export function wireBounds(c,box,i=0){
 const a=c.a.pos,b=c.b.pos,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
 const loose=clamp(c.slack||0,0,200);
 const pad=.525+(loose?.5*Math.sqrt(loose*(2*Math.sqrt(dx*dx+dy*dy+dz*dz)+.6+loose)):0);
 box[i]=Math.min(a[0],b[0])-pad;box[i+1]=Math.min(a[1],b[1])-pad;box[i+2]=Math.min(a[2],b[2])-pad;
 box[i+3]=Math.max(a[0],b[0])+pad;box[i+4]=Math.max(a[1],b[1])+pad;box[i+5]=Math.max(a[2],b[2])+pad;
}
export function nearWire(box,i,x,y,z,X,Y,Z){
 return !(Math.min(x,X)>box[i+3]||Math.max(x,X)<box[i]||
  Math.min(y,Y)>box[i+4]||Math.max(y,Y)<box[i+1]||Math.min(z,Z)>box[i+5]||Math.max(z,Z)<box[i+2]);
}
// Closest points of two finite segments. Resolve the two caps as well
// as the interior, including a shot parallel to a strand on the ground.
export function meet(x,y,z,u,v,w,L,a,b,c,l,m,n,limit,result,stop=false){
 const d=x-a,e=y-b,f=z-c,C=l*l+m*m+n*n;
 const P=d*u+e*v+f*w,Q=d*l+e*m+f*n,B=u*l+v*m+w*n;
 const k=C-B*B;
 let q=k>1e-14?clamp((Q-B*P)/k,0,1):0;
 let t=B*q-P;
 if(t<0||t>L||k<=1e-14){
  t=clamp(t,0,L);
  q=C>1e-18?clamp((Q+B*t)/C,0,1):0;
  t=clamp(B*q-P,0,L);
 }
 // A solid face clips the end of the sweep. The rounded nose must not
 // reach through a thin door and sever a line on the other side.
 if(stop&&B*q-P>L+1e-7)return false;
 const h=d+u*t-l*q,j=e+v*t-m*q,r=f+w*t-n*q;
 if(h*h+j*j+r*r>limit||t>=result.distance)return false;
 result.distance=t;result.part=q;result.x=a+l*q;result.y=b+m*q;result.z=c+n*q;return true;
}
export function sweep(c,x,y,z,u,v,w,L,r,out,stop=false){
 out.distance=Infinity;
 const p=out.p||(out.p=new Float64Array(3));
 let a=c.x,b=c.y,d=c.z;
 for(let i=1;i<=c.n;i++){
  strand(c,i/c.n,p);
  const e=p[0],f=Math.max(c.floor,p[1]),g=p[2];
  if(meet(x,y,z,u,v,w,L,a,b,d,e-a,f-b,g-d,r*r,out,stop))out.arc=(i-1+out.part)/c.n;
  a=e;b=f;d=g;
 }
 return out.distance<Infinity;
}
