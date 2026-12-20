// Broad blasts use correlated excavation depths. Successive 1 m
// columns on the same slope share their neighbourhood. The blast centre
// and the radii of tool and foot contacts are independent of this profile.
export const CRATER_RADIUS=72, CRATER_DEPTH=14.8;
export const BASIN_PITCH=80; // units of 1/80 m, aligned with street buckets
export const tileNoise=(i,j)=>{
  let v=Math.imul(i,17431)^Math.imul(j,71693);
  v=Math.imul(v^(v>>>16),0x45d9f3b);
  return (v&65535)/65535-.5;
};
function patch(x,z){
  const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;
  const s=u*u*(3-2*u),t=v*v*(3-2*v);
  const l=tileNoise(a,b),r=tileNoise(a+1,b),h=tileNoise(a,b+1),k=tileNoise(a+1,b+1);
  return (l+(r-l)*s)*(1-t)+(h+(k-h)*s)*t;
}
export function basinCut(u,v,x,z,noise){
  const q=u*u+v*v;
  if(q>=1.13)return 0;
  const broad=patch(.067*x-.039*z,.067*z+.039*x);
  const grit=patch(.18*x+.098*z,.18*z-.098*x);
  // Taper jitter at the rim so every column stays within the
  // 1.03 support-release envelope used by the wave's frame pass.
  const edge=Math.max(.5,Math.min(1,2.1-q*1.67));
  const shape=1-q*(1+edge*(.148*broad+.064*grit+.012*noise));
  if(shape<=0)return 0;
  const rough=.049*broad+.021*grit+.006*noise;
  return Math.min(1,Math.pow(shape,1.42)*(1+Math.min(1,q*10)*rough));
}
