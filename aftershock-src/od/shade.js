// The sun atlas is fixed in ship space. The projected texels are 16.7 x
// 20.8 cm. Open glass, transient spray and moving props must not leave a
// permanent black shadow on the deck after the water (or a vehicle) moves.
function staticSurface(word){
 const tag=(word>>>16)&31, material=word>>>21;
 return (tag===0||tag===3||tag===20||tag===30)&&material!==1&&material!==3&&material!==5&&material!==7;
}

// A small ship-space occupancy grid is needed only while baking the vertex
// ambient term. Packing the vertical axis makes the entire scratchpad 1.6 MB.
// Samples cover the full hull, including the machinery spaces below sea level.
function contact(tris,words,count,visibility){
 const slab=128*640;
 const cells=new Uint32Array(slab*5);
 const scale=1.6;
 visibility.fill(255,0,count*3);
 for(let j=0;j<count*12;j+=12){
  if(!staticSurface(words[j+3]))continue;
  let x=tris[j]*scale+64.5,y=tris[j+1]*scale+32.5,z=tris[j+2]*scale+320.5;
  let a=(tris[j+4]-tris[j])*scale,b=(tris[j+5]-tris[j+1])*scale,c=(tris[j+6]-tris[j+2])*scale;
  let d=(tris[j+8]-tris[j])*scale,e=(tris[j+9]-tris[j+1])*scale,f=(tris[j+10]-tris[j+2])*scale;
  const ab=Math.max(Math.abs(a),Math.abs(b),Math.abs(c));
  const ac=Math.max(Math.abs(d),Math.abs(e),Math.abs(f));
  const bc=Math.max(Math.abs(d-a),Math.abs(e-b),Math.abs(f-c));
  const longest=Math.max(ab,ac,bc);
  // Small fillets, rails and cushions are represented by their centres.
  if(longest<.9){
   const h=(y+(b+e)/3)|0;
   cells[((x+(a+d)/3)|0)+128*((z+(c+f)/3)|0)+(h>>5)*slab]|=1<<(h&31);
  }else{
   // Sample the long edge and span toward the other edge. The inner loop
   // naturally shrinks on narrow trims instead of painting a solid AABB.
   // Always run the inner loop across the shortest edge. This matters for
   // skinny triangles like the 125-m handrails and fine teak seams.
   if(ab<bc&&ab<=ac){
    x+=d;y+=e;z+=f;a-=d;b-=e;c-=f;d=-d;e=-e;f=-f;
   }else if(ac<bc){
    x+=a;y+=b;z+=c;d-=a;e-=b;f-=c;a=-a;b=-b;c=-c;
   }
   const steps=Math.ceil(longest);
   const spans=Math.ceil(Math.min(ab,ac,bc));
   for(let k=0;k<=steps;k++){
    const w=k/steps, n=Math.ceil(w*spans);
    let X=x+w*a,Y=y+w*b,Z=z+w*c;
    const u=w/Math.max(1,n), sx=(d-a)*u,sy=(e-b)*u,sz=(f-c)*u;
    for(let l=0;l<=n;l++,X+=sx,Y+=sy,Z+=sz){
     const h=Y|0;
     cells[(X|0)+128*(Z|0)+(h>>5)*slab]|=1<<(h&31);
    }
   }
  }
 }
 // Most of the vertices in a seat, rail or fitting share just a few cells.
 // Cache the local result across triangles, using the full voxel address
 // as a tag. Collisions only cause a sample to be recomputed.
 const recent=new Uint32Array(1024);
 // Eight neighbours in the surface plane are normal for an exposed wall
 // or flat deck. Additional coverage in the two flanking layers darkens
 // furniture feet, internal corners, pipe junctions and undersides.
 for(let j=0;j<count*12;j+=12){
  if(!staticSurface(words[j+3]))continue;
  for(let i=j;i<j+12;i+=4){
   const x=(tris[i]*scale+64.5)|0,y=(tris[i+1]*scale+32.5)|0,z=(tris[i+2]*scale+320.5)|0;
   const col=x+128*z;
   const key=col+y*slab,slot=Math.imul(key,0x9e3779b1)>>>22;
   const prior=recent[slot];
   if(prior&&(prior&0xffffff)===key){visibility[i>>2]=prior>>>24;continue;}
   const q=col+(y>>5)*slab;
   const bit=1<<(y&31);
   let n=0;
   if((y&31)!==0&&(y&31)!==31){
    const mask=bit|(bit<<1)|(bit>>>1);
    for(let off=q-128;off<=q+128;off+=128){
     const a=cells[off-1]&mask,b=cells[off]&mask,c=cells[off+1]&mask;
     n+=((a>>>(y-1))&1)+((a>>>y)&1)+((a>>>(y+1))&1)
       +((b>>>(y-1))&1)+((b>>>y)&1)+((b>>>(y+1))&1)
       +((c>>>(y-1))&1)+((c>>>y)&1)+((c>>>(y+1))&1);
    }
   }else{
    for(let k=y-1;k<=y+1;k++){
     const h=col+(k>>5)*slab;
     for(let off=h-128;off<=h+128;off+=128){
      n+=((cells[off-1]>>>k)&1)+((cells[off]>>>k)&1)+((cells[off+1]>>>k)&1);
     }
    }
   }
   const value=255-Math.min(107,Math.max(0,n-8)*7);
   visibility[i>>2]=value;
   recent[slot]=(value<<24)|key;
  }
 }
 return new Uint8Array(cells.buffer,0,768*2048);
}
// Project geometry within 1.55 m of each finished floor straight down,
// with less occlusion from surfaces further above the receiver. A nearby
// chair leg has a small dense contact patch; the cushion floats above a
// broad softer patch. Glass, moving furniture and riders never enter this.
function floorBake(tris,words,count,field,horizontal){
 const contacts=new Uint8Array(field.length);
 for(let j=0;j<count*12;j+=12){
  if(!staticSurface(words[j+3]))continue;
  const h=tris[j+1],b=tris[j+5],c=tris[j+9];
  const lo=Math.min(h,b,c),hi=Math.max(h,b,c);
  const z=(tris[j+2]+tris[j+6]+tris[j+10])/3;
  const x=(tris[j]+tris[j+4]+tris[j+8])/3;
  let level=44,row=608,scale=5,ox=620;
  if(hi>44.065&&lo<46.27&&z> -75&&z<177){
   scale=8;ox=240;
   // The raised pool bar occupies the same footprint as the base of its
   // stairs. Its furniture must land on the island, not on the lido below.
   if(x> -22.75&&x< -10.53&&z>7.32&&z<33.38)level=44.72;
   if(hi<=level+.065||lo>=level+1.55)continue;
  }
  else if(hi>34.065&&lo<35.55&&z> -131&&z< -73){level=34;row=659;}
  else if(hi>37.065&&lo<38.55&&z> -67&&z< -29){level=37;row=635;}
  else if(hi>16.065&&lo<17.55&&z> -25&&z<25&&x< -5){level=16;row=621;}
  else if(hi> -3.935&&lo< -2.45&&z> -86&&z< -49&&x>3){level=-4;row=926;}
  else if(hi>24.065&&lo<25.55&&z> -30&&z<36){level=24;row=902;}
  else if(hi> -4.935&&lo< -3.45&&z>26&&z<77){level=-5;row=958;}
  else if(hi>5.065&&lo<6.55&&z>40&&z<87){level=5;row=1149;}
  else if(hi>29.065&&lo<30.55&&z> -145&&z< -113){level=29;row=2315;}
  else if(hi>27.065&&lo<28.55&&z> -183&&z< -141){level=27;row=2671;}
  else if(hi>.715&&lo<2.2&&z>98&&z<123){level=.65;row=1677;scale=3;}
  else continue;
  // Skip bulkhead triangles crossing several contiguous floors. Floor
  // contacts from a tall vertical panel are supplied by its skirting.
  if(hi-lo>5.9||lo<level-1.45)continue;
  const a=(tris[j]*scale+ox+.5),d=(tris[j+2]*scale+row+.5);
  const e=tris[j+4]*scale+ox+.5,f=tris[j+6]*scale+row+.5;
  const g=tris[j+8]*scale+ox+.5,k=tris[j+10]*scale+row+.5;
  const minX=Math.min(a,e,g)|0,maxX=Math.max(a,e,g)|0;
  const minZ=Math.min(d,f,k)|0,maxZ=Math.max(d,f,k)|0;
  if(minX<(scale===8?2:482)||maxX>(scale===8?478:765)||minZ<2||maxZ>2045)continue;
  const strength=Math.max(0,Math.min(255,268-145*Math.max(lo-level,.08)));
  // A conservative sub-texel footprint keeps rails and thin table legs
  // connected to the floor. Broad slanted surfaces use exact coverage.
  if((maxX-minX)*(maxZ-minZ)<=10){
   for(let r=minZ;r<=maxZ;r++)for(let p=r*768+minX;p<=r*768+maxX;p++)
    if(contacts[p]<strength)contacts[p]=strength;
  }else{
   const u=e-a,v=f-d,r=g-a,t=k-d,den=u*t-v*r;
   if(Math.abs(den)<.0001)continue;
   const ia=t/den,ib=-v/den;
   for(let m=minZ;m<=maxZ;m++){
    let c1=((minX+.5-a)*t-(m+.5-d)*r)/den,c2=((m+.5-d)*u-(minX+.5-a)*v)/den;
    for(let p=m*768+minX;p<=m*768+maxX;p++,c1+=ia,c2+=ib)
     if(c1>=0&&c2>=0&&c1+c2<=1&&contacts[p]<strength)contacts[p]=strength;
   }
  }
 }
 // Reuse the voxel grid as a horizontal blur scratchpad. No additional
 // allocation, and only a single pass touches the full-size depth words.
 const depths=new Uint32Array(field.buffer,field.byteOffset,field.length);
 const len=depths.length;
 horizontal[0]=0;horizontal[1]=0;horizontal[len-2]=0;horizontal[len-1]=0;
 for(let i=2;i<len-2;i++){
  horizontal[i]=(contacts[i-2]+4*contacts[i-1]+6*contacts[i]+4*contacts[i+1]+contacts[i+2]+8)>>4;
 }
 for(let i=0;i<1536;i++)depths[i]=(depths[i]&0xfffff000)|contacts[i];
 for(let i=1536;i<len-1536;i++){
  const v=(horizontal[i-1536]+4*horizontal[i-768]+6*horizontal[i]+4*horizontal[i+768]+horizontal[i+1536]+8)>>4;
  depths[i]=(depths[i]&0xfffff000)|v;
 }
 for(let i=len-1536;i<len;i++)depths[i]=(depths[i]&0xfffff000)|contacts[i];
}
// Deck receiver at y=44. Its 36 samples per metre reveal the cutouts in
// the palm canopies, rails, stairs and mooring hardware. Store four 1-bit
// samples in each existing atlas word, with a separate address transform
// from both the full-height map and the soft floor-contact field.
function lidoBake(tris,words,count,field){
 const mask=new Uint32Array(field.buffer,field.byteOffset,field.length);
 for(let j=0;j<count*12;j+=12){
  const h=tris[j+1]-44,b=tris[j+5]-44,c=tris[j+9]-44;
  if(Math.max(h,b,c)<.043||!staticSurface(words[j+3]))continue;
  let y=(tris[j+2]+.46753*h)*36+1280;
  let v=(tris[j+6]+.46753*b)*36+1280;
  let t=(tris[j+10]+.46753*c)*36+1280;
  if(Math.max(y,v,t)<0||Math.min(y,v,t)>3071)continue;
  let x=(tris[j]-.75325*h)*36+1024;
  let u=(tris[j+4]-.75325*b)*36+1024;
  let r=(tris[j+8]-.75325*c)*36+1024;
  if(Math.max(x,u,r)<0||Math.min(x,u,r)>2047)continue;
  let H=h,B=b,C=c;
  if(y>v){let k=x;x=u;u=k;k=y;y=v;v=k;k=H;H=B;B=k;}
  if(v>t){let k=u;u=r;r=k;k=v;v=t;t=k;k=B;B=C;C=k;}
  if(y>v){let k=x;x=u;u=k;k=y;y=v;v=k;k=H;H=B;B=k;}
  const lo=Math.max(0,Math.ceil(y)),hi=Math.min(3071,Math.floor(t));
  if(lo>hi||t-y<.00001)continue;
  const a=1/(t-y),l=v===y?0:1/(v-y),m=t===v?0:1/(t-v);
  const cross=Math.min(h,b,c)<.043;
  for(let z=lo;z<=hi;z++){
   const g=(z-y)*a,k=z<v?(z-y)*l:(z-v)*m;
   let p=x+(r-x)*g,q=z<v?x+(u-x)*k:u+(r-u)*k;
   if(cross){
    const hp=H+(C-H)*g,hq=z<v?H+(B-H)*k:B+(C-B)*k;
    if(hp<.043&&hq<.043)continue;
    if(hp<.043)p+=(q-p)*(.043-hp)/(hq-hp);
    else if(hq<.043)q+=(p-q)*(.043-hq)/(hp-hq);
   }
   const start=Math.max(0,Math.ceil(Math.min(p,q)-.00001)),end=Math.min(2047,Math.floor(Math.max(p,q)+.00001));
   if(start>end)continue;
   const first=(z<<9)+(start>>2),last=(z<<9)+(end>>2);
   const left=(3840<<(start&3))&3840,right=(3840>>>(3-(end&3)))&3840;
   if(first===last)mask[first]|=left&right;
   else{
    mask[first]|=left;mask[last]|=right;
    for(let k=first+1;k<last;k++)mask[k]|=3840;
   }
  }
 }
}
export function sunlight(tris,count,field,visibility){
 const words=new Uint32Array(tris.buffer,tris.byteOffset,tris.length);
 field.fill(-100);
 for(let j=0;j<count*12;j+=12){
  if(!staticSurface(words[j+3]))continue;
  const h=tris[j+1],b=tris[j+5],c=tris[j+9];
  let x=(tris[j]-.75325*h)*6+520,y=(tris[j+2]+.46753*h)*4.8+910;
  let u=(tris[j+4]-.75325*b)*6+520,v=(tris[j+6]+.46753*b)*4.8+910;
  let r=(tris[j+8]-.75325*c)*6+520,t=(tris[j+10]+.46753*c)*4.8+910;
  const den=(u-x)*(t-y)-(v-y)*(r-x);
  if(Math.abs(den)<.0001)continue;
  // The screen-space depth plane allows the two trapezoids to be filled
  // one contiguous run at a time. No three-edge test inside the pixel loop.
  const ax=((b-h)*(t-y)-(c-h)*(v-y))/den;
  const az=((c-h)*(u-x)-(b-h)*(r-x))/den;
  const cx=x,cy=y;
  if(y>v){const i=x,k=y;x=u;y=v;u=i;v=k;}
  if(v>t){const i=u,k=v;u=r;v=t;r=i;t=k;}
  if(y>v){const i=x,k=y;x=u;y=v;u=i;v=k;}
  const left=Math.max(0,Math.ceil(y)),right=Math.min(2047,Math.floor(t));
  if(left>right||Math.ceil(Math.min(x,u,r))>Math.floor(Math.max(x,u,r)))continue;
  const long=(r-x)/(t-y),short0=v===y?0:(u-x)/(v-y),short1=t===v?0:(r-u)/(t-v);
  for(let z=left;z<=right;z++){
   const p=x+long*(z-y), q=z<v?x+short0*(z-y):u+short1*(z-v);
   const a=Math.max(0,Math.ceil(Math.min(p,q)-.00001)), d=Math.min(767,Math.floor(Math.max(p,q)+.00001));
   let depth=h+(a-cx)*ax+(z-cy)*az;
   const end=z*768+d;
   for(let k=z*768+a;k<=end;k++,depth+=ax)if(depth>field[k])field[k]=depth;
  }
 }
 if(visibility){
  const scratch=contact(tris,words,count,visibility);
  floorBake(tris,words,count,field,scratch);
  lidoBake(tris,words,count,field);
 }
}

