// The burn produces soot and hot buoyant gas in the same field
// through which dust, debris and broken floors transfer momentum.
export function feed(e,add,r){
 const {x,y,z,k,dx,dy,dz,p,m}=e;
 if(k===43){
  if(m===0)return;
  // Spray comes out of a moving or tumbling mouth. Give it the
  // velocity of the vessel plus the velocity relative to the shell.
  for(let j=0;j<3;j++){
   const t=.04+j*.061;
   add(x+t*dx,y+t*dy-.87*t*t,z+t*dz,.61+t*3.1,dx*.66,dy*.749,dz*.749,.76,
    m===1?.031*p:.011,m===1?.001:.223*p,m===1?0:1.61*p,.71);
  }
  return;
 }
 if(k===44){
  const hot=m===6;
  const n=hot?5:m===3?3:1;
  for(let i=0;i<n;i++){
   const d=hot?2.61:m===3?.84:.27;
   const u=r()-.5,v=r(),w=r()-.5;
   add(x+u*d,y+(.13+v)*d*.54,z+w*d,(hot?2.12:1.01)*(.821+p*.46),
    .34*dx+u*d,2.8+v*3.12,.34*dz+w*d,1.07,.004,p*(hot?.67:.286),p*(hot?2.24:2.73),1.87);
  }
  return;
 }
 const scale=1.06+p*1.99;
 const drift=dx*.5;
 add(x,y,z,scale*1.39,drift,4.86,.36*dz,10.6,.085,1.84,6.5,1.62);
 // Expanding knuckles curl around the air they entrain. A few narrow,
 // faster fingers break through the slower, dense, bottom of the cloud.
 const n=m===17?21:13;
 for(let j=0;j<n;j++){
  const phi=j*2.399963+.471*r(),up=(j+.31+r()*.44)/n,cy=1.39*up-.396;
  const reach=Math.sqrt(1-cy*cy),ax=Math.sin(phi)*reach,az=Math.cos(phi)*reach;
  const radius=scale*(.731+.591*r()),dist=scale*(.69+.88*r());
  const speed=6.19+9.84*r()+p*2.03;
  add(x+ax*dist,y+cy*dist,z+az*dist,radius,drift+ax*speed,2.39+cy*speed,dz*.51+az*speed,6.66,
   .006,.538+.53*r(),2.97+2.68*r(),3.9+r()*6.87);
 }
}
// Hot pockets are textured by the two advected coordinates of the
// gas. Cooler, oxygen-starved pockets turn opaque before the bright
// islands inside them have gone dark. Keep the low-temperature light
// of a torch even below the ignition threshold.
export const combustion=`
fn incandescent(soot:f32,heat:f32,noise:f32,crest:f32,open:f32,tip:f32)->vec3f{
 let glow=vec3f(.77,.249,.035)*pow(min(1.,heat),3.)*smoothstep(.33,.83,noise);
 let mixIn=smoothstep(.18,.62,heat)*smoothstep(.025,.163,soot);
 let turb=clamp(noise-.49,-.73,.78)*1.038+.49*(crest-.56)+tip*.46;
 let core=clamp((heat-.39)*.358+turb,0.,1.34);
 let live=smoothstep(.03,.266,core);
 let ember=vec3f(1.08,.043,.001);
 let gold=vec3f(4.63,.595,.009);
 let sun=vec3f(10.25,3.13,.479);
 let fire=mix(mix(ember,gold,smoothstep(.128,.731,core)),sun,smoothstep(.67,1.33,core));
 let skin=mix(.26,1.,open)*smoothstep(.162,.936,heat);
 return glow+fire*(.031+.581*core*core)*mixIn*live*(.54+.46*skin);
}
`;
export function fuelFlash(e,r,spawnFx,flash,spray,shock,d){
 const {x,y,z,k,dx,dy,dz,p,m}=e;
 if(k===43){
  if(m===0){
   flash(x,y,z,2.9,1.6,.16);
   spray(x,y,z,34,6.94,.019,2,54);return;
  }
  // The length of the streak follows exposure. Faster droplets
  // naturally turn into a continuous jet close to the valve.
  if(m===2)for(let j=0;j<21;j++){
   const lag=(j+r())*.05/31,fast=.856+.259*r(),delta=.46+r()*1.25;
   const u=dx+(r()-.5)*delta,v=dy*fast+(r()-.5)*delta,w=dz*fast+(r()-.5)*delta;
   spawnFx(23,x+lag*e.vx,y+lag*e.vy,z+lag*e.vz,u,v,w,.006+.015*r(),.51+r()*.44,.36+r()*.5,lag,m===2?2:1);
  }
  for(let j=0;j<3;j++){
   const t=.145+r()*.19;
   spawnFx(13,x+dx*t,y+dy*t,z+dz*t,dx*.806,dy*.93,dz*.868,.061+.226*r(),.18+.29*r(),.19+.369*r(),t*.51);
  }
 }else if(k===44){
  if(m!==4)flash(x,y,z,(m===3?8.32:4.69)*p,1.75*p,.334);
  if(m<=3)spray(x,y,z,17,5.27,.018,2);
  for(let j=0;j<(m===4?2:5);j++){
   const a=r()*6.283;
   spawnFx(0,x+.26*Math.cos(a),y+r()*.31,z+.26*Math.sin(a),.22*dx+Math.sin(a),1.63+2.17*r(),.22*dz+Math.cos(a),(.169+r()*.396)*p,.127+.16*r(),1,.07*r());
  }
 }else{
  flash(x,y,z,26.2*p,5.91*p,.472);
  flash(x+dx*.14,y+2.83,z+dz*.14,19.7*p,2.68*p,.803);
  shock(.164*p/(1+d*.177),d,343);
  spray(x,y,z,147,29*p,.046,2,32);
  for(let j=0;j<32;j++){
   const a=j*2.3999,v=r()*1.36-.36,rad=Math.sqrt(1.-v*v);
   const f=10+r()*16,ax=dx*.42+Math.cos(a)*f*rad,ay=f*v+5.73,az=dz*.31+Math.sin(a)*f*rad;
   const span=.72+.64*r();
   for(let i=0;i<8;i++){
    const t=i*.034,b=.04+.061*r();
    spawnFx(23,x+ax*t,y+ay*t-5.37*t*t,z+az*t,ax*(.84+r()*.163),ay-10.74*t,az*(.84+.16*r()),b*(1.-.051*i),span-t,.81,t,2);
   }
  }
 }
}
// The contiguous centre of the jet comes from the actual breach.
// A parcel spends t seconds in air. Subtract the distance travelled
// by the mouth in those seconds, then add the parcel's inertial path.
export function liquid(tank,a,pack,n,clock){
 const [id,u,v,w,ny,nz,vx,vy,vz,speed]=tank.spray;
 const j=16*id;
 if(!a[j+15]||!Number.isFinite(speed))return n;
 const x=a[j]*u+a[j+4]*v+a[j+8]*w+a[j+12];
 const y=a[j+1]*u+a[j+5]*v+a[j+9]*w+a[j+13];
 const z=a[j+2]*u+a[j+6]*v+a[j+10]*w+a[j+14];
 const dx=(ny*a[j+4]+nz*a[j+8])*speed;
 const dy=(ny*a[j+5]+nz*a[j+9])*speed;
 const dz=(ny*a[j+6]+nz*a[j+10])*speed;
 const stretch=Math.min(.638,.37+.25*tank.pressure,(tank.age+1)/60);
 const phase=clock*24.6;
 for(let k=0;k<4;k++){
  let px=x,py=y,pz=z;
  const bias=1-.041*k;
  const steps=k===0?15:11;
  for(let i=1;i<=steps;i++){
   const f=i/steps,t=f*stretch*(1-k*.087);
   const h=t/(1+t*.934),r=phase-t*24.6+k*14.61;
   const scatter=(.027+.073*k)*f*(.28+1.67*f);
   const X=x+vx*(h-t)+dx*bias*h+scatter*(Math.sin(.76*r)+.293*Math.cos(2.63*r));
   const Y=y+vy*(h-t)+dy*bias*h-4.905*t*t+scatter*(.39*Math.sin(r*1.47)+.34*Math.cos(r*.73));
   const Z=z+vz*(h-t)+dz*bias*h+scatter*(.56*Math.cos(r*.897)+.39*Math.sin(r*1.81));
   const width=(k===0?.059:.024)*(.59+.49*tank.pressure)*(.93+.17*Math.sin(r*1.67)+.7*f);
   pack(n++,24,px,py,pz,width,X-px,Y-py,Z-pz,0,1,(k===0?.99:.61)*(1-f*f),r,tank.fire?2:1);
   px=X;py=Y;pz=Z;
  }
 }
 // Fine droplets break off the corrugated edge. They are emitted
 // continuously in the vessel frame. A slow network packet cannot
 // move one batch of fuel ahead of the next or split the jet in two.
 for(let i=0;i<91;i++){
  const seed=i*2.39996,phase=clock*1.32+i*.618034;
  const t=(phase-Math.floor(phase))*.757575;
  if(t>(tank.age+1)/60)continue;
  const h=t/(1+t*.928),r=t*1.44;
  const bias=1+.145*Math.cos(seed*3.44);
  const scatter=.011+t*(.153+.488*r);
  const X=x+vx*(h-t)+dx*bias*h+scatter*Math.sin(seed);
  const Y=y+vy*(h-t)+dy*bias*h-4.905*t*t+scatter*Math.cos(seed*2.726);
  const Z=z+vz*(h-t)+dz*bias*h+scatter*Math.sin(seed*9.293);
  pack(n++,23,X,Y,Z,.005+.008*(1+Math.sin(8.422*seed)),dx+vx*(1.-2.1*t),dy-9.81*t,dz+vz*(1.-2.1*t),0,1,.61*(1-t),seed,tank.fire?2:1);
 }
 return n;
}
export const droplet=`
 if(k==24u){
  let x=clamp(uv.x,0.,c.more.x);
  let u=phi+1.67*x/max(c.more.x,1.);
  let caustic=.37*sin(6.36*u+uv.y*3.17)+.15*sin(u*17.91-4.18*uv.y);
  let ridge=uv.y+.12*caustic;
  let liquid=length(vec2f(uv.x-x,ridge));
  let spec=pow(max(0.,cos(ridge*6.81+.87+caustic)),7.);
  let stream=mix(vec3f(.068,.107,.131),vec3f(.279,.411,.477),.54+.378*ridge+.51*caustic);
  let silver=stream+vec3f(.73,.766,.837)*spec;
  let glow=vec3f(4.14,.267,.012)+vec3f(4.21,1.36,.117)*max(.0,.53+ridge+caustic);
  rgb=select(silver*(1.-nightfall()*.712),glow,c.more.y>1.5);
  a=c.bits.y*(1.-smoothstep(.263,.969,liquid))*(.814+.282*caustic);
 }
 if(k==23u){
  let axial=clamp(uv.x,0.,c.more.x);
  let d=length(vec2f(uv.x-axial,uv.y));
  let bead=1.-smoothstep(.126,.989,d);
  let hot=c.more.y>1.5;
  let light=mix(vec3f(.628,.739,.827),vec3f(.198,.269,.37),nightfall());
  let fuel=mix(light*.165,light*.76,smoothstep(-.15,.69,uv.y));
  let hue=mix(vec3f(13.,6.92,1.04),vec3f(3.1,.163,.001),sqrt(f));
  rgb=select(fuel,hue,hot);
  a=bead*c.bits.y*(1.-smoothstep(.26,1.,f));
 }
`;
