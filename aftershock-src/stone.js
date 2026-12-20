// Wear belongs to the original wall. Two spans that meet half-way
// along a flat return must never acquire opposing bevels there, even
// if one later comes away. Only the upload copy gets this information.
// Keep the four vertical edges in x-low, x-high order on each z plane.
export function masonryJoints(stock){
 const sides=[new Map(),new Map()],rows=[],formed=new Map(),laps=[];
 for(const [id,src] of stock){
  if(id>=999999)continue;
  for(let i=0;i<src.length;i+=4){
   const w=src[i+3];
   if(w!==7&&w!==25&&w!==26)continue;
   const y=src[i+1];
   if(y<1073741824||(y>>>16)-(y&65535)<9)continue;
   const x=src[i],z=src[i+2];
   const r={x,y,z,flat:0,inset:0,back:0,lap:0};
   rows.push(r);
   for(let axis=0;axis<2;axis++){
    const plane=(axis?z:x)&65535,side=sides[axis];
    let list=side.get(plane);
    if(!list)side.set(plane,list=[]);
    list.push(r);
   }
  }
 }
 for(const a of rows)for(let axis=0;axis<2;axis++){
  const neighbours=sides[axis].get((axis?a.z:a.x)>>>16);
  if(!neighbours)continue;
  const far=axis?4:2,span=axis?a.x:a.z;
  const lo=span&65535,hi=span>>>16;
  for(const b of neighbours){
   const edge=axis?b.x:b.z,l=edge&65535,h=edge>>>16;
   if(l>=hi||lo>=h||(a.y&65535)>=(b.y>>>16)||(b.y&65535)>=(a.y>>>16))continue;
   // A projecting return sees the wall behind it over nearly
   // half its hemisphere. Keep the direction of the actual donor
   // for short returns which the 75 cm light grid cannot resolve.
   const tall=Math.min(a.y>>>16,b.y>>>16)-Math.max(a.y&65535,b.y&65535);
   if(tall>=9)for(let end=0;end<=1;end++){
    const reach=end?hi-h:l-lo;
    if(!reach){laps.push([a,b,2-2*axis+end]);}
    else if(Math.abs(reach)<=24){
     const receiver=reach>0?a:b;
     receiver.back|=1<<(4*axis+(reach>0?2:0)+end);
    }
   }
   // A face continuing on the same plane has no edge at all.
   // At a T junction only the shorter side ends in a re-entrant.
   if(lo===l){a.flat|=far;b.flat|=1;}
   else if(lo>l){a.inset|=far;}else{b.inset|=1;}
   const high=axis?2:4;
   if(hi===h){a.flat|=8;b.flat|=high;}
   else if(hi<h){a.inset|=8;}else{b.inset|=high;}
  }
 }
 // Carry the same facing onto a shallow, flush outer cap.
 for(const [a,b,side] of laps){
  const span=side<2?'z':'x',bit=1<<(2*side);
  if((b[span]>>>16)-(b[span]&65535)<=18)b.lap|=a.back&(bit<<1);
  if((a[span]>>>16)-(a[span]&65535)<=18)a.lap|=b.back&bit;
 }
 for(const a of rows){
  const back=a.back|a.lap;
  // Only a single known backing plane may contribute. Complex
  // intersections and re-entrant edges keep their full joint code.
  const receive=back&&!(a.inset&~a.flat)&&(!(back&15)||!(back>>4));
  if(!(a.flat|a.inset)&&!receive)continue;
  // 3^4 fits in seven bits. The normal cut encoding in writeRun
  // always has at least one of its four low face bits set.
  let code=0;
  for(let bit=8;bit;bit>>=1)code=3*code+(a.flat&bit?1:a.inset&bit?2:0);
  // writeRun stores pressure in five bits, or soot plus its flag.
  // Pressure bit 5 with that flag clear is therefore unassigned.
  // Preserve the low four bits as nonzero, distinct from pure joins.
  const contact=512|(a.flat<<4)|(back>15?256|(back>>4):back);
  a.tag=128|((receive?contact:code<<4)<<21);
  const key=(a.x&65535)|(a.z<<16);
  let list=formed.get(key);
  if(!list)formed.set(key,list=[]);
  list.push(a);
 }
 return src=>{
  let out=src;
  for(let i=0;i<src.length;i+=4){
   const w=src[i+3],m=w&0xffe000ff;
   if(m!==7&&m!==25&&m!==26)continue;
   const list=formed.get((src[i]&65535)|(src[i+2]<<16));
   if(!list)continue;
   for(const a of list)if(a.x===src[i]&&a.y===src[i+1]&&a.z===src[i+2]){
    if(out===src)out=src.slice();
    out[i+3]=w|a.tag;break;
   }
  }
  return out;
 };
}

