// 40 direct masks and 24 extension bits, each for 32 more apertures.
// Ordinary Capsize still uses its original 512-entry blast history.
export const hullCapacity=40+24*32;
const rocketRadius=3.025;
const scorch=Math.sqrt(1.18),throat=Math.sqrt(.798),rocketCore=rocketRadius*throat-.002;

// Instrument and ride marks can have their own lifetime and coordinate
// system. Neither recycle them nor treat them as evidence of a hull cut.
function plain(hit){
 for(const k in hit)if(k!=='x'&&k!=='y'&&k!=='z'&&k!=='r'&&k!=='bore')return false;
 return true;
}

// Both rounded ends (including the scorch ring) must fit inside even
// the narrower deck aperture. Also preserve the original contact used
// for parked vehicle collision if it differs from the drill's origin.
function covered(a,x,y,z,core){
 const margin=core-Math.abs(a.r)*scorch,limit=margin*margin;
 if(!(margin>0&&(a.x-x)**2+(a.y-y)**2+(a.z-z)**2<=limit))return false;
 const b=a.bore;
 if(!b)return true;
 const u=b[0]-x,v=b[1]-y,w=b[2]-z;
 return u*u+v*v+w*w<=limit&&(u+b[3])**2+(v+b[4])**2+(w+b[5])**2<=limit;
}

// A confirmed rocket can cover hundreds of older bullet marks. Only
// discard plain bores whose entire scorched footprint is now inside
// its narrowest opening, including the far cap. Keep the other hits
// immutable so already published snapshots and replay keep their shape.
export function reclaimBores(hits,x,y,z){
 if(!hits||hits.length<2)return;
 // At capacity the rocket can replace any slot, not just the last.
 let i=hits.length;
 while(i){
  const h=hits[--i];
  if(h.x!==x||h.y!==y||h.z!==z||h.r!==rocketRadius||h.bore||!plain(h))continue;
  let keep=0;
  for(let j=0;j<hits.length;j++){
   const a=hits[j];
   if(a.bore&&covered(a,x,y,z,rocketCore)&&plain(a))continue;
   if(keep!==j)hits[keep]=a;
   keep++;
  }
  hits.length=keep;
  return;
 }
}

// At saturation a previous rocket may already have swallowed a bore.
// Index those spheres by 6 m squares. Each bore needs at most four
// buckets. Bound even a pile of overlapping impacts at the same spot.
function buriedBore(hits){
 const buckets=new Map(),next=new Uint16Array(hits.length);
 const core=rocketCore;
 let low=Infinity,high=-Infinity;
 for(let i=0;i<hits.length;i++){
  const a=hits[i];
  if(a.bore||a.r!==rocketRadius||!plain(a))continue;
  if(a.y<low)low=a.y;
  if(a.y>high)high=a.y;
  const key=Math.floor(a.x/6)+1024*Math.floor(a.z/6);
  next[i]=buckets.get(key)||0;
  buckets.set(key,i+1);
 }
 if(!buckets.size)return -1;
 // Decks share a footprint. Skip contacts above or below the entire
 // band of rocket cuts before spending the comparison budget.
 low-=core;high+=core;
 let budget=4096;
 for(let i=0;i<hits.length;i++){
  const a=hits[i];
  if(!a.bore||a.y<low||a.y>high||!plain(a)||!(Math.abs(a.x)<=512&&Math.abs(a.z)<=512))continue;
  const x0=Math.floor((a.x-core)/6),z0=Math.floor((a.z-core)/6);
  const x1=Math.floor((a.x+core)/6),z1=Math.floor((a.z+core)/6);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   for(let j=buckets.get(x+1024*z);j;j=next[j-1]){
    if(--budget<0)return -1;
    const b=hits[j-1];
    if(covered(a,b.x,b.y,b.z,core))return i;
   }
  }
 }
 return -1;
}

// Return only a proposal. The solver must remove material before the
// caller commits the replacement. A dry fire cannot retire an opening.
export function blastSlot(hits,x,y,z,r,line){
 if(hits.length<hullCapacity)return hits.length;
 if(line)return -1;
 const core=r*throat-.002;
 let bores=false,rockets=false;
 for(let i=0;i<hits.length;i++){
  const a=hits[i];
  if(covered(a,x,y,z,core)&&plain(a))return i;
  if(a.bore)bores=true;
  else if(a.r===rocketRadius)rockets=true;
 }
 // Independently replicated gate strikes need no distant rocket slot.
 return bores&&rockets&&r===rocketRadius?buriedBore(hits):-1;
}

// On the movement hull each pane shares a plate with its posts and sill.
// Use the opening widths from od/panes. Keep the uprights and trim steel.
function pane(t,n){
 const u=t*n;
 return Math.abs(u-Math.round(u))>.018;
}
export function shipMaterial(m,x,y,z){
 if(m!==11)return m;
 // The casino's twelve bronze-glass bays share one thin collision
 // plate. Match both snapped faces and the five steel rails in
 // od/casino. The end bulkheads overlap the last 18 lattice cells.
 if(y<44.045){
  if(!(y>16.1675&&y<27.8925&&x>=-26.00001&&x<=-25.87499&&Math.abs(z)<23.77499))return m;
  if(Math.abs(z-4*Math.round(z/4))<=.065||Math.abs(y-17)<=.0575||
     Math.abs(y-20)<=.0575||Math.abs(y-23.98)<=.0575)return m;
  return 47;
 }
 if(y>45.3)return m;
 const ax=Math.abs(x),u=Math.abs(x-2);
 // At both tangents the first curved span reaches 7 lattice cells
 // inside the 3.9 m radius. Keep the two stair edges at x=-.4 and
 // x=4.4 out of the glass even after rounding a contact to float32.
 if(u>2.40001&&u<11.07&&Math.abs(z-3.5)<22.57){
  const dx=Math.max(0,u-7.1),dz=Math.max(0,Math.abs(z-3.5)-18.6);
  if(Math.abs(dx*dx+dz*dz-15.21)<(dx&&dz?2.5:.68))return 47;
 }
 if(Math.abs(x-17.55)<=.09&&z>=-24.42&&z<=-14.82&&y>=44.196&&y<=44.97){
  const u=(z+24.42)/1.92;
  // Both clamps project 77 mm past the edge of the optical sheet.
  const clamp=Math.abs(y-44.304)<=.0275||Math.abs(y-44.855)<=.0275;
  if(Math.abs(u-Math.round(u))*1.92>(clamp?.137:.06))return 10;
 }
 if(y<44.234||y>45.014||Math.abs(y-44.48)<.015||Math.abs(y-44.88)<.018)return m;
 if(Math.abs(ax-27.55)<=.101&&z>=-73&&z<=173.58){
  const clear=z< -39?pane((z+73)/34,13):z>=49?pane((z-49)/124.58,46):
   x<0?pane((z+39)/88,32):z< -14?pane((z+39)/25,9):z>=-7&&pane((z+7)/56,20);
  if(clear)return 10;
 }
 if(Math.abs(z-173.58)<=.107&&ax<=27.55&&pane((x+27.55)/55.1,21))return 10;
 if(Math.abs(Math.abs(x+19)-3.06)<.089&&z>=-65&&z<=-46.91&&pane((z+65)/18.09,7))return 10;
 if(Math.abs(z+46.91)<.089&&Math.abs(x+19)<=3.06&&pane((x+22.06)/6.12,3))return 10;
 return m;
}
