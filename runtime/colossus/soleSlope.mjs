// Sole samples are expressed in the foot frame. A single high edge or
// isolated hole must not tip a sixty metre body or bias the opposite foot.
export const SOLE_Z=2.25,MAX_PITCH=.44,MAX_BANK=.26;
const DX=1.62,DZ=3.2;
const limit=(v,a)=>Math.max(-a,Math.min(a,v));
const median=(a,b,c)=>Math.max(Math.min(a,b),Math.min(c,Math.max(a,b)));
function curve(t){
  t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);
}
function steady(angle){
  return angle*curve((Math.abs(angle)-.009)/.018);
}

// Rotate about the centre of the footprint, not the ankle joint. Fitting
// the projected floor under that point makes a turn keep its plant lock.
export function soleSupport(x,z,yaw,ground,lift=0,previous=null,dt=0){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const X=x+s*SOLE_Z,Z=z+c*SOLE_Z;
  const a=[];
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
    a.push(ground(X+u*DX*c+v*DZ*s,Z+v*DZ*c-u*DX*s));
  }
  // Three independent heel-to-toe chords and three independent lateral
  // chords. Ignore an outlier chord (kerb, road paint, a single gap).
  const along=median(a[6]-a[0],a[7]-a[1],a[8]-a[2])/(2*DZ);
  const across=median(a[2]-a[0],a[5]-a[3],a[8]-a[6])/(2*DX);
  const pitch=steady(limit(-Math.atan(along),MAX_PITCH));
  const bank=steady(limit(Math.atan(across*Math.cos(pitch)),MAX_BANK));
  // Relax the ankle in flight and regain the ground normal before contact.
  const load=1-curve((lift-.14)/2.84);
  const w=previous?1-Math.exp(-dt*(lift<.2?24:15)):1;
  const blend=(old,next)=>{
    const v=old+(next*load-old)*w;
    return Math.abs(v)<.00015?0:v;
  };
  const p=blend(previous?.pitch||0,pitch),b=blend(previous?.bank||0,bank);
  const slopeX=Math.tan(b)/Math.cos(p),slopeZ=-Math.tan(p);
  for(let i=0;i<9;i++)a[i]-=(i%3-1)*DX*slopeX+(Math.floor(i/3)-1)*DZ*slopeZ;
  a.sort((u,v)=>u-v);
  // Bias slightly toward solid ground on a convex edge, without balancing
  // on the highest voxel. On a flat road or plane this is exactly the fit.
  const y=a[4]+Math.min(.16,(a[6]-a[4])*.37);
  return {y,pitch:p,bank:b};
}

// Strike.dy bit 23 advertises an optional 30-bit tilt record in seed.
// Old poses and level ground retain their original wire representation.
export const TILT_BIT=1<<23;
export function packTilt(pair){
  if(!pair)return 0;
  const q=(v,m,n)=>Math.round(n*limit((v||0)/m,1))&(2*n+1);
  const leg=t=>q(t?.pitch,MAX_PITCH,127)|(q(t?.bank,MAX_BANK,63)<<8);
  return leg(pair[0])|(leg(pair[1])<<15);
}
export function unpackTilt(code){
  const read=(shift,m,n)=>limit((((code>>>shift)&(2*n+1))^(n+1))-(n+1),n)*m/n;
  return [0,15].map(k=>({pitch:read(k,MAX_PITCH,127),bank:read(k+8,MAX_BANK,63)}));
}
