import {decodeRun,rayBox} from '../../aftershock-src/solid/runs.js';
// Large sliding roofs and cars have left the standing grid. Transform the
// camera ray into the same coordinate frame as the span draw, then test
// only solid pieces, not an entire rotated bounding sphere.
export function movingSight(state,stage){
  const stock=new WeakMap();
  return function blocked(eye,dir,limit){
    const centres=state.bounds,M=stage.poses;
    if(!state.parts?.size||!M||!centres||limit<=0)return false;
    const [x,y,z]=eye,[a,b,c]=dir;
    for(const item of state.parts.values()){
      const n=item.id*4,raw=item.raw,r=centres[n+3];
      if(!(r>2.22)||!raw?.length)continue;
      const u=centres[n]-x,v=centres[n+1]-y,w=centres[n+2]-z;
      const t=u*a+v*b+w*c;
      if(t< -r||t>limit+r||u*u+v*v+w*w-t*t>r*r)continue;
      const k=n*4;
      if(k+14>=M.length)continue;
      const dx=x-M[k+12],dy=y-M[k+13],dz=z-M[k+14];
      const px=dx*M[k]+dy*M[k+1]+dz*M[k+2];
      const py=dx*M[k+4]+dy*M[k+5]+dz*M[k+6];
      const pz=dx*M[k+8]+dy*M[k+9]+dz*M[k+10];
      const ia=1/((a*M[k]+b*M[k+1]+c*M[k+2])||1e-12);
      const ib=1/((a*M[k+4]+b*M[k+5]+c*M[k+6])||1e-12);
      const ic=1/((a*M[k+8]+b*M[k+9]+c*M[k+10])||1e-12);
      let spans=stock.get(raw);
      if(!spans){
        spans=new Array(raw.length/4);
        for(let i=0;i<spans.length;i++)spans[i]=decodeRun(raw,4*i);
        stock.set(raw,spans);
      }
      for(const span of spans)if(rayBox(span,px,py,pz,ia,ib,ic,limit))return true;
    }
    return false;
  };
}