// Every look of a block, standing or moving, reads a row of a span table
// and shares these helpers.
export const stoneTools=`
fn stoneWear(key:u32,w:u32,id:u32)->u32{
 let axis=key&3u;let m=(key>>2u)&127u;
 var marks=(w>>21u)|(id<<13u)|select(0u,2048u,id>0u);
 let cloth=clothTag(w);
 if(cloth!=0u){
  // Keep awning direction and upright hems out of the damage bits.
  let part=select(select(4u,cloth,cloth<3u),3u,cloth==29u);
  return (marks&~2047u)|(part<<28u);
 }
 if((w&128u)==0u){return marks;}
 if(castLayer(w)){return marks&~2047u;}
 if(m==7u||m==25u||m==26u){
  let tag=marks&2047u;
  if((tag&1536u)==512u&&(tag&15u)!=0u){
   marks&=~2047u;
   if(axis==1u){return marks;}
   let side=(key>>9u)&1u;
   let flat=(tag>>4u)>>select(2u*side,side,axis==0u);
   let clipped=(flat&1u)|((flat>>select(0u,1u,axis==0u))&2u);
   let facing=(tag>>(2u*side))&3u;
   if(facing==0u||axis!=((tag>>7u)&2u)){return marks|(clipped<<28u);}
   // Both ends cannot be flat and inward at once. Reserve that
   // combination for the undamaged wall's per-face light direction.
   return marks|0xf0000000u|(facing<<2u)|clipped;
  }
  if((tag&15u)==0u){
   marks&=~2047u;
   if(axis==1u){return marks;}
   let code=tag>>4u;
   let low=select(code,select(code/9u,code/3u,axis==0u),(key&512u)!=0u);
   let high=select(low/3u,low/9u,axis==0u);
   let join=vec2u(low,high)%3u;
   // 28/29 suppress the roll on flat joins, just as on a cut end.
   // 30/31 turn it inward on a wall butting a deeper pier.
   let state=select(vec2u(0u),vec2u(1u,2u),join==vec2u(1u))|
             select(vec2u(0u),vec2u(4u,8u),join==vec2u(2u));
   return marks|((state.x|state.y)<<28u);
  }
  let wear=select(((tag>>4u)&31u)<<6u,(tag>>4u)&63u,(tag&1024u)!=0u);
  marks=(marks&~2047u)|wear;
  let side=axis+((key>>9u)&1u);
  if(axis!=1u){
   if(((tag>>side)&1u)!=0u){marks|=67108864u;}
   // The other pair of planes bounds the face horizontally. A cut
   // there must not become a worn corner on the surviving skin.
   marks|=(select(tag,tag>>2u,axis==0u)&3u)<<28u;
  }
 }else if(m==15u){
  marks=(marks&~2047u)|select(0u,4u,(marks&1024u)!=0u);
 }else{marks|=4096u;}
 return marks;
}
fn stoneSpan(axis:u32,words:vec3u,mat:u32)->vec4f{
 let ends=gridEnds(words);let lo=ends[0];let hi=ends[1];
 if(axis==1u&&mat>=76u){return vec4f(lo.x,hi.x,lo.z,hi.z);}
 return vec4f(select(lo.x,lo.z,axis==0u),select(hi.x,hi.z,axis==0u),lo.y,hi.y);
}
// The plain look of a block, in a mirror, a pool or a distant pane.
fn stoneImage(at:vec3f,nx:vec3f,base:vec3f,key:u32,entry:vec4u,id:u32)->vec4f{
 return vec4f(aerial(stonePaint(at,nx,base,key,entry,id,plainLight(nx,sunlit(at,nx))),at),1.);
}
// The same before the air lies over it, in a light that is worked out. It is
// the first look of the street too (facade.js), where each of the two has a
// program of its own: the towers' paint is five times as long as the rest.
fn stonePaint(at:vec3f,nx:vec3f,base:vec3f,key:u32,entry:vec4u,id:u32,light:vec3f)->vec3f{
 if(((key>>2u)&127u)>=64u){return towerPaint(at,nx,key,entry,light);}
 return stockPaint(at,base,key,entry,id,light);
}
fn stockPaint(at:vec3f,base:vec3f,key:u32,entry:vec4u,id:u32,light:vec3f)->vec3f{
 return stockRadiance(at,base,barMetal(base,(key>>2u)&127u,entry),stoneWear(key,entry.w,id),light);
}
fn towerPaint(at:vec3f,nx:vec3f,key:u32,entry:vec4u,light:vec3f)->vec3f{
 let axis=key&3u;let m=(key>>2u)&127u;
 return highriseFrom(at,axis,m,nx,stoneSpan(axis,entry.xyz,m),light,camera.at)*select(1.,.73,at.y<.3);
}
`;
// The standing blocks and the moving arena, as the shadows and a portal
// draw them. The eye and the mirrors have a list of what they see of the
// same rows (coverage.js, cityFaces.js). The stationary program has no pose, no clock
// and no eye but its own view's. A picture of depth alone therefore
// keeps the standing city as it was drawn, and draws what moves over
// it. A cut retires the original draw before the new pieces enter the
// arena, including across replay and reset. 'trims' are the spans too
// thin for a mirror, a distant shadow or the cube of the street: no
// such view has them.
export function masonry(stock="fixed"){
 // Standing stock never has a pose. Its world point and material point
 // are the same even on a shaped body panel.
 const fixed=stock!=="moving",broad=stock!=="trims";
 const table=fixed?"cityFxSolids":"cityFxLoose";
 const base=fixed?"c.at":"c.base";
 const image=`stoneImage(c.at,c.nx,${base},c.key,${table}[c.key>>10u],${fixed?"0u":`(${table}[c.key>>10u].w>>8u)&8191u`})`;
 return `
struct VertexOutput{at:vec3f,nx:vec3f,${fixed?"":"base:vec3f,"}@interpolate(flat) key:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 let i=u32(slab_start(k))+index/3u;
 var o:VertexOutput;
 ${fixed?"if(shipAboard[0]!=0u){o.at=camera.at-camera.forward;return o;}":""}
 // An edit may retire an entire draw while the preceding display
 // is still in flight. A vacant slot has no surface in any view.
 let entry=${table}[i]${fixed?"&vec4u(0xffffffffu,0xffffffffu,0xffffffffu,0xffe000ffu)":""};
 if(entry.w==0u${broad?"||underFoot(entry,camera.at.y)":""}){o.at=toWorld(vec3f(0.),k);return o;}
 let j=v.vertexIndex%4u;
 ${!fixed?"":`// In the straight-up clearance view the four sides of an ordinary
 // stationary box are edge-on. Only its underside can cover a texel.
 // Keep pressed, tagged and moving shapes on the full corner path.
 if(camera.fov==0.&&camera.forward.y>.999999&&cityFxSun.x>0.&&(entry.w&0xffe00080u)==0u){
  o.at=camera.at-camera.forward;
  if(index%3u!=1u){return o;}
  let ends=gridEnds(entry.xyz);let lo=ends[0];let hi=ends[1];
  let stock=entry.w&127u;
  if(!abovePavement(stock,lo.y)){return o;}
  let high=vec2u(j&2u,j&1u)!=vec2u(0u);
  var point=select(lo.xz,hi.xz,high);
  // The bearing of a 4 cm chair leg can lie entirely between 5.8 cm
  // cells. Give only the contact measurement a minimum width. Never
  // widen the visible leg, its sun silhouette or its collision box.
  if(stock==8u&&abs(lo.y-.15)<.001){
   let rim=.5*max(vec2f(0.),vec2f(.078)-(hi.xz-lo.xz));
   point+=select(-rim,rim,high);
  }
  o.at=vec3f(point.x,lo.y,point.y);o.key=(stock<<2u)|1u;
  return o;
 }
 `}let c=${fixed?"standingFace":"solidFace"}(entry,(index%3u)*6u+select(j,5u,j==3u));
 o.at=c.at;o.nx=c.n;
 // One flat key identifies this exact surface. Every viewer uses the
 // same immutable span table throughout this frame. Only a winning
 // fragment needs to load the span and reconstruct its trim.
 o.key=(i<<10u)|(c.mat<<2u)|c.axis;
 if((entry.w&128u)!=0u&&(c.mat==7u||c.mat==25u||c.mat==26u)&&c.axis!=1u){
  let high=c.local[c.axis]>gridEnds(entry.xyz)[1][c.axis]-.0001;
  o.key|=select(0u,512u,high);
 }
 ${fixed?"":"o.base=c.local;"}
 return o;
}
fn clearance(c:VertexOutput)->bool{
 return abovePavement((c.key>>2u)&127u,c.at.y);
}
${broad?`
fn throughFold(c:VertexOutput)->vec4f{
 if(!beyondFold(c.at)){discard;}
 return ${image};
}
`:""}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
}
