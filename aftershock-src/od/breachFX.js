// Local ship time and a measured impact point drive every stage. No local
// random numbers or mutable particles, so late joiners see the same cascade.
export const breachFX=`
fn odSpillLevel(x:f32,z:f32)->f32{
 let trim=odFrames[46];
 return odFrames[3].w-trim.x*x+trim.y*z;
}
// A 13.82 m launch rests between two falls, 4.57 m either side of its
// midpoint. At first water contact the pitched keel is 2.61 m below it.
// Solve against the local sea at the low end, shared with the spray.
fn odTenderContact()->f32{
 let run=max(0.,10.098-odSpillLevel(35.75,-14.33));
 return .4+(sqrt(2.1316+19.62*run)-1.46)/9.81;
}
fn odTenderCentre(age:f32)->vec3f{
 let t=max(0.,age);
 let hit=odTenderContact();
 let swing=min(.4,t);
 let air=max(0.,min(t,hit)-.4);
 let wet=max(0.,t-hit);
 // Accelerate until the last bridle parts, then preserve momentum.
 // Water resistance arrests the outward skid without a hard stop.
 let path=1.25*swing*swing+air;
 let drift=(1.-exp(-1.34*wet))*.746269;
 let speed=vec2f(4.114,.505);
 let xz=vec2f(29.62,-10.)+speed*(path+drift)+vec2f(.071,.142)*(wet-drift);
 let fall=13.-1.825*swing*swing-air*(1.46+4.905*air);
 if(wet<=0.){return vec3f(xz.x,fall,xz.y);}
 // A damped vertical mode preserves entry speed through the first slap.
 // The changing waterline at entry and after drift are sampled separately.
 let first=vec2f(29.62,-10.)+speed*path;
 let lift=fall-odSpillLevel(first.x,first.y)-.74;
 let rate=(-1.46-9.81*air+3.3*lift)/5.4;
 let bounce=exp(-3.3*wet)*(lift*cos(5.4*wet)+rate*sin(5.4*wet));
 let swell=smoothstep(0.,1.5,wet)*(.14*sin(2.12*wet)+.063*sin(3.91*wet+.8));
 return vec3f(xz.x,odSpillLevel(xz.x,xz.y)+.74+bounce+swell,xz.y);
}
fn odTenderTurn(v:vec3f,t:f32)->vec3f{
 let hit=odTenderContact();
 let wet=max(0.,t-hit);
 let swing=clamp(t*2.5,0.,1.);
 let air=max(0.,min(t,hit)-.4);
 // One sling carries the load for 400 ms. The quick tip about the aft
 // fall changes to a slower free rotation when the second hook lets go.
 let start=vec3f(.158,.064,-.031)*swing*swing;
 let rate=vec3f(.172,.105,-.062);
 var angle=start+air*rate;
 if(wet>0.){
  let trim=odFrames[46];
  let align=smoothstep(.0,.78,wet);
  let roll=atan(trim.x)+.055*sin(2.34*wet)+.021*sin(4.69*wet);
  let pitch=atan(trim.y)+.016*sin(1.84*wet+.2);
  angle.x=exp(-2.08*wet)*(angle.x*cos(5.13*wet)+.073*sin(5.13*wet))+align*roll;
  angle.y=exp(-2.91*wet)*(angle.y*cos(6.56*wet)-.097*sin(6.56*wet))+align*pitch;
  angle.z-=.133*(1.-exp(-.47*wet));
 }
 let xy=odPair(v.xy,angle.x);
 let yz=odPair(vec2f(xy.y,v.z),angle.y);
 let xz=odPair(vec2f(xy.x,yz.y),angle.z);
 return vec3f(xz.x,yz.x,xz.y);
}
// The sheet and its spray use the same moving crest. A droplet samples
// this path once, at launch, then follows its own free-flight trajectory.
fn odSurgePoint(p:vec3f,z0:f32,elapsed:f32,railAt:f32)->vec3f{
  let railAge=elapsed-railAt;
  var q=p;
  let t=elapsed-.12;
  let front=clamp(t/(railAt-.12),0.,1.);
  let tail=1.-smoothstep(2.2,7.5,elapsed);
  let fan=smoothstep(0.,.46,t);
  let ripple=sin(4.42*p.z+2.3*p.x-t*14.)*.041+sin(p.x*6.2-p.z*2.2-t*19.)*.027;
  let carried=clamp((p.x-13.)/15.02,0.,1.);
  let sweep=3.85*smoothstep(-.32,1.72,railAge)*sin(3.141593*carried);
  q.x=13.+(p.x-13.)*front+sweep;
  let height=max(.0,p.y-44.);
  let volume=smoothstep(.01,.26,height);
  let wash=(1.-volume)*smoothstep(0.,1.1,p.x-13.);
  let spread=1.+wash*(.067+.045*sin(p.x*1.72-t*4.)+.019*sin(p.x*4.1-t*5.6));
  let mouth=1.-(1.-fan)*smoothstep(.0,4.38,p.x-13.);
  let side=p.z+10.5;
  q.z=mix(z0,-10.5+side*spread,mouth)+ripple*fan;
  // The breaking crest throws forward locally as the sheet catches
  // the chair. The leading face spreads into a sine-shaped fan.
  q.x+=smoothstep(24.8,28.,p.x)*(1.-front)*front*(1.35-.25*side*side);
  // Wind the thin top of the bore over the slower water beneath it.
  // The crest breaks first where deeper water runs into the two arms
  // of the breach. Its rolled rim and the spray share this displacement.
  let lips=smoothstep(18.,21.5,p.x)*(1.-smoothstep(22.5,25.2,p.x));
  let body=smoothstep(.18,.94,height);
  let shoulder=smoothstep(.55,2.7,abs(side))*(1.-smoothstep(3.07,4.71,abs(side)));
  let release=smoothstep(.0,.32,t)*(1.-smoothstep(1.64,3.61,t));
  let crest=lips*release;
  let eddy=sin(2.89*side-4.3*t+.54*sin(1.63*side+5.58*t));
  let rib=sin(8.12*side-9.24*t+.76*eddy);
  let overturn=body*(.31+.16*shoulder+.106*eddy+.040*rib);
  q.x+=crest*(overturn-.076*volume)+volume*.083*sin(3.*p.z+1.43*p.x-4.6*t)*front;
  q.z+=crest*body*(.158*eddy+.066*rib);
  // The centre of the jet overtakes the side shallows. Two unstable
  // shoulders tip forward, thin out and break before the centre falls.
  let lobe=sin(1.78*side-5.27*t+.74*eddy);
  let curlOut=crest*body*(.154+.19*lobe+.116*eddy+.061*rib);
  q.x+=curlOut+.15*wash*front*rib;
  q.z+=.107*crest*shoulder*lobe;
  let runner=smoothstep(22.61,27.91,p.x)*front*(1.-front);
  q.x+=runner*(.59*eddy+.26*rib+.66*lobe);
  let curl=1.+.072*sin(2.64*p.x-t*6.8+sin(2.1*p.z))+.055*eddy;
  let breaking=.78+.22*smoothstep(.0,.45,t)-.34*smoothstep(1.6,3.7,t);
  let inlet=1.-smoothstep(0.,1.65,p.x-13.);
  let head=.04+1.21*exp(-t*.63);
  let crestHeight=body*crest*(.216*shoulder+.105*eddy+.043*rib-.161);
  let fold=crest*body*(.108*lobe+.049*rib-.33*max(.0,curlOut));
  let depth=max(.007,height*curl+ripple*volume+crestHeight+fold)*tail*smoothstep(.0,.22,t)*breaking;
  let contact=clamp((p.y-44.)/.5,0.,1.);
  q.y=44.+mix(depth,head*contact,inlet);
  if(height<.165){q.y=max(44.006,q.y);}
  return q;
}
// The chaise and its towel, carried over the broken rail.
fn odTowed(p:vec3f,towel:bool,elapsed:f32)->vec3f{
 let hit=odFrames[45];
 let dz=clamp(hit.x,-14.,-7.)+10.5;
 let speed=clamp(hit.z,7.,11.8);
 var q=p;
 // A short accelerating skid on the deck, then clear the broken rail.
 let t=elapsed-.12-length(vec2f(1.75,dz))/speed;
 if(t<=0.){return p;}
 let base=select(vec3f(14.75,44.4,-10.5),vec3f(15.14,44.58,-10.6),towel);
 let carried=min(t,6.6);
 let dist=speed*.87*(carried-.19*(1.-exp(-carried*5.263)));
 let air=max(0.,t-.19-13.15/(.87*speed));
 let rocking=.59*(1.-exp(-t*6.4))+.19*sin(t*4.5)*exp(-.37*t)+.23*exp(-1.7*(t-.84)*(t-.84))*smoothstep(.0,.2,t);
 let lift=select(rocking,max(.26*smoothstep(.0,.22,t),6.06*t-4.905*t*t),towel);
 let a=odPair((p-base).xz,(.62+dz*.14)*min(t,2.6));
 let b=odPair(vec2f(a.x,p.y-base.y),select(.41*sin(t*4.)+min(air,3.)*2.52,min(t,5.)*3.7,towel));
 let x=base.x+dist;
 let z=base.z-.31*dz*min(t,2.)-select(.79,1.44,towel)*smoothstep(.0,.93,t);
 let y=max(base.y+lift+air*(1.15-4.905*air),odSpillLevel(x,z)+.17+.13*sin(elapsed*2.7));
 q=vec3f(x+b.x,y+b.y,z+a.y);
 if(towel){q.y+=.2*sin(p.z*7.+t*12.)*smoothstep(0.,.38,t);}
 return q;
}
fn odBreach(p:vec3f,tag:u32,elapsed:f32)->vec3f{
 let transient=tag==9u||(tag>=23u&&tag<=26u);
 if(elapsed<0.){return select(p,vec3f(0.),transient);}
 let hit=odFrames[45];
 let z0=clamp(hit.x,-14.,-7.);
 let y0=clamp(hit.y,44.05,45.26);
 let speed=clamp(hit.z,7.,11.8);
 let dz=z0+10.5;
 let railAt=.12+length(vec2f(14.55,dz))/speed;
 let railAge=elapsed-railAt;
 var q=p;
 if(tag==26u){
  // The 300 tempered-glass chips carry their rigid body index in a tiny
  // offset normal to the glass. Every bevel shares the same rotation.
  if(p.x<12.99){return p+vec3f(.05,0.,0.);}
  if(elapsed>7.5){return vec3f(0.);}
  let id=round((p.x-13.001)/.00007);
  let cell=floor(id*.5);
  let cy=44.055+1.248*(floor(id/50.)+.5)/6.;
  let cz=-13.99+6.98*(cell-25.*floor(cell/25.)+.5)/25.;
  let centre=vec3f(13.001+id*.00007,cy,cz);
  let distanceToHit=length(vec2f(cy-y0,cz-z0));
  let t=max(0.,elapsed-.025*distanceToHit);
  let rng=fract(sin(vec3f(13.34,58.67,9.17)*(id+1.))*4375.2);
  let kick=speed*(.28+.56*rng.x)/(1.+distanceToHit*.29);
  let up=1.05+3.2*rng.y+.75*(cy-y0);
  let air=(up+sqrt(up*up+19.62*(cy-44.04)))/9.81;
  let flight=min(air,t);
  let skid=1.-exp(-4.*max(0.,t-air));
  let spread=(cz-z0)*.65+2.*rng.z-1.;
  // Roll the bevel toward the floor before settling, instead of
  // driving the entire chip below it. The encoded offset is not depth.
  let bevel=select(0.,.005,p.x-centre.x>.00001);
  let angle=mix(flight*(4.+9.*rng.y),1.5707963,smoothstep(0.,.65,skid));
  let rot=odPair(vec2f(bevel,p.y-centre.y),angle);
  let roll=odPair(vec2f(rot.y,p.z-cz),flight*(6.+5.*rng.x)*(1.-smoothstep(0.,.84,skid)));
  let bounce=.074*abs(sin(14.*max(0.,t-air)))*exp(-4.*max(0.,t-air));
  let rise=flight*(up-4.905*flight);
  q=centre+vec3f(rot.x+kick*(flight+.24*skid),rise+roll.x+bounce,roll.y+spread*(flight+.13*skid));
  q.y=max(q.y,44.018);
  q.y-=.28*smoothstep(6.,7.5,t);
  return q;
 }
 if(tag==23u){
  if(elapsed>12.4){return vec3f(0.);}
  let centre=round(p.xy*8.)*.125;
  let offset=p.xy-centre;
  let seed=fract(sin(vec3f(192.32,541.93,133.28)*p.z)*vec3f(4622.2,2447.1,7131.8));
  let side=fract(sin(31.5*p.z)*7214.91)*2.-1.;
  if(centre.x>30.){
   // A fraction of the spray comes from the launch roof. Sample the
   // roof once, when each parcel lands, so it cannot follow the boat
   // back down after the davits let go.
   if(seed.z<.416){
    let birth=.78*seed.y*seed.y+.013*abs(p.z+10.5);
    let age=railAge-2.426073-birth;
    if(age<0.||age>1.65){return vec3f(0.);}
    let anchor=odTenderCentre(birth);
    let source=anchor+vec3f(.38+.84*seed.x,2.08,p.z+10.5);
    let pressure=1.-.65*smoothstep(.24,.93,birth);
    let velocity=vec3f(2.84+4.72*seed.x,1.89+5.67*abs(side),5.24*side)*pressure;
    let pos=source+age*(velocity-vec3f(0.,4.905*age,0.));
    let span=(2.3+4.1*age)*(1.-smoothstep(.73,1.65,age))*smoothstep(0.,.034,age);
    return pos+(camera.right*offset.x+camera.up*offset.y*1.37)*span;
   }
   let water=odSpillLevel(31.75,-10.5);
   let duration=sqrt(max(.01,44.25-water)/4.905);
   let t=railAge-seed.y*duration;
   if(t<0.||water>44.25){return vec3f(0.);}
   let cycle=duration+1.18;
   let sprayAge=t-floor(t/cycle)*cycle;
   let age=min(sprayAge,duration);
   let phase=age/duration;
   if(elapsed-sprayAge>7.5){return vec3f(0.);}
   let skirt=1.-exp(-age*1.4);
   let bounce=max(.0,sprayAge-duration);
   q.x=28.05+skirt*(2.41+seed.x*2.95)+side*age*.59+bounce*side*1.72;
   q.z=p.z+age*(seed.z-.5)*2.82+bounce*side*2.;
   // Flutter eases out at both ends. The local water plane can be sloped,
   // so land precisely on it and retire each rebound as it touches down.
   let flutter=4.*phase*(1.-phase);
   let level=odSpillLevel(q.x,q.z);
   let kick=2.1+seed.x*4.83;
   let life=min(1.14,kick/4.905);
   if(bounce>=life){return vec3f(0.);}
   q.y=mix(44.25,level,phase*phase)+sin(9.8*t+side)*.22*flutter*flutter;
   q.y+=bounce*(kick-4.905*bounce);
   let fade=1.-smoothstep(.61*life,life,bounce);
   let growth=(1.18+4.75*phase)*fade;
   return q+(camera.right*offset.x+camera.up*offset.y*1.46)*growth;
  }
  let rail=centre.x>25.;
  let burst=centre.x<14.;
  let plume=centre.x==14.5;
  // Ballistic sheets flare from the sides of the breaking lip. Emission
  // starts at the shoulders, then fans into finer, lower splash trails.
  let local=p.z+10.5;
  let when=.214+.021*abs(p.z-z0)+.846*seed.y*seed.y;
  let launch=select(select(select(.17+seed.y*(1.35+seed.y*1.18),railAt+seed.y*2.41,rail),
     abs(p.z-z0)*.019+.29*seed.y,burst),when,plume);
  let t=elapsed-launch;
  if(t<0.||t>1.73){return vec3f(0.);}
  var source=vec3f(27.57,44.6,p.z);
  if(burst){
   source=vec3f(13.,y0,mix(z0,p.z,.32));
  }else if(plume){
   let shoulder=clamp(local*.232,-1.,1.);
   let rim=vec3f(22.64-1.18*shoulder*shoulder+.20*sin(5.31*shoulder+1.04),
     45.10+.124*sin(4.1*shoulder-.33)-.39*pow(abs(shoulder),5.),p.z);
   source=odSurgePoint(rim,z0,launch,railAt);
  }else if(!rail){
   let lip=vec2f(22.,44.625)+.25*(centre-vec2f(20.,44.625));
   source=odSurgePoint(vec3f(lip,p.z),z0,launch,railAt);
  }
  let vx=select(1.45+2.76*seed.x+select(2.15,0.,rail),speed*(.39+.76*seed.x),burst);
  let vy=select(.45+seed.z*seed.z*4.56,1.35+seed.z*5.54,burst);
  let vz=select(2.11*side,4.66*side+(p.z-z0)*.71,burst);
  var velocity=vec3f(vx,vy,vz);
  if(plume){
   let sheet=.57+.43*sin(3.28*local+5.8*launch);
   let pulse=1.-.54*smoothstep(.52,1.19,launch);
   velocity=vec3f(speed*(.46+.29*seed.x),
    pulse*(.83+1.64*sheet+2.23*seed.z),
    (1.18+.52*sheet)*clamp(local*.69,-1.,1.)+side*1.28);
  }
  q=source+t*velocity-vec3f(0.,4.905*t*t,0.);
  if(q.y<44.03&&q.x<27.5){return vec3f(0.);}
  let motion=velocity-vec3f(0.,9.81*t,0.);
  let projected=vec2f(dot(camera.right,motion),dot(camera.up,motion));
  let speed2=dot(projected,projected);
  // Stretch along apparent motion, relaxing back to round near the apex.
  // The unstretched basis also keeps a head-on droplet from collapsing.
  let bead=vec2f(offset.x,sign(offset.y)*abs(offset.x));
  let stretch=abs(offset.y/offset.x)-1.;
  let shape=bead+projected*(dot(bead,projected)*stretch/(12.+speed2));
  // A cluster carries nine sub-millimetre glints at distance. Spread its
  // footprint with flight time, then taper each splash as it falls back.
  let spraySize=select(select(1.56,1.96,burst),2.46,plume);
  let scale=spraySize*(.82+.41*smoothstep(.01,.24,t))*
    (1.-smoothstep(.91,1.73,t))*smoothstep(.16,2.19,length(camera.at-q));
  return q+(camera.right*shape.x+camera.up*shape.y)*scale;
 }
 if(tag==9u){
  if(elapsed>7.5){return vec3f(0.);}
  if(p.x<12.986){
   let height=clamp((p.y-44.016)/1.241,0.,1.);
   let depth=.038+1.218*exp(-max(.0,elapsed-.12)*.63);
   let swell=sin(height*3.14159)*depth;
   let curl=.13+.035*cos(p.z*8.3-elapsed*14.)+.021*cos(p.z*3.7+elapsed*11.);
   q.x=12.993+swell*curl;
   q.y=44.01+height*depth;
   return q;
  }
  if(elapsed<.12){return vec3f(0.);}
  return odSurgePoint(p,z0,elapsed,railAt);
 }
 let water=odSpillLevel(31.75,-10.5);
 let duration=sqrt(max(.01,44.25-water)/4.905);
 if(tag==25u){
  if(railAge<0.||elapsed>duration+7.5||water>44.25){return vec3f(0.);}
  // The leading edge is a fan, not a horizontal plane. Account for
  // the extra distance to the wings, then move each parcel ballistically
  // from the gunwale. Retargeting f never stretches a cloud of spray.
  let span=p.z+10.5;
  let wing=clamp(abs(span)*.189,0.,1.);
  let lag=.215*wing*wing+.051*(1.-cos(2.48*span))+.019*(1.-cos(5.27*span));
  let fall=clamp((railAge-lag)/duration,0.,1.);
  let back=clamp((elapsed-7.5)/duration,0.,1.);
  let f=sqrt(clamp((44.28-p.y)/44.46,0.,1.));
  let a=mix(back,fall,f);
  let age=duration*a;
  let birth=railAge-age;
  let ripple=sin(1.82*span-3.06*birth+.53*sin(.86*span-4.78*birth));
  let strand=sin(3.67*span+.93*ripple-5.38*birth);
  let wingCurl=.44*ripple+.16*strand;
  // The reservoir drains continuously. Later ropes are fed by a much
  // smaller head, and arrive nearer the side than the first plume.
  let drawdown=smoothstep(.24,4.98,birth);
  let veil=1.-drawdown;
  // With air drag the horizontal speed dies away well before impact.
  // Individual streamlines retain a small part of their launch speed.
  let travel=1.-exp(-1.31*age);
  let axis=28.02+(2.34+.53*veil+.33*ripple)*travel;
  let delta=p.x-28.02-3.64*(1.-exp(-f*4.2));
  q.x=axis+delta*(.14+.81*fall)+a*(wingCurl+.41*strand);
  q.z=mix(-10.5+span*(1.-.13*f),p.z,fall)
      +a*(.34*wingCurl+.26*strand+span*.064);
  q.z+=travel*((.24+.37*drawdown)*ripple-.38*drawdown*span);
  q.y=44.28-(44.46-water)*a*a;
  // The first contact fans around the roof and feeds two broken jets.
  // As the tender pitches away, the gap fills in from the top down.
  let bt=railAge-2.426073;
  let wy=clamp((15.15-q.y)*.044,0.,1.);
  let boat=odTenderCentre(bt-.81*wy);
  let reach=q.x-boat.x;
  let lee=(1.-smoothstep(1.36,2.78,abs(reach)))*(1.-smoothstep(3.72,5.84,abs(q.z-boat.z)));
  let split=lee*(1.-smoothstep(-2.25,2.28,q.y-boat.y));
  let turn=smoothstep(-.44,.51,reach);
  q.x+=split*(mix(-1.77,2.24,turn)+.44*ripple);
  q.z+=split*(.27*span+.29*strand);
  return q;
 }
 if(tag==24u){
  let t=railAge-duration;
  if(t<0.||t>9.||water>44.25){return vec3f(0.);}
  let grow=smoothstep(0.,.28,t)*(1.-smoothstep(6.,9.,t));
  q.y=odSpillLevel(p.x,p.z)+p.y*grow*(.95+.31*sin(p.z*5.+p.x*7.-t*11.))-.19*(1.-grow);
  q.x+=.14*sin(p.z*3.+t*5.);
  return q;
 }
 if(tag==16u||tag==28u){return odTowed(p,tag==28u,elapsed);}
 if(tag==27u){
  if(railAge<0.){return p;}
  let t=min(railAge,5.);
  let x=27.32+t*4.7;let z=-11.-t*1.28;
  let spin=odPair(p.xy-vec2f(27.32,44.69),min(t,4.)*5.62);
  let y=max(44.69+t*(5.5-4.905*t),odSpillLevel(x,z)+.12+.12*sin(3.22*elapsed));
  return vec3f(x+spin.x,y+spin.y,z+p.z+11.);
 }
 if(tag==4u){
  let t=railAge-2.426073;
  if(t<=0.){return p;}
  return odTenderCentre(t)+odTenderTurn(p-vec3f(29.62,13.,-10.),t);
 }
 return p;
}

// Breaking water is optically different from the calm basin. Advection in
// the local current holds fine bubbles in the sheet instead of the camera.
fn odBoreNoise(f:vec2f)->f32{
 let i=floor(f);
 let a=fract(f);
 let w=a*a*(3.-2.*a);
 var q=fract(vec4f(i.x,i.x+1.,i.x,i.x+1.)*.1031+vec4f(i.y,i.y,i.y+1.,i.y+1.)*.36331);
 q=fract((q*32.23+7.31)*q);
 return mix(mix(q.x,q.y,w.x),mix(q.z,q.w,w.x),w.y);
}
fn odBoreFinish(p:vec3f,n:vec3f,v:vec3f,base:vec3f,env:vec3f,shade:f32,tag:u32,m:u32,t:f32)->vec3f{
 let sun=normalize(vec3f(.58,.77,-.36));
 let sky=1.-.73*shade;
 let eye=clamp(dot(n,v),0.,1.);
 let rim=pow(1.-eye,3.);
 let spec=clamp(dot(reflect(-v,n),sun),0.,1.);
 if(tag==23u){
  // n is the packed local droplet frame. Taking a ratio recovers
  // co-ordinates even if the two-sided lighting pass reverses n.
  var bead=n.xy*sign(n.z)/max(.001,abs(n.z));
  if(m==5u){
   let tile=bead*1.5+1.5;
   let index=floor(tile);
   var salt=fract(index.xyx*vec3f(.1539,.2031,.1197)+base);
   salt+=dot(salt,salt.yzx+vec3f(31.37));
   let jitter=fract((salt.xxy+salt.yzz)*salt.zyx);
   if(jitter.z<.07){discard;}
   bead=(fract(tile)-.195-.61*jitter.xy)*(3.79+2.25*jitter.z);
  }
  let rr=dot(bead,bead);
  if(rr>.98){discard;}
  let glint=clamp(1.-dot(bead-vec2f(.23,.31),bead-vec2f(.23,.31))*2.68,0.,1.);
  let light=(.56+2.13*smoothstep(.2,.89,rr))*sky+7.73*glint*glint*clamp(1.-shade,0.,1.);
  return vec3f(1.19,1.045,.84)*light+vec3f(.096,.232,.344);
 }
 if(tag==26u){
  // The chipped bevels flash warm on one side, jade on the other.
  // The broad faces pick up the teak when seen close to the deck.
  let landing=1.-smoothstep(.024,.24,p.y-44.);
  let edge=m==2u||m==7u;
  let wood=vec3f(.41,.206,.086)*(.84+.15*sin(48.*p.x+12.*p.z));
  let transmitted=mix(vec3f(.015,.207,.262),wood,.68*landing);
  let glass=mix(transmitted,env,.24+.52*rim)+vec3f(.079,.11,.13)*fract(p.z*8.36+p.x*4.41);
  let border=mix(vec3f(.022,.147,.183),vec3f(3.76,3.43,2.68),.022+.94*base.r);
  return mix(glass,border,select(.08,.87,edge))*sky+vec3f(9.5,8.25,6.6)*pow(spec,81.)*sky;
 }
 if(tag==25u){
  // The curtain is transported by free-fall time. Holes and strings of
  // bubbles follow gravity without breaking at the tessellation seams.
  let h=clamp((44.28-p.y)/44.46,0.,1.);
  let age=sqrt(max(.01,44.28-p.y)/4.905);
  let along=age-t;
  let crossFlow=p.z+.24*p.x+.21*sin(3.9*along+1.61*p.z);
  // Compose long, translucent blue ropes in free-fall coordinates.
  // Break the foam into smaller islands as more air is entrained.
  let drift=odBoreNoise(vec2f(along*1.91,crossFlow*.91));
  let jet=odBoreNoise(vec2f(along*3.86+drift,crossFlow*2.09+.64*drift));
  let eddy=odBoreNoise(vec2f(along*8.87+drift,crossFlow*5.27+jet*1.27));
  let fizz=odBoreNoise(vec2f(along*30.17+eddy,crossFlow*13.9+drift*1.72));
  let mist=odBoreNoise(vec2f(along*61.85+fizz,crossFlow*24.42+eddy));
  let pattern=.31*jet+.24*drift+.23*eddy+.14*fizz+.08*mist;
  let edge=smoothstep(2.84,6.23,abs(p.z+10.5));
  let lower=smoothstep(.55,.91,h);
  let rail=.12+length(vec2f(14.55,odFrames[45].x+10.5))/clamp(odFrames[45].z,7.,11.8);
  let front=1.-smoothstep(.02,.49,t-rail-age);
  let feed=t-rail-age;
  let tail=smoothstep(.24,4.98,feed);
  let braids=odBoreNoise(vec2f(along*1.27,crossFlow*.84+.97*drift));
  let cutoff=.316+.138*h+.203*edge+.175*tail+.138*front+
      .219*(.52-braids)+.22*smoothstep(4.71,7.42,t-age);
  if(pattern<cutoff){discard;}
  let density=smoothstep(.28,.77,pattern);
  let lace=1.-smoothstep(.003,.067,pattern-cutoff);
  let white=clamp(.042+.13*h+.13*lower+.25*lace+.28*density+
      .26*smoothstep(.49,.87,fizz)+.23*front+.07*mist,0.,1.);
  let body=mix(vec3f(.009,.083,.145),vec3f(.027,.437,.477),jet*.56+.36*eddy);
  let spume=mix(vec3f(.302,.417,.538),vec3f(1.42,1.49,1.52),.37*fizz+.31*mist+.32*drift);
  let light=(.51+.49*sky)*(.68+.31*jet+.19*rim+.14*braids);
  return mix(body,spume,white)*light+vec3f(1.04,.91,.68)*pow(mist,12.)*sky;
 }
 let deck=tag==9u;
 let h=select(1.,max(0.,p.y-44.),deck);
 let speed=clamp(odFrames[45].z,7.,11.8);
 let rangeM=length(camera.at-p);
 let close=1.-smoothstep(6.,23.,rangeM);
 // The head of the bore runs faster than its entrained air. Follow the
 // outward current, then shear the streamlines as they turn over the lip.
 let s=p.x-13.;
 let z=p.z+10.5;
 let run=min(15.,max(.12,(t-.12)*speed));
 let lip=1.-smoothstep(.063,.304,abs(s/run-.58));
 let bank=smoothstep(2.28,3.95,abs(z));
 let tau=t*(.41*speed);
 let track=vec2f(s-tau-.53*h,z+.067*s+.31*h);
 let roll=odBoreNoise(track*vec2f(.73,1.16));
 let stream=vec2f(track.x+.44*roll,track.y+.52*(roll-.5)+.106*sin(s*2.1-t*5.5+z));
 let flow=odBoreNoise(stream*vec2f(1.48,4.84));
 let curl=odBoreNoise(stream*vec2f(4.74,12.47)+vec2f(-roll,flow)*1.33);
 let grit=odBoreNoise(stream*vec2f(14.9,34.74)+vec2f(1.68*curl,-1.56*flow));
 let fine=odBoreNoise(vec2f(track.x*.51-track.y,track.x+track.y*.43)*64.37+vec2f(curl,grit)*1.34);
 let laceField=.32*flow+.31*curl+.24*grit+.13*fine;
 let edge=1.-smoothstep(.058,.249,h);
 let tip=1.-smoothstep(.011,.091,h);
 let soak=smoothstep(4.12,7.47,t);
 // The translucent swash breaks into fingers before it vanishes. The
 // outer centimetre is mostly dry teak between disconnected rivulets.
 if(deck&&laceField<.052+.571*tip+.59*soak){discard;}
 let cap=smoothstep(.46,1.04,h)*smoothstep(.025,1.41,s);
 let rimFlow=smoothstep(.23,.59,s)*bank;
 let curlTop=smoothstep(.46,.88,h)*lip;
 let start=smoothstep(.18,.96,h)*(1.-smoothstep(.01,.44,s))*(.13+.73*bank);
 let crown=max(.8*cap+.59*curlTop,start);
 let rollup=select(.0,.84,m==7u||tag==24u);
 let frothy=max(rollup,.31*edge+.58*crown+.19*rimFlow);
 let foamField=laceField+.31*frothy+.075*(fine-.5);
 let froth=smoothstep(.618,.774,foamField);
 let contour=1.-smoothstep(.004,.042+.012*(1.-close),abs(laceField-.613));
 let silk=1.-smoothstep(.003,.028,abs(.68*grit+.32*curl-.55));
 // Islands of air stretch from the recirculating crest. The hollow
 // centre of each bubble transmits water, its meniscus catches the sky.
 var cell=.0;
 if(close>.0&&foamField>.492){
  let grid=track*vec2f(22.3,36.4)+vec2f(1.47*roll,.79*flow);
  let key=floor(grid);
  let jitter=fract((key.xyx*.1031+key.yxy*.2178)*vec3f(2.47,4.31,7.93));
  let offset=fract(grid)-.5+(jitter.xy-.5)*.37;
  let r2=dot(offset,offset);
  let ring=abs(r2-.009-.096*jitter.z*jitter.z);
  cell=(1.-smoothstep(.001,.015+.024*(1.-close),ring))*close*smoothstep(.492,.634,foamField);
 }
 let cover=smoothstep(.009,.078,h);
 let air=clamp(.675*froth+(.054+.26*frothy)*contour+.33*cell+.032*silk+
    .48*rollup+.087*crown+.055*edge+.13*smoothstep(.83,.99,fine),0.,1.)*select(1.,(.29+.71*cover)*(1.-.91*soak),deck);
 let sunlit=.53+.47*sky;
 let white=mix(vec3f(.179,.318,.419),vec3f(2.59,2.43,2.22),
      smoothstep(.19,.94,.51*fine+.31*grit+.21*flow+.24*contour+.39*cell));
 // The long creases are coherent along the current. Narrow ripples
 // cross the broad face and pick out isolated reflections of the sun.
 let slope=vec3f(.267*(curl-.5)+.073*(fine-.5),.084*(grit-.5),.294*(flow-.5)+.127*(grit-.5));
 let waveN=normalize(n+slope);
 let eyeN=clamp(abs(dot(waveN,v)),.0,1.);
 let angle=.021+.897*pow(1.-eyeN,4.6);
 let facing=max(.0,dot(waveN,sun));
 let stripe=.55*flow+.23*curl+.22*roll;
 let scatter=clamp(.16+.37*stripe+.14*facing+.23*lip+.095*contour,.0,1.);
 let deep=mix(vec3f(.0007,.071,.125),vec3f(.001,.218,.29),smoothstep(.026,.857,stripe));
 let beam=vec3f(.002,.43,.337)*scatter*scatter*(.51+.49*sky);
 let body=deep*(.738+.473*facing)+beam+vec3f(.002,.064,.09)*silk;
 let reflection=mix(env,vec3f(.142,.54,.83),.46);
 var water=mix(body,reflection,.028+.431*angle);
 if(deck&&h<.68){
  // Refract down to the actual 148 mm deck boards. Retain their joints
  // and varying sapwood through the shallow toe instead of a white shelf.
  let r=refract(-v,waveN,.75);
  let path=min(1.27,(h+.002)/max(.59,-r.y));
  let bottom=p.xz+r.xz*path+vec2f(curl-.5,grit-.5)*min(.109,h*.71);
  let stride=bottom.x*6.75;
  let joint=abs(fract(stride+.5)-.5);
  let plank=odBoreNoise(vec2f(floor(stride),3.17));
  let vein=sin(197.*bottom.x+1.73*sin(2.9*bottom.y)+4.*plank);
  let wood=vec3f(.386,.149,.061)*(.7+.082*vein+.45*plank)*(.37+.63*smoothstep(.0,.04,joint));
  let trans=exp(-path*vec3f(12.08,5.9,4.52));
  let caustic=vec3f(.21,.185,.121)*(silk+.79*contour)*sky;
  let wet=mix(body,wood+caustic,trans)+reflection*(.029+.22*angle)*(.41+.59*cover);
  water=mix(water,wet,1.-smoothstep(.36,.68,h));
 }
 let shine=clamp(dot(reflect(-v,waveN),sun),.0,1.);
 let sparkle=4.4*pow(shine,81.)+9.37*pow(shine,417.)+pow(fine,17.)*(1.44+4.73*contour+3.1*cell);
 return mix(water,white,air)*sunlit+vec3f(1.57,1.27,.84)*sparkle*sky;
}
`;
