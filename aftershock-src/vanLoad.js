import {beamStart,beamLength} from './beams.js';

// The eight van frames follow the alarm colour in the shared paint table.
// A four-metre cell lists its nearby tyres in two exact masks. A
// wrap in the index can only add a distance test, never a second shadow.
export const loadStart=beamStart+beamLength+4+32;
// The upper mask can hold four more bits exactly in a float. Reserve
// these for the narrower bicycle tyres, never displacing a van wheel.
const maskSize=16*16*2,capacity=8*4,cycles=4;
export const loadLength=maskSize+8*(capacity+cycles);

export class TyreLoads{
 constructor(){
  this.entries=new Map();
  this.table=new Float32Array(loadLength);
  this.reset();
 }
 reset(){
  this.entries.clear();this.enabled=false;this.changed=true;this.moving=false;
 }
 update(p){
  if(!this.enabled||p.id===999999)return;
  if(this.entries.delete(p.id))this.changed=true;
  const raw=p.data;
  if(!raw)return;
  // A fitted bicycle reports the surviving lower quarters, including
  // when the two wheels end up on different pieces after a cut.
  if(p.skin?.treads){
   this.entries.set(p.id,p.skin.treads);this.changed=true;return;
  }
  let rows;
  // The contact course is exactly one 12.5 mm cell tall. It is the
  // only part of the pressed tread whose bottom vertices are left
  // unshifted. Use the surviving packed extent, never the van origin.
  for(let j=1;j<4*p.n;j+=4){
   if(raw[j]!==0x80018000)continue;
   const tag=raw[j+2];
   if((tag&0x03e000ff)!==0x03a000a5||((((tag>>>26)&31)-1)>>>0)>=8)continue;
   const a=raw[j-1],b=raw[j+1];
   const X=a>>>16,Z=b>>>16,x=a&65535,z=b&65535;
   const dx=X-x,dz=Z-z,long=dx<dz;
   const l=Math.min(dx,dz),w=Math.max(dx,dz);
   // A severed foot keeps its ordinary live clearance shadow. Do not
   // bridge a bore or reconstruct an intact tyre from pieces of rubber.
   if(l<13||l>15||w<18||w>19)continue;
   (rows??=[]).push({x:(x+X-65536)/160,z:(z+Z-65536)/160,
    l:l/160,w:w/160,axis:long?0:8,body:(tag>>>8)&8191});
  }
  if(rows){this.entries.set(p.id,rows);this.changed=true;}
 }
 publish(poses,paints){
  if(!this.changed&&!this.moving)return false;
  const tab=this.table;tab.fill(0);this.changed=false;this.moving=false;
  let van=0,bike=0;
  for(const rows of this.entries.values())for(const row of rows){
   const cycle=row.u!==undefined;
   if(cycle?bike>=cycles:van>=capacity)continue;
   const b=row.body*16,axis=row.axis;
   let x=row.x,z=row.z,y=cycle?row.y:0,u=cycle?row.u:+(axis===0),v=cycle?row.v:1-u;
   if(b){
    this.moving=true;
    if(!poses[b+15]||poses[b+5]<.958)continue;
    y=poses[b+1]*x+poses[b+5]*y+poses[b+9]*z+poses[b+13];
    if(y<-.15||y>.31)continue;
    x=poses[b]*row.x+poses[b+8]*row.z+poses[b+12];
    z=poses[b+2]*row.x+poses[b+10]*row.z+poses[b+14];
    if(cycle){
     x+=poses[b+4]*row.y;z+=poses[b+6]*row.y;
     u=poses[b]*row.u+poses[b+8]*row.v;v=poses[b+2]*row.u+poses[b+10]*row.v;
    }else{u=poses[b+axis];v=poses[b+axis+2];}
    const inv=1/Math.hypot(u,v);u*=inv;v*=inv;
   }
   const k=cycle?capacity+bike++:van++;
   const o=maskSize+8*k;
   tab[o]=x;tab[o+1]=z;tab[o+2]=u;tab[o+3]=v;
   tab[o+4]=cycle?.035:row.l;tab[o+5]=cycle?.012:row.w;tab[o+6]=y;
   const i1=Math.floor((x+.61)*.25),j1=Math.floor((z+.61)*.25);
   for(let i=Math.floor((x-.61)*.25);i<=i1;i++)
    for(let j=Math.floor((z-.61)*.25);j<=j1;j++)
     tab[2*((i&15)+16*(j&15))+(k<16?0:1)]|=1<<(k<16?k:k-16);
  }
  let first=loadLength,last=0;
  for(let i=0;i<loadLength;i++)if(tab[i]!==paints[loadStart+i]){
   if(i<first)first=i;
   last=i+1;paints[loadStart+i]=tab[i];
  }
  this.first=loadStart+first;this.count=last-first;
  return last>first;
 }
}

// The clearance atlas is coarser than the narrow gap between the road
// and the first shoulder course. Resolve only that final aperture, in
// the current tyre frame. A lifted tyre lets the wet reflection return.
export const loadShader=`
fn loadedTread(p:vec3f)->f32{
 let cell=vec2u(vec2i(floor(p.xz*.25)))&vec2u(15u);
 let tile=cell.x+16u*cell.y;
 let words=cityFxPaint[${loadStart/4}u+(tile>>1u)];
 let pair=select(words.xy,words.zw,(tile&1u)!=0u);
 var bits=u32(pair.x)|(u32(pair.y)<<16u);
 var light=1.;
 while(bits!=0u){
  let k=firstTrailingBit(bits);
  bits&=bits-1u;
  let offset=${(loadStart+maskSize)/4}u+k*2u;
  let hub=cityFxPaint[offset];
  let d=p.xz-hub.xy;
  if(dot(d,d)>.37){continue;}
  let foot=cityFxPaint[offset+1u];
  let q=abs(vec2f(dot(d,hub.zw),dot(d,vec2f(-hub.w,hub.z))));
  let over=max(q-foot.xy,vec2f(0.));
  // The sidewall overhangs the flattened patch. Broaden the penumbra
  // across it, keeping the same 153 mm lift clearance and cell bounds.
  let gap=length(over*vec2f(.56,1.))+1.58*abs(foot.z-p.y);
  light=min(light,mix(.006,1.,smoothstep(.045,.242,gap)));
 }
 // The small contact strip closes the skylight directly underneath.
 // The shoulders give a broader, much weaker shadow along the tangent.
 // Both the contact and the skirt fall off as the tyre lifts or tips.
 var wheels=u32(pair.y)>>16u;
 while(wheels!=0u){
  let k=firstTrailingBit(wheels);
  wheels&=wheels-1u;
  let offset=${(loadStart+maskSize+8*capacity)/4}u+k*2u;
  let hub=cityFxPaint[offset];
  let d=p.xz-hub.xy;
  if(dot(d,d)>.1369){continue;}
  let foot=cityFxPaint[offset+1u];
  let q=abs(vec2f(dot(d,hub.zw),dot(d,vec2f(-hub.w,hub.z))));
  let over=max(q-foot.xy,vec2f(0.));
  let rise=abs(foot.z-p.y);
  let gap=length(over*vec2f(.46,1.))+1.37*rise;
  let seal=mix(.009,1.,smoothstep(.008,.062,gap));
  let skirt=mix(.404,1.,smoothstep(.004,.149,gap+.35*rise));
  light=min(light,seal*skirt);
 }
 return light;
}
`;
