// Metres relative to the same sole centre and heading as the leg solver.
// Negative transverse coordinates always point towards the big toe.
const saturate=n=>Math.max(0,Math.min(1,n));
export const TOES=Array.from({length:5},(_,i)=>[-2.46+i*1.257,4.025-.28*i,.788-.058*i]);
export function solePressure(side,lateral,forward,noise){
  const x=lateral*side;
  // Heel, asymmetric instep, and forefoot. The depression between the
  // inner heel and ball is shallow, even on a firm stride.
  const arch=Math.exp(-.579*(forward+.964)**2);
  const medial=saturate((.54-x)*.62);
  const width=3.252+.06*forward-arch*(.184+.931*medial)-.048*Math.max(0,-1.6-forward);
  const v=(forward+.615)/4.68;
  const r=(x/width)**2+v*v*v*v;
  let load=saturate((1-r*(1+.096*noise))*2.37)*(1-.225*arch*medial*medial);
  if(forward>1.12){
    for(const [offset,z,rx] of TOES){
      const d=((x-offset)/(rx*.931))**2+((forward-z)/1.427)**2;
      if(d<1)load=Math.max(load,.887*saturate((1-d)*2.14));
    }
  }
  return load;
}
export const PRINTS=12;
// The local frame and two vertical limits are captured on contact. A new
// crater removes old footprints in its interior. The surface outlives the
// short decorative detail if a track is longer than the contact cache.
export function imprintRows(data,fx){
  const stamps=fx.prints||[];
  const count=Math.min(PRINTS,stamps.length);
  data[56]=count;
  for(let i=0;i<count;i++){
    const p=stamps[i],age=Math.max(0,(fx.tick-p.t)/60);
    data.set([p.x,p.z,Math.cos(p.yaw),Math.sin(p.yaw),p.level,p.depth,p.side*(p.heavy?2:1),age],60+8*i);
  }
}
// This is evaluated only on exposed road materials. Fractures branch
// outwards through the existing geometry, without any coplanar quads.
export const pressureMarks=/* wgsl */`
  if(dynLights.track.x>.5&&dist<198.){
    var minQ=2.56;
    var frame=vec2f(0.);
    var load=vec4f(0.);
    for(var s=0u;s<min(12u,u32(dynLights.track.x));s++){
      let row=dynLights.prints[s*2u];
      let off=o.at.xz-row.xy;
      if(dot(off,off)>196.){continue;}
      let data=dynLights.prints[s*2u+1u];
      let lower=data.x-data.y;
      if(o.at.y<lower-.59||o.at.y>data.x+2.1){continue;}
      let p=vec2f(dot(off,vec2f(row.z,-row.w))*sign(data.z),dot(off,row.wz));
      let weight=abs(data.z)>1.5;
      let loc=p/select(vec2f(3.61,5.72),vec2f(6.7,8.3),weight);
      let q=dot(loc,loc);
      if(q<minQ){minQ=q;frame=p;load=data;}
    }
    if(minQ<2.56){
      let weight=abs(load.z)>1.5;
      let r=sqrt(minQ);
      let relief=clamp((load.x-o.at.y)/load.y,0.,1.);
      let exposed=smoothstep(.013,.24,relief);
      let grain=cloudN(o.at.xz*1.37);
      let grit=cityFxHash(floor(o.at.xz*7.4));
      let local=frame+vec2f(.02);
      let angle=atan2(local.y,local.x)+3.14159;
      let number=select(11.,17.,weight);
      let strokeNoise=cloudN(frame*3.6);
      let spoke=angle*number*.159155+grain*.189+strokeNoise*.118+.117*sin(angle*5.+load.y)+.082*sin(angle*11.);
      let branch=abs(fract(spoke+.5)-.5);
      let span=cityFxHash(vec2f(floor(spoke+.5),floor(load.y*20.)));
      let band=smoothstep(.517,.84,r)*(1.-smoothstep(.844+.43*span,1.11+.44*span,r));
      let width=.021+.022*span+.008*min(2.,dist*.019);
      let turn=select(-1.,1.,span>.39);
      let fork=abs(fract(spoke+.5+turn*(r-1.)*(.78+.63*span))-.5);
      let twig=(1.-smoothstep(.002,.65*width,fork))*smoothstep(.92,1.031,r);
      let crack=band*max(.72*twig,1.-smoothstep(.006,width,branch));
      let loose=cloudN(frame*.83+vec2f(.271,1.27));
      let lip=.862+.141*grain+.138*(loose-.36)+.071*strokeNoise;
      let scuff=(1.-smoothstep(.038,.184,abs(r-lip)))*(.163+.865*loose);
      let fade=1.-smoothstep(106.,198.,dist);
      let burst=1.-smoothstep(.5,14.,load.w);
      let strength=fade*(.71+.29*burst);
      let talc=vec3f(.341,.273,.213)*(.387+.684*grain+.281*grit);
      let spoil=smoothstep(.67,.88,grit)*scuff;
      col=mix(col,talc,strength*(scuff*.34+exposed*.21+spoil*.342)*(1.-smoothstep(.85,1.37,r)));
      col*=1.-strength*max(.92*crack,exposed*(.24+.27*relief)*(1.-smoothstep(.87,1.18,r)));
      rough=mix(rough,.98,strength*max(crack,exposed));
    }
  }
`;
