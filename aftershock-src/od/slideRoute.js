// All distances are in ship coordinates. The rider, water and tube rings use
// the same arclength along the plan view, including both tangent straights.
export const radius = 1.68;

export function ease(t) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

// Cubic centre lines with a small arc-length lookup built once for both
// the construction crew and the rider. The two paths dip under one another
// then unwind onto the same pair of dry landing aprons.
function buildRoute(lane) {
  const knots = lane
    ? [[7,98],[7,90],[7,82],[0,78],[-15,73],[-23,60],[-24,43],[-18,34],
       [-6,29],[8,29],[20,34],[24,43],[16,50],[5,43],[-4,40],[-9,47],
       [-8.5,55],[-4.3,60.3],[1.2,60.4],[5.8,57.7],[7,55.4],[7,53]]
    : [[12,98],[12,90],[12,83],[18,77],[30,75],[37,68],[37,55],[33,42],
       [24,31],[14,24],[0,23],[-9,29],[-14,41],[-14,55],[-7,67],[5,68],[12,61],[12,53]];
  const points=[];
  let length=0;
  for(let j=0;j<knots.length-1;j++){
    const a=knots[j-1]||[knots[0][0],106], b=knots[j], c=knots[j+1];
    const d=knots[j+2]||[c[0],2*c[1]-b[1]];
    for(let i=0;i<24+(j===knots.length-2?1:0);i++){
      const t=i/24;
      const coord=k=>(a[k]+4*b[k]+c[k]+3*t*(c[k]-a[k]+t*(a[k]-2*b[k]+c[k]+t*(3*(b[k]-c[k])+d[k]-a[k])/3)))/6;
      const x=coord(0),z=coord(1),prev=points[points.length-1];
      if(prev)length+=Math.hypot(x-prev.x,z-prev.z);
      points.push({x,z,length});
    }
  }
  for(let i=0;i<points.length;i++){
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const inv=1/Math.hypot(b.x-a.x,b.z-a.z);
    points[i].nx=(a.z-b.z)*inv;points[i].nz=(b.x-a.x)*inv;
  }
  return {points,length,lane,x:knots[0][0]};
}
export const routes=[buildRoute(0),buildRoute(1)];
export function route(lane){return routes[lane?1:0];}
export function frame(p,d){
  const path=p.points;
  let i=0,j=path.length-1;
  while(j>i+1){
    const k=(i+j)>>1;
    if(path[k].length>d)j=k;else i=k;
  }
  const a=path[i],b=path[j],q=(d-a.length)/(b.length-a.length);
  const nx=a.nx+(b.nx-a.nx)*q,nz=a.nz+(b.nz-a.nz)*q;
  const t=d/p.length;
  const drop=p.lane?2.65:5.35;
  // Opposed banks carry the lanes across the vista at different depths.
  // Height and derivative come from the same two eases so every join is C1.
  const low=p.lane?.37:.39,span=p.lane?.31:.30;
  const first=p.lane?7.85:7.05,last=16.65-drop-first;
  const y=61-drop*ease(d/13)-first*ease((t-low)/span)-last*ease((t-.63)/.37);
  const delta=u=>u<=0||u>=1?0:6*u*(1-u);
  const slope=-drop/13*delta(d/13)
    -(first/span*delta((t-low)/span)+last/.37*delta((t-.63)/.37))/p.length;
  return {x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q,y,nx,nz,slope};
}
export function slidePoint(t,lane=0){
  const p=route(lane),f=frame(p,Math.min(1,Math.max(0,t))*p.length);
  return [f.x,f.y,f.z];
}
