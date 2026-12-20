// Each mask is a face of the pressure solver's sample grid. Keep the
// biggest *fully open* rectangles, never a bounding box over intact glass.
// This runs only after a cut. One integer per stream goes in the existing
// room snapshot, independent of the number of physical parcels in flight.
export function outlets(ports,field,level){
 if(!ports.length)return null;
 const faces=[];
 for(const p of ports){
  const end=p.dx!==0;
  const side=end?(p.dx<0?3:4):p.dy?0:p.dz<0?1:2;
  const w=end?32:130,h=side?13:32;
  const x=Math.floor(end?(p.z+67.76)*32/3.92:(p.x-35.7)*130/16.6);
  const y=Math.floor(side?p.elevation*13/1.27:(p.z+67.76)*32/3.92);
  const f=faces[side]??={side,w,h,mask:new Uint8Array(w*h)};
  f.mask[y*w+x]=1;
 }
 const bars=new Uint8Array(131),stack=new Uint8Array(132),result=[];
 // Histogram sweep with an 18-cell width limit. A long opening has
 // independently accelerating tongues, instead of one flat waterfall.
 while(result.length<6){
  let best=0,left=0,bottom=0,width=0,height=0,face;
  for(const f of faces){
   if(!f)continue;
   const {w,h,mask,side}=f;
   const area=(side>2?3.92/32:16.6/130)*(side?1.27/13:3.92/32);
   bars.fill(0);
   for(let y=0;y<h;y++){
    let n=0;
    for(let x=0;x<=w;x++){
     const z=x<w&&mask[y*w+x]?bars[x]+1:0;
     bars[x]=z;
     while(n&&bars[stack[n-1]]>z){
      const b=bars[stack[--n]],l=n?stack[n-1]+1:0,a=Math.min(x-l,18);
      const score=a*b*area;
      if(score>best){
       best=score;left=l;bottom=y+1-b;width=a;height=b;face=f;
      }
     }
     stack[n++]=x;
    }
   }
  }
  // Small isolated splinters retain the solver's own spray.
  if(best<.04||result.length&&best<.20)break;
  // Face, first column, width, first row, height. The last three use
  // five bits each (width and height in 1..32).
  const key=(face.side<<23)|(left<<15)|((width-1)<<10)|(bottom<<5)|(height-1);
  const contact=field?intercept(field,nozzle(key),level):0;
  result.push((key|(contact<<26))>>>0);
  for(let y=bottom;y<bottom+height;y++)face.mask.fill(0,y*face.w+left,y*face.w+left+width);
 }
 return result.length?result:null;
}

// A side jet can meet one of the Sail balconies well before reaching
// the street. Stop the coherent core there and let the physical parcels
// handle the rebound and spray. The upper six bits give flight in 50 ms
// units. Only test these short chords when the opening itself changes.
function intercept(field,q,level){
 const end=Math.abs(q.dir)>1,side=Math.sign(q.dir);
 const height=.5*Math.min(q.span,level-q.lip);
 const step=Math.sqrt(19.62*Math.max(0,level-q.lip-.8*height))/8;
 const dx=end?side*step:0,dz=end?0:side*step;
 let x=end?44+side*8.509:q.middle,y=41.95+(side?q.lip+height:-.28);
 let z=end?q.middle:side?-65.8+side*2.169:q.lip+.5*q.span;
 if(!side){
  const hit=field.ray(x,y,z,0,-1,0,y,false);
  if(!hit||y-hit.d<.5)return 0;
  const v=Math.sqrt(19.62*level);
  return Math.ceil(20*(Math.sqrt(v*v+19.62*hit.d)-v)/9.81);
 }
 for(let j=0;j<24;j++){
  const dy=-4.905*(2*j+1)/64;
  const hit=field.ray(x,y,z,dx,dy,dz,1,false);
  if(hit&&hit.d>.00001&&y+dy*hit.d>.5)return Math.ceil((j+hit.d)*2.5);
  x+=dx;y+=dy;z+=dz;
 }
 return 0;
}
export function nozzle(key){
 const face=key>>>23&7,row=key>>>5&31,sill=face?(row+.5)*1.27/13:0;
 const left=key>>>15&255,width=(key>>>10&31)+1,height=(key&31)+1;
 const pitch=face>2?3.92/32:16.6/130;
 const middle=(face>2?-67.76:35.7)+(left+width*.5)*pitch;
 const lip=face?row*1.27/13:-67.76+row*3.92/32;
 const span=height*(face?1.27/13:3.92/32);
 const dir=face===0?0:face<3?2*face-3:4*face-14;
 const stop=(key>>>26)*.05||3.08;
 return {key,middle,radius:width*pitch*.5,lip,span,dir,sill,stop};
}

// Kept on this worker's pool and advanced once per *simulated* tick,
// including muted catch-up. No render clock, room messages or random
// samples. A new breach only changes water launched from that tick on.
export function advanceOutflow(pool,v,tick){
 const level=pool.vessel.loose||v.broken?0:v.level;
 if(level<=v.low+.0001)v.outlets=null;
 const source=v.outlets;
 let fall=pool.fall;
 if(!fall){
  if(!source)return;
  fall=pool.fall={start:tick-1,history:new Float32Array(64).fill(level),jets:[]};
 }
 const age=tick-fall.start,jets=fall.jets;
 // One pressure sample every three ticks, enough for the longest arc.
 if(age%3===0)fall.history[age/3&63]=level;
 const changed=source!==fall.source;
 for(let j=jets.length-1;j>=0;j--){
  const q=jets[j];
  if(q.until<0&&(level<=q.sill||changed&&!source?.includes(q.key)))q.until=tick-1;
  if(q.until>=0&&tick-q.until>=q.ticks)jets.splice(j,1);
 }
 // The mask is immutable until the next cut. During steady flow this
 // never rescans the mask or allocates descriptors for each snapshot.
 if(changed&&source)for(const key of source){
  let seen=false,oldest=0;
  for(let j=0;j<jets.length;j++){
   const q=jets[j];
   if(q.key===key&&q.until<0){seen=true;break;}
   if(q.until>=0&&(jets[oldest].until<0||q.until<jets[oldest].until))oldest=j;
  }
  if(seen)continue;
  const q=nozzle(key);
  if(level<=q.sill)continue;
  if(jets.length===8)jets.splice(oldest,1);
  q.born=tick-1;q.until=-1;q.ticks=(key>>>26)*3||185;
  jets.push(q);
 }
 fall.source=source;
 if(!jets.length){pool.fall=null;v.outlets=null;}
}

// Exactly the active part of the existing GPU uniform, sent only in
// local display snapshots. A saved replay cannot alias the live ring.
export function readOutflow(fall,tick,level){
 const age=tick-fall.start;
 const a=new Float32Array(68+8*fall.jets.length);
 a[0]=(age%192)/3;a[1]=level;a[2]=age/60;
 a.set(fall.history,4);
 for(let j=0;j<fall.jets.length;j++){
  const q=fall.jets[j],i=68+j*8;
  a[i]=q.middle;a[i+1]=q.radius;a[i+2]=q.lip;a[i+3]=q.span;
  a[i+4]=q.dir;a[i+5]=Math.min(q.stop,(tick-q.born)/60);
  a[i+6]=q.until<0?0:(tick-q.until)/60;a[i+7]=q.sill;
 }
 return a;
}
