import {state as s} from './state.js';

// Ship-local effects. The plume follows gravity and the wind, even when
// the deck itself has heeled hard over. An intact liner submits no quads.
export const local=true;
export const schema={count:'u32'};
export const pointerEvents='none';
export const vertexCount=6;
export const instances='odSmoke_count';
export const pipeline={topology:'triangle-strip',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}};
spawn({odSmoke:{count:0},at:[1,-8,69,15],size:[210,175,230]});
export function step(t,dt){
 const q=s.game===5?s.status?.ship:null;
 const live=q&&q.sink>2&&q.sink-(q.roll||0)*18.3+(q.pitch||0)*37.8<51;
 const count=live?98:0;
 if(t.odSmoke.count!==count)t.odSmoke.count=count;
}
export const shader=`
struct VertexOutput{at:vec3f,uv:vec2f,film:vec4f,detail:vec2f}
fn odSootRand(p:f32)->vec3f{
 var q=fract(vec3f(p)*vec3f(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.xxy+q.yzz)*q.zyx);
}
fn odSootNoise(p:vec2f)->f32{
 let j=floor(p);
 let f=fract(p);
 let t=f*f*(3.-2.*f);
 var a=fract(vec2f(j.x,j.x+1.)*.1031).xyxy;
 var b=fract(vec2f(j.y,j.y+1.)*.11969).xxyy;
 let k=a*(b+33.33)+b*(a+17.71);
 a+=k;b+=k;
 let w=fract((a+b)*a);
 return mix(mix(w.x,w.y,t.x),mix(w.z,w.w,t.x),t.y);
}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let st=plumeCorner(v.vertexIndex%6u)*select(1.,.89,i>62u);
 let now=camera.time;
 let sink=odFrames[3].w;
 let trim=odFrames[46].xy;
 let vertical=normalize(vec3f(trim.x,1.,-trim.y));
 let east=normalize(vec3f(1.,-trim.x,0.));
 let aft=cross(east,vertical);
 let drift=-.42*east-.90752*aft;
 let side=.90752*east-.42*aft;
 let source=vec3f(18.3,44.35,37.8);
 let depthAtFire=sink-trim.x*source.x+trim.y*source.z;
 let strength=smoothstep(2.,5.,sink)*(1.-smoothstep(41.,51.,depthAtFire));
 let heat=smoothstep(2.,3.5,sink)*(1.-smoothstep(42.,44.46,depthAtFire));
 var o:VertexOutput;
 o.uv=st;
 // The oldest wake fragments draw first. Every parcel has an immutable
 // birth index, so recirculating the oldest never jumps the remaining ones.
 if(i<52u){
  let thin=i>=34u;
  let n=select(34.,18.,thin);
  let speed=select(2.35,1.69,thin);
  let tick=now*speed;
  let order=select(33.,51.,thin)-f32(i);
  let id=floor(tick)-order+select(0.,237.,thin);
  let seed=odSootRand(id+715.4);
  let age=(order+fract(tick))/n;
  let parcel=smoothstep(0.,.039,age)*(1.-smoothstep(.62,1.,age));
  let revealed=1.-smoothstep(2.35,5.35,sink-age*5.5);
  let lift=age*(83.-30.*age);
  let down=age*(37.+70.*age);
  let bend=sin(12.*age+now*.41)*1.7+sin(19.*age-now*.53)*1.25;
  let breadth=3.23+age*21.7;
  let shear=(seed.x-.5)*breadth*select(.48,1.19,thin);
  let rise=(seed.y-.5)*breadth*.57;
  let c=source+vertical*(lift+rise+1.02)+drift*(down+bend*age)+side*(shear+bend*(.15+age));
  let r=breadth*select(.85,.52,thin)*(.80+.5*seed.z);
  let radius=vec2f(r,r*(.91+seed.x*.29));
  let rot=seed.x*6.283185+age*(seed.y-.5)*5.2;
  let sn=sin(rot);let cs=cos(rot);
  let uv=vec2f(cs*st.x-sn*st.y,sn*st.x+cs*st.y);
  let forwardDistance=dot(c-camera.at,camera.forward);
  let distanceToEye=length(camera.at-c);
  let distanceFade=smoothstep(.36,1.52,forwardDistance)*smoothstep(1.7,r*1.64+2.,distanceToEye);
  let amount=parcel*strength*(1.-revealed)*distanceFade*select(1.,.66,thin);
  let light=dot(camera.right*uv.x+camera.up*uv.y,vertical-.58*east+.24*aft);
  o.film=vec4f(age,seed.y,amount,min(-.1,-2.-light));
  if(amount<.002){o.at=camera.at-camera.forward;return o;}
  // The last fold spans about 41 cells per radius. Use one LOD across
  // the parcel, and cool the ember light once at the corners.
  let radiusPx=r*camera.resolution.y/max(.001,forwardDistance*camera.fov);
  o.detail=vec2f((1.-smoothstep(32.,150.,distanceToEye))*smoothstep(19.,42.,radiusPx),exp(-age*24.));
  o.at=c+camera.right*uv.x*radius.x+camera.up*uv.y*radius.y;
  return o;
 }
 if(i<62u){
  let q=f32(i)-52.;
  let seed=odSootRand(q+42.11);
  let t=now*(.74+.43*seed.x)+seed.z;
  let age=fract(t);
  let gust=.78+.21*sin(now*2.49)+.17*cos(now*4.32+.13*q);
  let h=(3.2+4.9*seed.z)*(1.-.37*age)*gust;
  let w=(1.06+1.57*seed.y)*(1.-.52*age);
  let origin=source+side*(seed.x-.5)*5.37+drift*((seed.y-.5)*3.32+age*.91);
  let c=vec3f(origin.x,44.03,origin.z)+vertical*(h*.43+age*age*.93);
  let flicker=.57+.21*sin(9.63*now+q)+.19*sin(13.1*now+q*3.67);
  let f=heat*flicker*smoothstep(.0,.14,age)*(1.-smoothstep(.54,1.,age))*smoothstep(.4,2.,distance(c,camera.at));
  let face=cross(vertical,camera.forward);
  let width=face*inverseSqrt(max(.0001,dot(face,face)));
  // A ribbon nearly coincident with the eye plane used to expand into
  // a very large wedge when a player walked through the seat of the fire.
  let up=vertical+drift*.24;
  let across=dot(camera.at-c,cross(width,up));
  let distanceFade=smoothstep(.26,1.84,abs(across));
  let activity=f*distanceFade;
  if(activity<.002){o.at=camera.at-camera.forward;return o;}
  let depth=dot(c-camera.at,camera.forward);
  o.detail.x=smoothstep(10.,22.,w*camera.resolution.y/max(.001,depth*camera.fov));
  o.at=c+width*st.x*w+up*st.y*h*.66;
  o.film=vec4f(age,seed.x,activity,1.);
  return o;
 }
 // A hot reflection and carbonised teak remain fixed on the floor.
 // If the underlying planks have been blown out, suppress the mark.
 if(i==62u){
  let pos=vec3f(source.x+st.x*5.4,44.016,source.z+st.y*5.4);
  var visibility=heat;
  let hits=u32(min(40.,odFrames[3].z));
  if(hits==40u){o.at=camera.at-camera.forward;return o;}
  for(var h=0u;h<hits;h++){
   let cut=odFrames[h+4u];
   let delta=cut.xyz-source;
   if(dot(delta,delta)<abs(cut.w)+56.+12.*sqrt(abs(cut.w))){visibility=0.;break;}
  }
  if(visibility<.002){o.at=camera.at-camera.forward;return o;}
  o.at=pos;
  o.film=vec4f(0.,0.,visibility,3.);
  return o;
 }
 // Sparks accelerate into the crosswind and cool as they rise. Their
 // streak follows instantaneous velocity, not the screen's vertical.
 let jolt=now*.357+f32(i)*.618034;
 let age=fract(jolt);
 let seed=odSootRand(f32(i)*11.43+floor(jolt)*.87);
 let loft=6.4+seed.y*13.2;
 let sway=sin(now*3.1+31.*seed.y)*age;
 let pos=source+side*((seed.x-.5)*(4.1+9.*age)+sway)+vertical*(.8+age*loft)+drift*(age*age*11.1+seed.z*2.4);
 let path=normalize(vertical*loft+drift*(22.2*age)+side*(seed.x-.5)*9.);
 let axis=cross(path,camera.forward);
 let edge=axis*inverseSqrt(max(.0001,dot(axis,axis)));
 let depthCue=dot(pos-camera.at,camera.forward);
 if(depthCue<.65||heat<.002){o.at=camera.at-camera.forward;return o;}
 let far=smoothstep(8.,98.,distance(pos,camera.at));
 let w=(.011+.018*seed.x)*(.85+.44*age)*(1.+3.94*far);
 o.at=pos+path*st.y*(.098+.28*seed.z)*(.67+1.08*far)+edge*st.x*w;
 o.film=vec4f(age,seed.z,heat*smoothstep(.65,1.65,depthCue)*smoothstep(.0,.13,age)*(1.-smoothstep(.46,.99,age)),2.);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let q=c.uv;
 let r2=dot(q,q);
 let amount=c.film.z;
 if(r2>=1.||amount<.002){discard;}
 let age=c.film.x;
 let seed=c.film.y;
 if(c.film.w>2.5){
  let t=camera.time;
  let plank=c.at.xz;
  let turn=mat2x2f(vec2f(.851,.525),vec2f(-.525,.851));
  let warp=odSootNoise(turn*q*7.17);
  let grain=odSootNoise(plank*vec2f(13.4,1.34)+vec2f(warp*.82,warp*2.6));
  let charred=odSootNoise(q*8.26+vec2f(grain*.24+warp*1.56,-warp*.97));
  let fog=odSootNoise(turn*q*18.55+vec2f(charred,grain)*1.67);
  let radial=r2+.073*(charred-.5)+.039*(fog-.5)+.114*(warp-.5);
  if(radial>=.85){discard;}
  let core=1.-smoothstep(.012,.34,radial);
  let rim=1.-smoothstep(.10,.85,radial);
  let coal=odSootNoise(plank*vec2f(26.8,6.31)+vec2f(grain,warp)*2.3);
  let fissure=abs(.47-.39*grain-.35*fog-.26*charred+.15*(coal-.5));
  let ember=(1.-smoothstep(.006,.079,fissure))*smoothstep(.18,.74,coal)*(.46+.26*sin(t*5.1+warp*6.)+.21*cos(t*3.8+charred*8.));
  let heat=(.35+.65*grain)*(.69+.18*sin(t*7.4+warp*4.)+.14*cos(t*5.61+charred*3.));
  let fire=vec3f(1.84,.266,.009)*heat*(rim*.045+core*(.093+ember*1.76));
  let ash=vec3f(.013,.010,.007)*(.29+.56*grain+.51*coal);
  let a=amount*rim*min(1.,.17+.77*core+.15*grain);
  let grain3=grain*grain*grain;
  return vec4f((ash+fire+vec3f(.60,.064,.003)*(grain3*grain3))*a,a);
 }
 if(c.film.w>1.5){
  let spark=1.-smoothstep(.012,.79,r2);
  let a=amount*spark;
  let radiance=mix(vec3f(19.5,5.86,.55),vec3f(2.7,.25,.007),age);
  return vec4f(radiance*a,a);
 }
 let t=camera.time;
 if(c.film.w>.5){
  if(c.at.y<=43.97){discard;}
  let z=q.y*.5+.5;
  let uv=q*vec2f(1.91,1.37)+vec2f(seed*21.,-t*2.38);
  let n=odSootNoise(uv);
  let detail=odSootNoise(uv*2.6+vec2f(n*2.5,-t*1.15));
  let tongue=abs(q.x+(n-.5)*.91*z+.13*sin(seed*19.+q.y*3.+t*5.1));
  let base=.82-.92*z-tongue+.59*(n-.5)+.43*(detail-.5);
  // The last two octaves can add at most .215 to the burning edge.
  if(base<=-.316){discard;}
  let roll=draftNoise(uv*5.81+vec2f(n*5.9+2.04*detail,-t*2.19));
  var burning=base+.29*(roll-.5);
  if(c.detail.x>0.){
   let fleck=draftNoise(uv*11.47+vec2f(detail*4.1+roll,-t*.93));
   burning+=.14*c.detail.x*(fleck-.5);
  }
  if(burning<=-.10){discard;}
  let vein=abs(burning-.158);
  let hot=(1.-smoothstep(.0,.19,vein))*(.23+.77*detail);
  let lower=smoothstep(43.97,44.31,c.at.y);
  let a=lower*amount*smoothstep(-.10,.17,burning)*(1.-smoothstep(.47,1.,r2));
  let fire=mix(vec3f(2.72,.125,.004),vec3f(7.61,1.9,.055),smoothstep(.1,.57,burning))+vec3f(4.3,1.78,.165)*hot;
  return vec4f(fire*a,a);
 }
 // A folded cross-section advects as the parcel lifts. Integrate the
 // optical depth across the remaining chord, then light its exposed rim.
 let k=vec2f(seed*29.3+age*1.76,seed*41.7-age*1.38);
 let rot=mat2x2f(vec2f(.81,.58643),vec2f(-.58643,.81));
 let uv=q*1.73+k;
 let head=odSootNoise(uv);
 let turn=rot*uv*2.19+vec2f(head*.87,-head*.56);
 let curl=odSootNoise(turn);
 // Keep the original large lobes. The fine folds share the fire's
 // corner cache. Reject empty chords even with maximal fine noise.
 let broad=.444*head+.282*curl;
 let close=c.detail.x;
 if(.52-r2+1.23*(broad+.274+.0725*close-.46)<=0.){discard;}
 let flecks=draftNoise(rot*turn*2.28+curl*.91);
 let wisps=draftNoise(turn*5.19+flecks*.82);
 var folds=broad+.166*flecks+.108*wisps;
 if(close>.01){folds+=.145*close*(draftNoise(turn*10.78+wisps*1.19)-.5);}
 let volume=.52-r2+1.23*(folds-.46);
 if(volume<=0.){discard;}
 let rim=1.-smoothstep(.68,.99,r2);
 let air=1.-smoothstep(.2,1.,age);
 let chord=sqrt(volume);
 let density=amount*rim*chord*(.85+.92*air)*(.49+.85*folds);
 let a=1.-exp(-density);
 let rise=-c.film.w-2.;
 let edge=1.-smoothstep(.0,.39,volume);
 let caul=clamp(.24+1.36*(folds-.5)+.62*rise+.31*(flecks-.5)+.14*(wisps-.5),0.,1.);
 let ambient=mix(vec3f(.009,.008,.009),vec3f(.113,.134,.162),caul);
 let glow=vec3f(1.27,.206,.016)*c.detail.y*(.38+.62*head);
 let silver=vec3f(.219,.127,.081)*edge*(.16+.84*caul);
 let colour=ambient+glow+silver+vec3f(.021,.027,.039)*age;
 return vec4f(colour*a,a);
}
`;