// The low byte of each 32-bit sun height stores the independently projected
// floor contact map. The next four bits store independent lido shadows.
// Maximum height error at the mast is 31.3 mm, below the sun bias.
export const contactWGSL=`
fn odDeckSun(p:vec3f,n:vec3f,coarse:f32)->f32{
 // The deck is the only fine receiver. Furniture and raised areas retain
 // their own proper depth tests and never inherit a shadow beneath them.
 if(n.y<.92||abs(p.y-44.)>.025||abs(p.x)>28.2||p.z< -35.||p.z>49.){return coarse;}
 let d=distance(p,camera.at);
 if(d>26.){return coarse;}
 var local=p.xz-vec2f(.75325,-.46753)*(p.y-44.);
 if(p.x>13.03&&p.x<16.75&&p.z> -15.98&&p.z<21.8){
  // Project the wind at the height of the matching palm crown back onto
  // the sun deck. Fade to fixed shadows at the boarding rail and ladder.
  let fore=p.z< -7.72;
  let centre=select(select(18.1,5.24,p.z<11.4),select(-3.53,-12.20,fore),p.z<.86);
  let h=select(select(5.61,4.62,p.z<11.4),select(5.13,4.10,fore),p.z<.86);
  let crown=local+vec2f(.75325,-.46753)*h;
  let weight=smoothstep(13.03,13.64,p.x)*(1.-smoothstep(15.94,16.75,p.x))*
             (1.-smoothstep(2.36,3.66,abs(p.z-centre)))*smoothstep(.8,5.5,h);
  let gust=sin(camera.time*1.46+crown.y*.4+crown.x*.6);
  let flutter=sin(camera.time*2.09+crown.x*2.5+crown.y*.72);
  let sway=cos(camera.time*1.64+crown.x*.7+crown.y*.3);
  local-=weight*vec2f(.078*gust+.031*flutter,.033*sway);
 }
 let uv=local*36.+vec2f(1024.,1280.);
 let a=vec2u(uv);let f=fract(uv);
 let i=a.y*512u+(a.x>>2u);
 let j=a.y*512u+((a.x+1u)>>2u);
 let b=8u+(a.x&3u);let c=8u+((a.x+1u)&3u);
 let l=bitcast<u32>(odLightMap[i])>>b;
 let r=bitcast<u32>(odLightMap[j])>>c;
 let l2=bitcast<u32>(odLightMap[i+512u])>>b;
 let r2=bitcast<u32>(odLightMap[j+512u])>>c;
 let fine=mix(mix(f32(l&1u),f32(r&1u),f.x),mix(f32(l2&1u),f32(r2&1u),f.x),f.y);
 let nearFall=1.-smoothstep(8.,26.,d);
 let border=smoothstep(-35.,-33.,p.z)*(1.-smoothstep(47.,49.,p.z));
 return mix(coarse,fine,.86*nearFall*border);
}
fn odDeckContactTap(i:u32)->f32{
 return f32(bitcast<u32>(odLightMap[i])&255u);
}
fn odFloorContact(p:vec3f,n:vec3f)->f32{
 // Ground the lower edge of a bulkhead, planter or chair where it meets
 // the deck. A wall sees less sky near a corner than along its open face.
 let upright=abs(n.y)<.55;
 if(n.y<= -.55){return 1.;}
 let rangeY=select(.125,.24,upright);
 var uv=vec2f(0.);var floorY=44.;
 if(p.x> -21.56&&p.x< -11.72&&p.z>8.51&&p.z<32.19){floorY=44.72;}
 if(abs(p.y-floorY)<rangeY&&p.z> -75.&&p.z<177.&&abs(p.x)<29.){
  uv=p.xz*8.+vec2f(240.,608.);
 }else{
  let y=p.y;let z=p.z;
  var row=0.;
  if(abs(y-34.)<rangeY&&z> -131.&&z< -73.){floorY=34.;row=659.;}
  else if(abs(y-37.)<rangeY&&z> -67.&&z< -29.){floorY=37.;row=635.;}
  else if(abs(y-16.)<rangeY&&z> -25.&&z<25.&&p.x< -5.){floorY=16.;row=621.;}
  else if(abs(y+4.)<rangeY&&z> -86.&&z< -49.&&p.x>3.){floorY= -4.;row=926.;}
  else if(abs(y-24.)<rangeY&&z> -30.&&z<36.){floorY=24.;row=902.;}
  else if(abs(y+5.)<rangeY&&z>26.&&z<77.){floorY= -5.;row=958.;}
  else if(abs(y-5.)<rangeY&&z>40.&&z<87.){floorY=5.;row=1149.;}
  else if(abs(y-29.)<rangeY&&z> -145.&&z< -113.){floorY=29.;row=2315.;}
  else if(abs(y-27.)<rangeY&&z> -183.&&z< -141.){floorY=27.;row=2671.;}
  else if(abs(y-.65)<rangeY&&z>98.&&z<123.){floorY=.65;row=1677.;}
  else{return 1.;}
  uv=p.xz*select(5.,3.,floorY==.65)+vec2f(620.,row);
  if(uv.x<483.||uv.x>766.){return 1.;}
 }
 if(upright){
  let gap=p.y-floorY;
  let occlusion=(1.-smoothstep(.004,.24,gap))*smoothstep(-.035,-.004,gap);
  return 1.-.41*occlusion*(1.-n.y*n.y);
 }
 let a=vec2u(uv);let b=fract(uv);let i=a.y*768u+a.x;
 let weight=mix(mix(odDeckContactTap(i),odDeckContactTap(i+1u),b.x),
                mix(odDeckContactTap(i+768u),odDeckContactTap(i+769u),b.x),b.y);
 var cover=weight*(.54/255.);
 // The wave carries away this chaise. Its shallow grounding and projected
 // silhouette follow the same centre and heading used by the moving model.
 if(floorY==44.&&p.x>12.&&p.x<29.&&abs(p.z+10.5)<4.7){
  let age=odFrames[0].y;
  let hit=odFrames[45];
  let dz=clamp(hit.x,-14.,-7.)+10.5;
  let speed=clamp(hit.z,7.,11.8);
  let t=max(0.,age-.12-length(vec2f(1.75,dz))/speed);
  var centre=vec3f(14.75,44.4,-10.5);
  if(t>0.){centre=odTowed(centre,false,age);}
  let a= -.26-(.62+dz*.14)*min(t,2.6);
  let rel=p.xz-centre.xz;
  let close=abs(odPair(rel,a))-vec2f(.94,.337);
  let sun=abs(odPair(rel+vec2f(.75325,-.46753)*(centre.y-44.),a)+vec2f(.09,0.))-vec2f(1.17,.408);
  let dark=1.-smoothstep(-.085,.175,max(close.x,close.y));
  let castFootprint=1.-smoothstep(-.056,.071,max(sun.x,sun.y));
  cover=max(cover,(.37*dark+.39*castFootprint)*(1.-smoothstep(.04,.93,t)));
 }
 let airborne=odFrames[1].x==14.;
 if(floorY>=44.&&(airborne||abs(p.z-150.)<13.)){
  // Move the whole shadow in ship space as the pilot lifts off. Evaluate
  // only the projected footprint, accounting for yaw and the changing
  // penumbra. The small, fast blades blend into a disk at flying speed.
  let centre=select(vec3f(0.,44.,150.),odFrames[2].xyz,airborne);
  let height=centre.y-floorY;
  let axis=vec2f(.75325,-.46753);
  let rel=p.xz-centre.xz+axis*height;
  if(dot(rel,rel)<169.&&height> -.055&&height<62.){
   let yaw=select(0.,-odFrames[1].y,airborne);
   let a=odPair(rel,yaw);let light=odPair(axis,yaw);
   let q=a+1.88*light;
   let body=length(vec2f(q.x*.58,(q.y+.18)*.252));
   let boom=a+2.34*light;
   let arm=max(abs(boom.x+.09*(boom.y-5.7))-.41,abs(boom.y-5.72)-2.27);
   let tail=a+2.66*light;
   let fin=max(abs(tail.x+.42*(tail.y-8.58))-.81,abs(tail.y-8.58)-1.34);
   let wing=max(abs(tail.x)-1.89,abs(tail.y-5.61)-.39);
   let skid=max(abs(abs(a.x)-1.36)-.094,abs(a.y+.09)-2.34);
   let shade=min(min(body-1.,min(wing,arm)),fin);
   let blur=.0079*max(height,0.);
   let fade=(1.-smoothstep(24.,62.,height))/(1.+.017*max(height,0.));
   cover=max(cover,.63*fade*(1.-smoothstep(-.056-blur,.091+blur,shade)));
   cover=max(cover,.76*(1.-smoothstep(-.016-blur,.071+blur,skid))*(1.-smoothstep(.02,1.37,height)));
   let hub=a+4.14*light;
   let span=length(hub);
   if(airborne){
    cover=max(cover,.17*fade*(1.-smoothstep(6.37-blur,6.94+blur,span)));
   }else{
    let rotor=odPair(hub,-camera.time*.7);
    let angle=atan2(rotor.y,rotor.x+.000001)-.14;
    let fold=(fract(angle*.7957747+.5)-.5)*1.256637;
    let blade=max(abs(fold*span+.17*smoothstep(5.77,6.74,span))-.1725,abs(span-3.45)-3.29);
    cover=max(cover,.52*(1.-smoothstep(-.041,.127,blade)));
   }
  }
 }
 if(floorY==5.){
  // The coupe's contact moves and rotates with the wheelbase.
  let moving=odFrames[1].x==13.;
  let centre=select(vec2f(0.,61.),odFrames[2].xz,moving);
  let angle=select(0.,-odFrames[1].y,moving);
  let delta=abs(odPair(p.xz-centre,angle));
  let body=1.-smoothstep(-.19,.36,max(delta.x-.94,delta.y-2.16));
  let tyre=1.-smoothstep(.045,.29,length(delta-vec2f(.952,1.47)));
  cover=max(cover,.55*body+.29*tyre);
 }
 return 1.-cover*(1.-smoothstep(.038,.125,abs(p.y-floorY)));
}
`;
