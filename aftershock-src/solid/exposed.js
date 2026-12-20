// Re-open the original steel cut at the current poses of the two lips.
// Only a surviving pair of ends has continuity. Nothing here can create
// a joint from two pieces whose silhouettes just happen to touch.
import {S} from './runs.js';
const radius=S*.56419,seat=S*.56;

// 8 bytes per moving bundle, 4 per bar. The two ids and original cut
// coordinates survive both interpolation and a trip through the replay.
// No positions are sent over the network or computed for intact floors.
export function barPacket(steel){
 const groups=steel.links;
 let size=0;
 for(const q of groups){
  if(q.live&&(q.slip||q.fatigue||q.stretch))size+=q.bars.length+2;
 }
 if(!size)return null;
 const rows=new Uint32Array(size);
 let j=0;
 for(const q of groups){
  if(!q.live||!(q.slip||q.fatigue||q.stretch))continue;
  const bars=q.bars;
  rows[j++]=q.a.id|(q.b.id<<13)|((q.k===2?1:0)<<26)|(Math.ceil(q.reach*125)<<27);
  rows[j++]=bars.length|(Math.floor(bars[0].y/S)<<16);
  for(const t of bars){
   const x=Math.floor(t.x/S+.000001),z=Math.floor(t.z/S+.000001);
   rows[j++]=(x&65535)|(z<<16);
  }
 }
 return rows;
}

// Use the same cross-sectional area as the square rolled stock. The
// centreline meets each side along its own local axis, including when a
// sideways slip bends an otherwise parallel pair of embedded ends.
function bridge(ax,ay,az,bx,by,bz,u,v,w,U,V,W,rimX,rimY,rimZ,length,segments,emit){
 let x=ax-seat*u,y=ay-seat*v,z=az-seat*w;
 const X=bx+seat*U,Y=by+seat*V,Z=bz+seat*W;
 if(segments===1){
  emit(x,y,z,radius,X,Y,Z,radius,u,v,w,0,U,V,W,length,rimX,rimY,rimZ,3);
  return 1;
 }
 // Cubic sections with a shared ring on each seam. Make the two
 // short tangents scale with the opening to avoid loops as it closes.
 const dx=X-x,dy=Y-y,dz=Z-z;
 const handle=.285*length+seat;
 const A=x,B=y,C=z;
 let i=u,j=v,k=w,arc=0;
 for(let n=1;n<=segments;n++){
  const t=n/segments,s=1-t,blend=t*t*(3-2*t),p=3*t*s*s*handle,q=-3*t*t*s*handle;
  const a=A+blend*dx+p*u+q*U,b=B+blend*dy+p*v+q*V,c=C+blend*dz+p*w+q*W;
  const m=2*t*s,r=s*(s-2*t)*handle,h=t*(t-2*s)*handle;
  const I=m*dx+r*u+h*U,J=m*dy+r*v+h*V,K=m*dz+r*w+h*W;
  const wire=arc+Math.sqrt((a-x)**2+(b-y)**2+(c-z)**2);
  emit(x,y,z,radius,a,b,c,radius,i,j,k,arc,I,J,K,wire,rimX,rimY,rimZ,3);
  x=a;y=b;z=c;i=I;j=J;k=K;arc=wire;
 }
 return segments;
}

// Expand the player's field by the entire possible offset of one
// bridge. An end that enters from outside the glass stays visible.
export function sight(out,lens,width,height,scale=1){
 const r=lens.rotation,c=Math.cos(r.x),s=Math.sin(r.x),m=Math.sin(r.y),n=Math.cos(r.y);
 const u=Math.cos(r.z),v=Math.sin(r.z);
 const half=Math.tan(lens.camera*.5);
 out[0]=-m*c;out[1]=s;out[2]=-n*c;
 out[3]=n*u+m*s*v;out[4]=c*v;out[5]=-m*u+n*s*v;
 out[6]=m*s*u-n*v;out[7]=c*u;out[8]=n*s*u+m*v;
 out[9]=half*width/height;out[10]=half;
 out[11]=2*half/Math.max(240,height*Math.min(1.75,Math.max(.62,scale)));
 return out;
}

