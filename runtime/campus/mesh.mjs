// Indexed by the physical support slot and its wall/deck flags. Metre art
// occupies a single vertex stream, sorted into spatial draw ranges.
export const P={
  stone:0,brick:1,roof:2,render:3,classic:4,college:5,dorm:6,tower:7,glass:8,
  hall:9,arch:10,wood:11,fog:12,foliage:13,river:14,sign:15,light:16,bronze:17,
  fence:18,garden:19,red:20,slit:21,deck:22,water:23,cloud:24,screen:25,letter:26,shield:27,hedge:28,
  sash:29,lacquer:30,shutters:31,tracery:32,reed:33,baluster:34,tiles:35,curtain:36,fan:37,fanlight:38,patina:39,granite:40
};
export const TAU=Math.PI*2;
export function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>0)/4294967296;
}
export function axes(x,z,a){
  const c=Math.cos(a),s=Math.sin(a);
  return (u,y,w)=>[x+c*u-s*w,y,z+s*u+c*w];
}
export function Mesh(){
 const batches=new Map();
 let batch,slot=0,mask=1,limit=0;
 const crop=side=>{limit=side;};
 function cell(x,z,range=0,radius=60){
   const size=range===1?72:range===2?132:range===3?480:122;
   const i=Math.floor(x/size),j=Math.floor(z/size),id=range+'/'+i+'/'+j;
   batch=batches.get(id);
   if(!batch){
     batch={x:(i+.5)*size,z:(j+.5)*size,range,size,radius:size*.71+radius,
       pos:new Float32Array(8192),count:0};batch.u=new Uint32Array(batch.pos.buffer);
     batches.set(id,batch);
   }
   batch.radius=Math.max(batch.radius,size*.71+radius);
 }
 const link=(s=0,m=1)=>{slot=s;mask=m;};
 function vertex(a,u,v,col,kind,prop){
   const x=batch.count++;
   let b=batch.pos,idx=x*8;
   if(idx>=b.length){
     batch.pos=new Float32Array(b.length*2);
     batch.pos.set(b);b=batch.pos;batch.u=new Uint32Array(b.buffer);
   }
   b[idx]=a[0];b[idx+1]=a[1];b[idx+2]=a[2];b[idx+3]=prop;
   b[idx+4]=u;b[idx+5]=v;
   batch.u[idx+6]=(kind<<24)|(col&0xffffff);
   batch.u[idx+7]=slot*256+mask;
 }
 // Only 13 campus outlines touch a lateral cut. Clip their projecting
 // trim at the same boundary as stock. Interpolate UVs across cut edges.
 function clipped(points,uv,col,k,t){
   const keep=[];
   const emit=(a,u)=>vertex(a,u[0],u[1],col,k,t);
   for(let i=0,j=points.length-1;i<points.length;j=i++){
     const a=points[j],b=points[i],u=uv[j],v=uv[i];
     const inside=limit*b[0]<=448;
     if((limit*a[0]<=448)!==inside){
       const s=(448*limit-a[0])/(b[0]-a[0]);
       keep.push([[448*limit,a[1]+s*(b[1]-a[1]),a[2]+s*(b[2]-a[2])],
        [u[0]+s*(v[0]-u[0]),u[1]+s*(v[1]-u[1])]]);
     }
     if(inside)keep.push([b,v]);
   }
   for(let i=1;i+1<keep.length;i++){emit(...keep[0]);emit(...keep[i]);emit(...keep[i+1]);}
 }
 function cast(a,b,c,col){
   for(const [p,n] of [a,b,c])vertex(p,n[0],n[1],col,P.patina,n[2]);
 }
 function tri(a,b,c,col,kind=0,t=0){
   if(limit&&(limit*a[0]>448||limit*b[0]>448||limit*c[0]>448))
     return clipped([a,b,c],[[a[0],a[2]],[b[0],b[2]],[c[0],c[2]]],col,kind,t);
   vertex(a,a[0],a[2],col,kind,t);vertex(b,b[0],b[2],col,kind,t);
   vertex(c,c[0],c[2],col,kind,t);
 }
 function quad(a,b,c,d,col,k=0,w=1,h=1,t=0,ox=0,oy=0){
   if(limit&&(limit*a[0]>448||limit*b[0]>448||limit*c[0]>448||limit*d[0]>448))
     return clipped([a,b,c,d],[[ox,oy],[ox+w,oy],[ox+w,oy+h],[ox,oy+h]],col,k,t);
   vertex(a,ox,oy,col,k,t);vertex(b,w+ox,oy,col,k,t);vertex(c,w+ox,h+oy,col,k,t);
   vertex(c,w+ox,h+oy,col,k,t);vertex(d,ox,h+oy,col,k,t);vertex(a,ox,oy,col,k,t);
 }
 function box(x,y,z,w,h,d,col,k=0,angle=0,lid=true){
   const p=axes(x,z,angle),X=w*.5,Z=d*.5,Y=y+h;
   const A=p(-X,y,-Z),B=p(X,y,-Z),C=p(X,y,Z),D=p(-X,y,Z);
   const a=p(-X,Y,-Z),b=p(X,Y,-Z),c=p(X,Y,Z),e=p(-X,Y,Z);
   quad(A,B,b,a,col,k,w,h);quad(B,C,c,b,col,k,d,h);
   quad(C,D,e,c,col,k,w,h);quad(D,A,a,e,col,k,d,h);
   if(lid){quad(a,b,c,e,col,k,w,d);if(lid===2)quad(D,C,B,A,col,k,w,d);}
 }
 function line(a,b,y,w,h,col,k=0,lid=true){
   const u=b[0]-a[0],v=b[2]-a[2];
   box(a[0]+u*.5,y,a[2]+v*.5,Math.hypot(u,v),h,w,col,k,Math.atan2(v,u),lid);
 }
 function frustum(x,y,z,r,R,h,col,k=0,N=8,a=0,lip=0){
   const p=(i,d,b)=>[x+Math.cos(a+i*TAU/N)*d,b,z+Math.sin(a+i*TAU/N)*d];
   for(let i=0;i<N;i++){
     const v=p(i,r,y),u=p(i+1,r,y),b=p(i+1,R,y+h),l=p(i,R,y+h);
     quad(v,u,b,l,col,k,r*TAU/N,Math.hypot(h,R-r));
     if(lip&&R>0)tri(l,b,[x,y+h,z],col,k);
   }
 }
 function beam(a,b,w,col,k=0){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=Math.hypot(x,y,z);
   if(l<.001)return;
   const d=Math.hypot(x,z);
   const u=d>.0001?-z/d:1,v=d>.0001?x/d:0;
   const ring=c=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([r,t])=>[c[0]+.5*w*(r*u+t*y*v/l),
     c[1]+.5*w*t*(z*u-x*v)/l,c[2]+.5*w*(r*v-t*y*u/l)]);
   const A=ring(a),B=ring(b);
   for(let i=0;i<4;i++)quad(A[i],A[(i+1)%4],B[(i+1)%4],B[i],col,k,w,l);
 }
 function tile(x,z,angle,y,w,d,h,r,tone,kind=P.roof,slope=0){
   const p=axes(x,z,angle),l=w*.5,q=d*.5;
   const a=p(-l,y,-q),b=p(l,y,-q),c=p(l,y,q),v=p(-l,y,q);
   const X=Math.max(.04,l-r),Z=Math.max(.04,q-r);
   const A=p(-X,y+h,-Z),B=p(X,y+h,-Z),C=p(X,y+h,Z),D=p(-X,y+h,Z);
   const ridge=[A,B,C,D],eaves=[a,b,c,v];
   for(let i=0;i<4;i++){
     const j=(i+1)%4;
     quad(eaves[i],eaves[j],ridge[j],ridge[i],tone,kind,i%2?d:w,Math.hypot(h,r));
     if(slope)beam(eaves[i],ridge[i],slope,0x607a66);
   }
   quad(A,B,C,D,tone,kind,2*X,2*Z);
 }
 function finish(){
   const parts=[...batches.values()].filter(p=>p.count);
   const vertices=parts.reduce((n,p)=>n+p.count,0);
   const data=new Float32Array(vertices*8);let c=0;
   for(const p of parts){
     data.set(p.pos.subarray(0,p.count*8),c*8);
     p.offset=c*32;c+=p.count;delete p.pos;delete p.u;
   }
   return {parts,data,vertices};
 }
 return {cell,crop,link,cast,tri,quad,box,beam,line,frustum,tile,finish};
}
