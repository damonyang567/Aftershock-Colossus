// Lifetimes use the local simulation clock, including pause and slow time.
export const CLOUD_END=12.6;
export function plumeProfile(t,originY=0){
  if(!Number.isFinite(t)||t<.012||t>=CLOUD_END)return null;
  // A buoyant stem rises rapidly, then detaches and drifts. Decelerate
  // at high altitude instead of letting the head grow forever.
  const front=Math.min(t,3.3),tail=Math.max(0,t-3.3);
  const ascent=front+1.52*(1-Math.exp(-tail/1.52));
  const spread=front+3.46*(1-Math.exp(-tail/3.46));
  const rise=1-Math.exp(-6.1*t);
  const height=(32+54*ascent)*rise;
  const cap=(49+19.72*spread)*rise;
  const half=(25+6.64*ascent)*rise;
  const drift=Math.min(t*t,12.25)+Math.max(0,t-3.5)*7;
  const dx=1.65*drift,dz=.74*drift;
  // By this point the stem's density has reached zero. Marching lower
  // empty air would cost samples and make the cooled cloud flicker.
  // March below the centre of an elevated fireball. The lower cut belongs
  // at ground level, not at the altitude of the detonation.
  const clearance=Math.min(106,Math.max(0,originY));
  const base=t<3.22?-8-clearance:height-half*1.5;
  const top=height+half*1.96+4;
  const radius=Math.max((57+6*t)*rise*1.24,cap*1.68+5);
  return {height,cap,half,rise,dx,dz,base,top,radius,clearance};
}
// Keep both the fireball and the point beneath it in frame. Smoothstep
// brings the shot back to the rising character before controls unlock.
export function elevatedFocus(y,t){
  const u=Math.min(1,Math.max(0,(t-1.42)/1.61));
  return Math.max(0,y)*.82*(1-u*u*(3-2*u));
}
// Conservative frustum test. The horizon, aspect and actual camera height
// determine which rising clouds are still in view, including in first person.
export function visibleCloud(cam,origin,p){
  const [x,y,z]=origin,half=(p.top-p.base)*.5;
  const centre=[x+p.dx*.5-cam.at[0],y+p.base+half-cam.at[1],z+p.dz*.5-cam.at[2]];
  const size=[p.radius+p.dx*.5,half,p.radius+p.dz*.5];
  const vertical=Math.tan(cam.fov*.5);
  for(const axis of [cam.up,cam.right]){
    const slope=axis===cam.up?vertical:vertical*cam.aspect;
    for(const s of [-1,1]){
      let far=0;
      for(let j=0;j<3;j++){
        const a=cam.forward[j]*slope+s*axis[j];
        far+=centre[j]*a+size[j]*Math.abs(a);
      }
      if(far<0)return false;
    }
  }
  return true;
}
