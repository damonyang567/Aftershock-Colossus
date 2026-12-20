// The actor visitor stages a triangle normal before trails and contactInk
// read the same receipt. A missing triangle must never suppress the impact.
export const surfaceNormal=new WeakMap();

export const local=true,schema='bool',pointerEvents='none';
export const instances=16,vertexCount=30*6,bounds=[760,340,800];
export const buffers={obStrikeBurst:new Float32Array(instances*12)};
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};

// All accents share one depth-tested batch. The last quad draws the
// short-lived core over the ejecta. Scatter is locked to the receipt,
// even as the camera turns or a peer repeats a simulation step.
export const shader=`
var<storage,read> obStrikeBurst:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,@interpolate(flat) ink:vec4f,@interpolate(flat) shape:f32}

fn obStrikeHash(i:u32,seed:u32)->vec3f{
 var v=i+seed*37u;
 v=(v^(v>>16u))*0x7feb352du;
 v=(v^(v>>15u))*0x846ca68bu;
 v^=v>>16u;
 return vec3f(vec3u(v,v>>10u,v>>20u)&vec3u(1023u))*(1./1024.);
}

fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 o.at=camera.at-camera.forward;
 let b=obStrikeBurst[3u*i+1u];
 if(!isMainCamera||b.w<102.){return o;}
 let row=obStrikeBurst[3u*i];let c=obStrikeBurst[3u*i+2u];
 let code=u32(b.w);let event=code&255u;
 let head=event==103u||event==105u;
 // A Runner killed by the surrounding blast has no weapon event.
 let kill=event>=104u||event==0u;
 let fire=(code&256u)!=0u;let acid=(code&512u)!=0u;
 let blade=(code&1024u)!=0u;let fitted=(code&2048u)!=0u;
 let part=(v.vertexIndex/6u+1u)%30u;let j=v.vertexIndex%6u;
 let d=distance(camera.at,row.xyz);let t=row.w;
 if(d<.16||d>65.){return o;}
 let busy=(code&4096u)!=0u;let packed=(code&8192u)!=0u;
 let thin=busy||d>24.||camera.detail<.68;
 if(thin&&(part&1u)!=0u&&(part>1u||event!=121u)){return o;}
 // In the most crowded volleys, keep a mix of slow and fast pieces
 // in each fan and both waves of embers. Fitted suits already cull.
 if(packed&&!fitted&&part>=8u&&(part&3u)==0u){return o;}
 let mild=c.w<0.;
 let gain=select(1.,.23,mild);
 let seed=abs(c.w);
 let uv=vec2f(select(-1.,1.,j==1u||j==4u||j==5u),select(-1.,1.,j==2u||j==3u||j==5u));
 let close=smoothstep(.16,.84,d)*(1.-smoothstep(45.,65.,d));
 let pixel=min(.035,d*clamp(camera.fov,.35,1.5)/max(1.,camera.resolution.y));
 var pos=row.xyz;var size=.01;var wide=1.;
 var axis=camera.up;var motion=vec3f(0.);var shutter=0.;
 o.uv=uv;
 if(event==121u){
  // The rupture starts at the abdomen. The fitted cast already supplies
  // spores. Keep its pressure front and floor splash without double fog.
  if(part==0u){
   if(t>=.20||mild){return o;}
   let u=t/.20;
   if(busy){
    // Secondary ruptures read as tight puffs behind the leading wave.
    size=.48+.65*u;
    o.ink=vec4f(.38,1.43,.035,.75*(1.-u));
   }else{
    size=.48+.93*u*(2.-u);
    o.ink=vec4f(.31,1.2,.042,(1.-u)*.86);
    o.shape=5.+u;
   }
  }else if(part==1u){
   if(c.x<=0.||t<.109||t>=.61){return o;}
   let height=camera.at.y-pos.y+c.x;
   if(height<.1){return o;}
   let u=(t-.109)/.501;
   let rad=(.14+1.24*min(1.,u*3.13))*select(1.,select(.61,.5,packed),busy);
   let a=seed*2.4;let dir=vec3f(cos(a),0.,sin(a));
   o.at=pos+(dir*uv.x+vec3f(-dir.z,0.,dir.x)*uv.y)*rad+vec3f(0.,.014-c.x,0.);
   o.ink=vec4f(.27,1.,.028,close*smoothstep(.1,.52,height)*(1.-u)*select(.87,.48,mild));
   o.shape=6.+u;
   return o;
  }else{
   // The complete suit supplies its own cloud. Retain six glossy
   // projectiles so its splash still has a visible route to the floor.
   if(busy&&(part<=6u||part>18u)){return o;}
   if(fitted&&(part<=6u||(part&3u)!=0u)){return o;}
   let fog=part<=6u;
   let n=select(part,4u*part-1u,fog)-7u;
   let a=(seed+f32(n))*2.4;
   let dir=vec3f(cos(a),0.,sin(a));
   let rnd=obStrikeHash(part,u32(seed));
   let life=.38+.052*f32(n%8u);
   if(t>=life){return o;}
   let u=t/life;let f=1.-u*u;
   let speed=1.6+.59*f32(n%7u);
   let vy=.56*f32((n*5u+3u)%9u)-1.22;
   let flight=t+.022;
   let h=flight*(vy-5.*flight);
   let travel=dir*(speed*flight*(1.-.23*u));
   if(fog){
    pos+=travel*.68;pos.y+=.52*h;
    size=.19+.14*rnd.z+t*.62;
    o.ink=vec4f(mix(vec3f(.028,.17,.031),vec3f(.28,.88,.021),rnd.y),.57*f*(1.-u));
   }else{
    if(c.x>0.&&h< -c.x){
     // The lightest drops skip once at the same depth as the splash.
     let land=.1*(vy+sqrt(vy*vy+20.*c.x));
     let bounce=flight-land;
     if(bounce>.15){return o;}
     pos+=dir*(speed*(land+.21*bounce)*(1.-.23*land/life));
     pos.y+=.018-c.x+bounce*(.96-6.4*bounce);
     let shatter=1.-bounce/.15;
     size=max(pixel,.042)*shatter;wide=.61;
     o.ink=vec4f(.34,.83,.029,f*shatter);
     o.shape=1.;
    }else{
     pos+=travel;pos.y+=h;
     motion=dir*speed*(1.-.46*u);motion.y=vy-10.*flight;
     shutter=.008+.031*(1.-u)*(1.-u);
     size=max(pixel*2.,.031+.052*rnd.x)*(.33+.67*f);
     let bile=mix(vec3f(.038,.35,.011),vec3f(.64,1.26,.077),rnd.z);
     o.ink=vec4f(bile*select(1.,.61,mild),f);o.shape=1.;
    }
   }
  }
 }else if(event==124u){
  // When a whole crowd is crushed, keep the two opposing dust jets
  // and the central billow at each secondary strike.
  if(busy&&(part==4u||part>22u)){return o;}
  // A collapsing wall punches dust sideways along the floor. Heavy
  // fragments fall back through the billows while the fine silt lifts.
  let rnd=obStrikeHash(part,u32(seed));
  let a=(seed+f32(part))*2.39996;
  let dir=vec3f(cos(a),0.,sin(a));
  let power=c.y;
  let drop=select(.62*power,c.x,c.x>0.);
  if(part<=6u){
   let u=t/(.44+.24*rnd.x);
   if(u>=1.){return o;}
   let skirt=part>=2u;
   let spread=u*(2.-u);
   pos+=dir*power*(.22+spread*(.58+1.1*rnd.z))*select(.57,1.,skirt);
   pos.y+=select(.09+.25*u,-drop*.79+.28*u,skirt);
   size=select(power,min(1.,power),busy)*(.22+.1*rnd.y+.46*spread);
   wide=select(.87,.39+.19*u,skirt);
   let dust=mix(vec3f(.108,.087,.078),vec3f(.72,.57,.41),.23*rnd.y+select(0.,.62,skirt));
   o.ink=vec4f(dust,(1.-u*u)*select(.76,.69,skirt)*power);
   o.shape=7.;
  }else{
   let u=t/(.24+.36*rnd.z);
   if(u>=1.){return o;}
   let flight=t+.034;
   let vel=dir*(1.65+4.65*rnd.y)*power;
   let vy=4.13*rnd.x-1.08;
   let h=flight*(vy-7.3*flight);
   if(h< -drop){return o;}
   pos+=dir*.12+vel*(flight*(1.-.33*u));pos.y+=h;
   let turn=a+t*(8.+10.*rnd.y);
   axis=camera.up*cos(turn)+camera.right*sin(turn);
   size=max(pixel*1.6,.017+.042*rnd.x)*power*(1.-.39*u*u);
   wide=1.14+1.06*rnd.z;
   let stone=mix(vec3f(.046,.033,.031),vec3f(.62,.49,.33),rnd.z);
   o.ink=vec4f(stone,1.-u*u*u);o.shape=2.;
  }
 }else{
  let n=b.xyz;let incoming=select(c.xyz,-n,fire||(acid&&kill));
  let pop=event==105u;
  if(part==0u){
   let u=t/select(.068,select(.106,.15,pop),head);
   if(event==0u||mild||blade||u>=1.){return o;}
   // Keep the split-second silhouette readable even at grazing angles.
   pos+=.031*n;
   let a=seed*2.4;
   axis=cos(a)*camera.up+sin(a)*camera.right;
   size=select(.128,select(.32,.51,pop),head)*(.49+.51*u*(2.-u));
   let hot=select(vec3f(1.,.24,.052),vec3f(1.,.8,.44),head);
   o.ink=vec4f(select(hot,vec3f(.52,1.,.085),acid),(1.-u)*(1.-u)*select(.65,1.32,head));
   o.shape=4.+u;
  }else{
   // Keep a fast directional fan and the delayed coals beside the
   // fitted Runner's own smoke and radial sparks.
   if(fitted&&(part<=4u||(part>10u&&(part<18u||(part&1u)!=0u)))){return o;}
   if((!head&&!kill&&!fire&&part>11u)||(blade&&!fire&&part>8u)){return o;}
   let rnd=obStrikeHash(part,u32(seed));
   let angle=(seed+f32(part))*2.39996+.41*rnd.x;
   let tangent=cross(n,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.9));
   let side=tangent*inverseSqrt(max(.00001,dot(tangent,tangent)));
   let rim=side*cos(angle)+cross(n,side)*sin(angle);
   let force=select(select(1.,1.28,kill),select(1.32,1.86,pop),head);
   if(acid&&kill&&(part==3u||part==4u)&&dot(c.xyz,c.xyz)>.04){
    // Two viscous strands draw the eye from the wound to the rupture.
    // They pinch apart into drops as the pressure front opens.
    let u=t/.18;
    if(u>=1.){return o;}
    let f=1.-u*u;
    let gap=select(.24,.59,part==4u);
    pos+=c.xyz*(gap+.51*u)+rim*(.021+.23*u*u);
    motion=c.xyz*2.83+rim*(2.56*u);
    size=max(pixel*1.9,.042+.015*rnd.z)*(.3+.7*f);
    shutter=.108*(1.-u);
    o.ink=vec4f(.34,1.03,.024,f*select(1.,.58,mild));o.shape=1.;
   }else if(part<=4u){
    let u=t/select(.32,.46,kill||head||fire);
    if(u>=1.){return o;}
    let exitJet=head&&part>=3u;
    let f=t+.018;
    pos+=select(n,incoming,exitJet)*(.036+f*select(.78,2.48,exitJet));
    pos+=rim*(f*force*(.5+.54*rnd.x));
    pos.y+=f*select(.21-1.9*f,.83,fire);
    if(fire){pos+=c.xyz*min(.79,5.*t);}
    size=(.093+.4*t)*(.84+.41*rnd.z)*force;
    let red=mix(vec3f(.103,.001,.013),vec3f(.71,.012,.021),rnd.y);
    if(pop){
     size*=1.12;
     wide=1.31;
     axis=camera.right*cos(angle)+camera.up*sin(angle);
    }
    let plume=select(select(red,vec3f(.12,.51,.014),acid),mix(vec3f(.065,.038,.033),vec3f(.63,.091,.008),rnd.y),fire);
    o.ink=vec4f(plume,(1.-u)*(1.-u)*select(.52,.73,head||kill));
   }else if(fire){
    // First the fast clinker fan, then a second, slower lift of coals
    // out of the collapsing shoulders. No view-clock flicker or orbit.
    let loft=part>=17u;
    let flight=t-select(-.012,.062+.085*rnd.x,loft);
    let u=flight/(select(.24,.42,loft)+.12*rnd.y);
    if(u<0.||u>=1.){return o;}
    let speed=select(3.48,1.83,loft)*(1.+.89*rnd.y)*select(1.,1.21,kill);
    let vel=(.72*n+rim)*speed;
    pos+=vel*(flight*(1.-.46*u));
    motion=vel*(1.-.92*u);
    if(loft){
     let curl=angle+flight*7.;
     let gust=vec3f(sin(curl),0.,cos(curl));
     pos+=c.xyz*(.63+.37*rnd.z)+gust*.74*flight;
     pos.y+=flight*(1.76+1.38*flight);
     motion+=.74*gust+vec3f(gust.z,0.,-gust.x)*(5.18*flight);
     motion.y+=1.76+2.76*flight;
    }else{
     pos.y+=flight*(1.36-5.1*flight);
     motion.y+=1.36-10.2*flight;
    }
    size=max(1.65*pixel,.022+.023*rnd.z)*(1.-.39*u);
    shutter=select(.032,.015,loft)*(1.-u);
    let hot=mix(vec3f(1.85,.061,.005),vec3f(3.6,1.45,.25),(1.-u)*(.44+.56*rnd.x));
    o.ink=vec4f(hot,(1.-u*u)*gain);o.shape=3.;
   }else if(part<=17u||acid){
    let u=t/(select(.2,.34,head||kill)+rnd.x*select(.12,.16,kill||head));
    if(u>=1.){return o;}
    let outflow=head&&part%3u==0u;
    let dir=select(n,incoming,outflow);
    let vel=(dir*(.82+1.85*rnd.z)+rim*(1.26+2.14*rnd.x))*force;
    let flight=t+.016;
    pos+=vel*(flight*(1.-.27*u));
    pos.y+=flight*(.78-6.2*flight);
    motion=vel*(1.-.54*u);motion.y+=.78-12.4*flight;
    shutter=(.01+.018*(1.-u))*(1.-.57*u);
    size=max(1.46*pixel,(.013+.018*rnd.y)*select(1.,1.36,head))*(1.-.43*u)*select(1.,1.29,pop);
    let ruby=mix(vec3f(.21,.001,.008),vec3f(1.,.037,.04),rnd.z);
    let bile=mix(vec3f(.083,.38,.003),vec3f(.45,1.,.045),rnd.z);
    o.ink=vec4f(select(ruby,bile,acid),1.-u*u);o.shape=1.;
   }else{
    if(!head&&part>21u){return o;}
    let u=t/(.16+.22*rnd.x);
    if(u>=1.){return o;}
    let flight=t+.017;
    let vel=(n*(.68+rnd.y)+rim*(2.42+2.5*rnd.z))*force;
    pos+=vel*(flight*(1.-.38*u));
    pos.y+=flight*(1.2-6.8*flight);
    motion=vel*(1.-.76*u);motion.y+=1.2-13.6*flight;
    shutter=.021*(1.-u)*(1.-u);
    size=max(1.37*pixel,.012+.013*rnd.x);
    let ivory=mix(vec3f(.81,.26,.063),vec3f(1.8,1.55,.97),(1.-u)*rnd.y);
    o.ink=vec4f(ivory*select(.48,1.,head)*select(1.,.48,mild),1.-u*u);
    o.shape=2.;
   }
  }
 }
 if(packed&&part<=6u){size*=.76;}
 let depthZ=dot(pos-camera.at,camera.forward);
 if(depthZ<.12||o.ink.a<.012){return o;}
 // In a chain reaction, preserve each core and the ballistic paths.
 // Smaller drifting clouds keep the next target visible.
 if(o.shape<.5||o.shape>=7.){size*=select(.9,.68,busy);}
 if(shutter>0.){
  let projected=motion-camera.forward*dot(motion,camera.forward);
  let span=length(projected);
  axis=select(camera.up,projected/max(.0001,span),span>.0001);
  wide+=min(7.,shutter*span/size);
 }
 // Cap projected extent at the particle, not its origin. A droplet
 // passing the eye must not sweep a full-screen triangle across the gun.
 let limit=depthZ*clamp(camera.fov,.35,1.5);
 let radius=min(size,.25*limit);
 o.at=pos+cross(camera.forward,axis)*(uv.x*radius)+axis*(uv.y*min(radius*wide,.29*limit));
 o.ink.a*=close*smoothstep(.12,.46,depthZ);
 return o;
}
fn castShadow(c:VertexOutput)->bool{return false;}

fn fragment(c:VertexOutput)->vec4f{
 let p=c.uv;let r=dot(p,p);
 if(r>1.){discard;}
 let dye=c.ink.rgb;let a=c.ink.a;
 if(c.shape<.5||c.shape>=7.){
  // Broad rolls of vapour with a torn, sunlit leading edge. Keep the
  // middle translucent enough to track the next silhouette.
  let dust=c.shape>=7.;
  let fold=sin(7.*p.x+3.*p.y)*cos(8.*p.y-2.1*p.x);
  let q=r*(1.+.31*fold);
  let fade=1.-smoothstep(.02,.97,q);
  let alpha=fade*(1.-r)*(.86+.14*fold)*a;
  let rim=smoothstep(.06,.54,q)*max(0.,p.y+.35);
  let color=dye*(.79+.37*p.y+.22*fold+rim*select(.58,1.2,dust));
  return vec4f(color*alpha,alpha);
 }
 if(c.shape<1.5){
  // One wet bead with a pinched tail. A dark meniscus holds the colour
  // against a bright deck. The glint tracks the rounded leading end.
  let q=vec2f(p.x*(1.67-.85*p.y),p.y);
  let shell=dot(q,q);
  let alpha=(1.-smoothstep(.53,1.,shell))*a;
  let edge=smoothstep(.19,.86,shell);
  let h=p-vec2f(-.19,.45);
  let glint=max(0.,1.-21.*dot(h,h));
  let wet=dye*(1.06-.78*edge+.22*p.y)+vec3f(.91,.86,.61)*glint*glint;
  return vec4f(wet*alpha,alpha);
 }
 if(c.shape<2.5){
  let cut=max(abs(p.x+.19*p.y)+.45*abs(p.y),abs(p.y-.23*p.x));
  let alpha=a*(1.-smoothstep(.65,.96,cut));
  let plane=select(select(.33,.73,p.y> -.34-.21*p.x),1.29,p.x<.25*p.y-.06);
  return vec4f(dye*plane*alpha,alpha);
 }
 if(c.shape<3.5){
  let hot=max(0.,1.-r*(2.1-.92*p.y));
  let coal=hot*hot;
  let halo=(1.-r)*(1.-r);
  return vec4f((dye*(coal+.14*halo)+vec3f(.77,.42,.16)*coal*coal+vec3f(.71,.035,.001)*halo)*a,.45*a*halo);
 }
 let u=fract(c.shape);let radius=sqrt(r);
 if(c.shape<5.){
  // Broken ivory crown. Narrow spokes and a torn rim surround a
  // bright centre that clears first. No polar singularity at the hit.
  let q=abs(p);
  let along=max(q.x,q.y);
  let ray=min(min(q.x,q.y),.73*abs(q.x-q.y));
  let split=(1.-smoothstep(.016,.089,ray))*(1.-along);
  let seam=radius+.09*sin(13.*p.y+5.*p.x)*sin(11.*p.x);
  let rim=1.-smoothstep(.008,.076,abs(seam-.44-.32*u));
  let core=max(0.,1.-r*9.);
  let flash=(.41*rim+1.62*core*core+1.11*split)*(1.-r);
  return vec4f((dye*flash+vec3f(1.,.89,.75)*core)*a,0.);
 }
 // A torn membrane opens out from the torso. A few heavier tongues
 // and detached beads reach the floor first, then evaporate in place.
 let lobe=sin(7.*p.x+2.4*p.y)+cos(8.*p.y-3.7*p.x);
 let fold=sin(15.*p.x-5.1*p.y)*cos(14.*p.y+3.8*p.x);
 let edge=radius*(1.+.18*lobe+.15*fold);
 if(c.shape<6.){
  let skin=1.-smoothstep(.015,.14,abs(edge-.41-.33*u));
  let core=max(0.,1.-r*3.);
  let gel=(.39*core+.95*skin)*(.71+.24*lobe)*(1.-r);
  return vec4f((dye*gel+vec3f(.41,.57,.04)*core*core)*a,.34*a*gel);
 }
 // Feather the outer lobes into scattered drops, not a circular marker.
 let field=edge+.096*fold+.27*u;
 let pool=1.-smoothstep(.36,.48,field);
 let lip=1.-smoothstep(.018,.084,abs(field-.4));
 let cell=p*vec2f(3.7,4.1)+vec2f(.31*lobe,.25*fold);
 let bead=fract(cell)-.5;
 let spatter=(1.-smoothstep(.012,.057,dot(bead,bead)))*smoothstep(-.15,.71,fold);
 let wet=max(.69*pool+.3*lip,spatter)*(1.-r)*a;
 return vec4f(dye*(.87+.31*lip+.22*fold)*wet,wet*.83);
}
`;
