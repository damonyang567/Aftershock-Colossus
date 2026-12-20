// The bow, its glazing bars and both end windows come from the same
// ellipse. A station belongs to stock, not a frame-wide intact flag.
// Keep the original solids for contact, cutting and the light grid.
const centre=-11,left=centre-9,pitch=Math.PI/64;
const key=(x,y,z)=>x*4294967296+y*65536+z;
const angle=i=>Math.asin((i-36)/36);
// Project the two ends of a shallow pane onto the bow. At a return,
// both neighbours share the corner of the same half-pitch triangle.
function corner(x,step){
 const u=(x-centre)/9,v=(x-centre+step*.125)/9;
 return Math.atan2(u,Math.sqrt(Math.max(0,1-v*v)));
}
export function mountVault(site,node,x,birds){
 if(x!==centre)return;
 const bank=site.vault??={fixed:new Set(),rows:new Map(),bounds:node.data.bounds.slice()};
 bank.fixed.add(node.id);
 // Only whole enamel sheets carry a folded profile. A drilled or
 // scorched wing remains the actual cut stock, even while falling.
 if(birds)for(const bird of birds){
  const a=bird.row,at=key(a[0]+32768,a[1]+32768,a[2]+32768);
  (bank.birds??=new Map()).set(at,{...bird,row:a.slice(0,7)});
 }
 for(let i=0;i<3;i++){
  bank.bounds[i]=Math.min(bank.bounds[i],node.data.bounds[i]);
  bank.bounds[i+3]=Math.max(bank.bounds[i+3],node.data.bounds[i+3]);
 }
 const cap=node.kind==='trim',runs=node.peek(),lanes=new Map(),returns=new Set();
 let front=Infinity,back=-Infinity;
 for(const a of runs){
  if(a[6]===10&&a[3]-a[0]===2)returns.add(a[3]);
  if(cap&&a[6]===55){front=Math.min(front,a[2]);back=Math.max(back,a[5]);}
 }
 for(const a of runs){
  const m=a[6],depth=a[5]-a[2];
  if(m!==10&&(cap?m!==55:m!==35||depth===360))continue;
  const low=returns.has(a[0]),high=returns.has(a[3]);
  let part;
  if(m!==10){
   const z=cap?front:a[2],Z=cap?back:a[5];
   const lower=!cap&&depth===8,track=z*2+Number(lower);
   let lane=lanes.get(track);
   if(!lane)lanes.set(track,lane=[]);
   const i=Math.floor((a[0]-left*80)/20);
   part=lane[i];
   if(!part){
    // A principal bow's inner chord springs 500 mm inboard.
    // Its 100 mm section has a distinct lane on the same stock grid.
    const bar=depth===336;
    const t=bar?corner(a[0]/80,low||!i?1:0):lower?Math.asin((i-36)/34):angle(i);
    const end=bar?corner(a[3]/80,high||i===71?-1:0):lower?Math.asin((i-35)/34):angle(i+1);
    part=lane[i]={lane,i,t,end,m,z:z/80,Z:Z/80,lower,r:lower?.0625:cap?.086:bar?.014:depth===4?.039:.106,count:0};
   }
   part.count++;
  }
  const X=a[3]+32768,y=(a[1]+32768)|((a[4]+32768)<<16),z=(a[2]+32768)|((a[5]+32768)<<16);
  bank.rows.set(key(a[0]+32768,y&65535,z&65535),{X,y:y>>>0,z:z>>>0,m,low,high,part});
 }
}
// A recompressed crown may join several adjacent stations. Accept
// only a complete sequence with the same two transverse spans, finish
// and material. A shortened, scorched or refined remnant stays raw.
export function vaultSkin(p,bank,bodies){
 const d=p.data;
 if(!d||!bank.fixed.has(p.id)&&p.id<=1000000)return;
 if(p.id>1000000){
  // Bounds are in the original drawing space, even after a fall.
  // A whole storey can include the vault and unrelated stock.
  const b=bodies?.get(p.id-1000000)?.bounds,r=bank.bounds;
  if(b)for(let k=0;k<3;k++)if(b[k]>=r[k+3]||b[k+3]<=r[k])return;
 }
 const used=[],counts=new Map(),wings=[];
 for(let j=0;j<d.length;j+=4){
  const y=d[j+1],z=d[j+2],w=d[j+3]&0xffe000ff;
  if(y<1073741824)continue;
  if(w!==10&&w!==35&&w!==55){
   if((w>=31&&w<=34)||w===62){
    const wing=bank.birds?.get(key(d[j]&65535,y&65535,z&65535));
    if(wing){
     const a=wing.row;
     if(w===a[6]&&d[j]>>>16===a[3]+32768&&y>>>16===a[4]+32768&&z>>>16===a[5]+32768){
      wings.push(wing);used[j/4]=wing;
     }
    }
   }
   continue;
  }
  let x=d[j]&65535;const X=d[j]>>>16;
  let first,last;
  do{
   last=bank.rows.get(key(x,y&65535,z&65535));
   if(!last||last.y!==y||last.z!==z||last.m!==w||last.X>X)break;
   first??=last;x=last.X;
  }while(x<X);
  if(x!==X||!first)continue;
  if(w===10){
   // Burn 63 is reserved. The other two bits retain the meeting
   // edges even after a neighbour is gone or moving independently.
   d[j+3]|=0xe7e00000|(first.low<<27)|(last.high<<28);continue;
  }
  const a=first.part,b=last.part;
  used[j/4]=a;
  for(let i=a.i;i<=b.i;i++){
   const k=a.lane[i];counts.set(k,(counts.get(k)||0)+1);
  }
 }
 if(!counts.size&&!wings.length)return;
 const whole=k=>k&&(k.row||counts.get(k)===k.count);
 const spans=[];
 let cells=0,faces=0;
 for(const [k] of counts){
  if(!whole(k)||whole(k.lane[k.i-1]))continue;
  let i=k.i;while(whole(k.lane[i+1]))i++;
  // Keep the same intermediate stations through a break.
  const end=k.lane[i].end,start=Math.floor(k.t/pitch),n=Math.ceil(end/pitch)-start;
  spans.push({k,start,end,n});cells+=n+1;faces+=4*n+2;
 }
 if(!cells&&!wings.length)return;
 spans.sort((a,b)=>a.k.z-b.k.z||b.k.Z-a.k.Z||a.k.t-b.k.t);
 let count=0;
 for(const k of used)if(whole(k))count++;
 const shade=new Uint32Array(count*4),other=new Uint32Array((p.n-count)*4);
 for(let j=0,a=0,b=0;j<p.n*4;j++){
  if(whole(used[j>>2]))shade[a++]=d[j];else other[b++]=d[j];
 }
 const points=new Float32Array(cells*32+spans.length*32+wings.length*48),packed=new Uint32Array(points.buffer);
 const quads=new Uint32Array(faces*4+wings.length*40),body=d[3]>>8&8191;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 let v=0,f=0;
 function point(x,y,z,u,w,h){
  points[v]=x;points[v+1]=y;points[v+2]=z;
  packed[v+3]=(Math.round(127*u)&255)|((Math.round(127*w)&255)<<8)|((Math.round(127*h)&255)<<16);
  for(let a=0;a<3;a++){const q=points[v+a]*80;lo[a]=Math.min(lo[a],q);hi[a]=Math.max(hi[a],q);}
  v+=4;
 }
 function face(a,b,c,d,m,side){
  quads[f++]=a|(m<<20)|(side<<27)|((body>>12)<<31);quads[f++]=b|((body&4095)<<20);
  quads[f++]=c;quads[f++]=d|0x80000000;
 }
 const axis=(x,y)=>Math.abs(x)>Math.abs(y)?+(x>0):2+(y>0);
 for(const {k,start,end,n} of spans){
  const {z,Z,r,m}=k,rx=k.lower?8.5:8.94,ry=k.lower?4.9:5.7525;
  let last;
  for(let i=0;i<=n;i++){
   const t=!i?k.t:i===n?end:(start+i)*pitch,s=Math.sin(t),c=Math.cos(t);
   const x=centre+rx*s,y=5.7+ry*c,l=Math.hypot(ry*s,rx*c),u=ry*s/l,w=rx*c/l;
   const a=x-u*r,b=y-w*r,A=x+u*r,B=y+w*r,j=v/4;
   // Independent rolled edges keep a narrow highlight on each flange.
   point(a,b,z,-.15*u,-.15*w,-.989);point(A,B,z,.15*u,.15*w,-.989);
   point(A,B,z,u,w,-.1);point(A,B,Z,u,w,.1);
   point(A,B,Z,.15*u,.15*w,.989);point(a,b,Z,-.15*u,-.15*w,.989);
   point(a,b,Z,-u,-w,.1);point(a,b,z,-u,-w,-.1);
   if(i){
    face(last,last+1,j+1,j,m,4);face(last+2,last+3,j+3,j+2,m,axis(u,w));
    face(last+4,last+5,j+5,j+4,m,5);face(last+6,last+7,j+7,j+6,m,axis(-u,-w));
   }
   last=j;
   if(!i||i===n){
    const h=v/4,U=i?w:-w,W=i?-u:u;
    point(a,b,z,U,W,0);point(A,B,z,U,W,0);point(A,B,Z,U,W,0);point(a,b,Z,U,W,0);
    if(i)face(h,h+1,h+2,h+3,m,axis(U,W));else face(h+3,h+2,h+1,h,m,axis(U,W));
   }
  }
 }
 // A folded wing has a broad root, a creased shoulder and a swept
 // point. The two sides share their pin but can break independently.
 for(const {row:a,side,h,tip,sweep} of wings){
  const base=v/4,m=a[6],z=(a[2]+a[5])/160;
  const start=a[side>0?0:3]/80,dx=side*(a[3]-a[0])/80;
  const rise=tip-h,normal=1/Math.hypot(dx,rise);
  const nx=-side*rise*normal,ny=Math.abs(dx)*normal;
  const sheet=(a,b,c,d,mat,k)=>side>0?face(a,b,c,d,mat,k):face(d,c,b,a,mat,k);
  for(let j=0;j<3;j++){
   const q=j===0?0:j===1?.43:1;
   const x=start+dx*q,w=[.058,.061,.011][j];
   const y=Math.max(a[1]/80+w,Math.min(a[4]/80-w,h+rise*q+(j===1?.046:0)));
   const Z=z+sweep*q,r=[.096,.093,.024][j];
   for(const [k,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    point(x,y+w*k,Z+r*t,.8*nx*k,.8*ny*k,.6*t);
   }
   const b=base+4*j;
   if(j===0)sheet(b+3,b+2,b+1,b,m,+(side<0));
   else{
    for(let i=0;i<4;i++){
     const k=(i+1)&3;
     sheet(b-4+i,b-4+k,b+k,b+i,j===2&&i===0?23:m,[4,3,5,2][i]);
    }
    if(j===2)sheet(b,b+1,b+2,b+3,23,+(side>0));
   }
  }
 }
 return {points,quads,shade,other,lo,hi};
}