export function showBars(rows,poses,cx,cy,cz,remaining,emit,lens=null,slender=null){
 let drawn=0;
 for(let p=0;p<rows.length;){
  const code=rows[p++],line=rows[p++],end=p+(line&65535);
  const a=(code&8191)*16,b=((code>>>13)&8191)*16,k=(code>>>26)&1;
  if(poses[a+15]!==1||poses[b+15]!==1){p=end;continue;}
  const f=a+k*8,g=b+k*8,reach=(code>>>27)*.008;
  const u=poses[f],v=poses[f+1],w=poses[f+2],U=poses[g],V=poses[g+1],W=poses[g+2];
  const y=((line>>16)+.5)*S;
  const ax=y*poses[a+4]+poses[a+12],ay=y*poses[a+5]+poses[a+13],az=y*poses[a+6]+poses[a+14];
  const bx=y*poses[b+4]+poses[b+12],by=y*poses[b+5]+poses[b+13],bz=y*poses[b+6]+poses[b+14];
  for(;p<end;p++){
   const pair=rows[p],x=(((pair<<16)>>16)+.5*k)*S,z=((pair>>16)+.5*(1-k))*S;
   const X=ax+x*poses[a]+z*poses[a+8],Y=ay+x*poses[a+1]+z*poses[a+9],Z=az+x*poses[a+2]+z*poses[a+10];
   const ex=X-cx,ey=Y-cy,ez=Z-cz;
   let px=0;
   if(lens){
    const depth=ex*lens[0]+ey*lens[1]+ez*lens[2],far=depth+.58;
    if(far<0||Math.abs(ex*lens[3]+ey*lens[4]+ez*lens[5])>far*lens[9]+.58||
       Math.abs(ex*lens[6]+ey*lens[7]+ez*lens[8])>far*lens[10]+.58)continue;
    px=Math.max(0,depth-.58)*lens[11];
   }else if(ex*ex+ey*ey+ez*ez>22*22)continue;
   const P=bx+x*poses[b]+z*poses[b+8],Q=by+x*poses[b+1]+z*poses[b+9],R=bz+x*poses[b+2]+z*poses[b+10];
   const i=P-X,j=Q-Y,l=R-Z,d2=i*i+j*j+l*l;
   if(d2<.00010||d2>reach*(reach+.688))continue;
   const dp=i*u+j*v+l*w,dq=i*U+j*V+l*W;
   // Compression buries the ends. A gap outside the development length
   // cannot carry a particular bar, even before its whole group parts.
   if(dp+dq<-.005||Math.min(dp,dq)>reach)continue;
   // Below a quarter pixel, the chord and the exact centreline
   // project to the same piece of steel. Use finer arcs only for
   // bends that occupy enough screen space to reveal the curve.
   const length=Math.sqrt(d2),along=Math.max(0,Math.min(dp,dq)/length);
   const handle=.285*length+seat;
   const deviation2=.5625*handle*handle*(1-along*along);
   const tolerance=.00000025+.0625*px*px;
   const segments=deviation2<=tolerance?1:deviation2<4*tolerance?2:4;
   if(remaining-drawn<segments)return drawn;
   // Prefer a continuous binormal through a bend, with a stable rest
   // direction for a near-straight pull.
   let h=v*l-w*j,m=w*i-u*l,r=u*j-v*i;
   const n=h*h+m*m+r*r;
   if(n<.0001*d2){h=poses[a+4];m=poses[a+5];r=poses[a+6];}
   else{const scale=1/Math.sqrt(n);h*=scale;m*=scale;r*=scale;}
   drawn+=bridge(X,Y,Z,P,Q,R,u,v,w,U,V,W,h,m,r,length,segments,slender&&px>.0088?slender:emit);
  }
 }
 return drawn;
}

// At street distances a bar may occupy less than one pixel in width.
// Each of the eight sides of one cylinder can instead carry one whole
// curved strip segment. Store the ends at the opposite end of the same
// upload, leaving the cable gear and the near-field cylinders in order.
export function wireBatch(stock){
 let thin=0;
 function strip(x,y,z,r,X,Y,Z,R,u,v,w,a,U,V,W,b){
  const n=stock.length-16*(++thin);
  stock[n]=x;stock[n+1]=y;stock[n+2]=z;stock[n+3]=r;
  stock[n+4]=X;stock[n+5]=Y;stock[n+6]=Z;stock[n+7]=R;
  stock[n+8]=u;stock[n+9]=v;stock[n+10]=w;stock[n+11]=a;
  stock[n+12]=U;stock[n+13]=V;stock[n+14]=W;stock[n+15]=b;
 }
 function finish(count){
  if(!thin)return count;
  const all=count+Math.ceil(thin/8),words=thin*16;
  for(let i=0;i<thin;i+=8){
   const n=count++*20;
   stock[n]=all*5+i*4;stock[n+1]=Math.min(thin-i,8);
   stock[n+19]=12;
  }
  stock.copyWithin(all*20,stock.length-words);
  return all;
 }
 function reset(){thin=0;}
 function size(count){return count*20+thin*16;}
 return {strip,finish,reset,size};
}
