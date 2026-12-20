import {box,subtract,U} from '../../aftershock-src/solid/runs.js';

// The source street extends sideways in a few places (the subway and two
// quays, up to 14 m past the normal kerb). Cut their exact footprints out
// of the added pavement. This keeps both the collision surface and the
// inventory single-valued across the join.
export function pavement(site,plan){
  const [a,b,c,d]=plan.streetBounds,[x0,x1,z0,z1]=plan.bounds;
  const masks=[];
  for(const n of site.nodes){
    if(n.kind!=='road'||n.bounds[0]>=a*U&&n.bounds[3]<=b*U)continue;
    for(const v of n.peek())if(v[6]===1&&(v[0]<a*U||v[3]>b*U))
      masks.push([v[0],-3000,v[2],v[3],2000,v[5]]);
  }
  function lay(runs,x,z,X,Z,base=false){
    for(const m of masks){
      if(m[0]>=X*U||m[3]<=x*U||m[2]>=Z*U||m[5]<=z*U)continue;
      const next=[],removed=[];
      for(const r of runs)subtract(r,m,next,removed);
      runs=next;
    }
    if(!runs.length)return;
    const n=site.add('road',runs,null,0,{pinned:true});
    if(base)n.paving=true;
    n.extended=true;
  }
  function fill(x,z,X,Z){
    // Independently editable 16 m paving pieces limit a footprint update
    // to the cells it touched, even at the far corners.
    for(let i=x;i<X;i+=16)for(let j=z;j<Z;j+=16){
      const u=Math.min(i+16,X),v=Math.min(j+16,Z);
      lay([box(i,-1.875,j,u,-1.5375,v,1),box(i,-1.5375,j,u,-.275,v,2),
        box(i,-.275,j,u,-.0875,v,16),box(i,-.0875,j,u,0,v,4)],i,j,u,v,true);
    }
  }
  fill(x0,z0,a,z1);fill(b,z0,x1,z1);fill(a,z0,b,c);fill(a,d,b,z1);
  const lots=[],pitch=plan.id===2?44:32;
  function street(x,z,X,Z,park){
    const rx=x===0||X===0?5.4:4.2,rz=z===0||Z===0?5.4:4.2;
    const l=x+rx,h=X-rx,f=z+rz,t=Z-rz,road=[];
    const add=(...args)=>road.push(box(...args));
    if(h-l>=5&&t-f>=5){
      add(l,0,f,h,.15,t,21);
      if(park)add(l+1,.15,f+1,h-1,.1875,t-1,3);
      for(const xx of [l,h-.18])add(xx,.15,f,xx+.18,.175,t,20);
      for(const zz of [f,t-.18])add(l+.18,.15,zz,h-.18,.175,zz+.18,20);
    }
    const inside=x>x0+4&&z>z0+4;
    const painted=inside&&Z-z>23&&(Math.round(X/32)+Math.round(Z/pitch))%3===0;
    // Mark both approaches to the crossing. Stop the centre dash before
    // the stripes, otherwise two paint spans share the same cells.
    const start=painted?8.5:6;
    if(z>z0+.1)for(let i=x+start;i<X-6;i+=6)add(i,0,z-.075,i+2.75,.0125,z+.075,22);
    if(x>x0+.1)for(let j=z+start;j<Z-6;j+=6)add(x-.075,0,j,x+.075,.0125,j+2.75,23);
    if(painted){
      for(let j=-6;j<6;j++){
        const a=.6125*j+.115;
        add(x+a,0,f+.39,x+a+.382,.0125,f+2.45,22);
        add(l+.39,0,z+a,l+2.45,.0125,z+a+.382,22);
      }
    }
    lay(road,x-3.8,z-3.8,X,Z);
  }
  function blocks(l,r,rows){
    for(let x=l;x<r;x+=32)for(let k=1;k<rows.length;k++){
      const z=rows[k-1],Z=rows[k],cx=x+16,cz=(z+Z)/2;
      const zone=plan.sector(cx,cz);
      const twin=plan.id===100;
      const {cx:xc,cz:zc}=plan.sectors[zone];
      const pair=twin&&Math.abs(cx-xc)===16&&cz-zc===-16;
      const quay=!twin&&Math.abs(cx)===80&&z<84&&Z> -52;
      const rail=!twin&&z< -26&&Z> -32&&Math.abs(cx)===80;
      const key=(Math.imul(x,16661)^Math.imul(z+119,21011)^12319)>>>0;
      const park=quay||Z-z<25||(!pair&&key%101<(twin?33:zone===3?28:12));
      street(x,z,x+32,Z,park);
      if(!quay&&!rail&&Z-z>=25)lots.push({cx,cz,zone,seed:key,park,pair,twin,depth:Z-z});
    }
  }
  const side=Math.round(plan.depth/(2*pitch));
  const rows=Array.from({length:2*side+1},(_,i)=>(i-side)*pitch);
  rows[0]=z0;rows[rows.length-1]=z1;
  const inner=plan.id===2?224:x1;
  blocks(-inner,a,rows);blocks(b,inner,rows);
  blocks(a,b,[...rows.filter(z=>z<c),c]);
  blocks(a,b,[d,...rows.filter(z=>z>d)]);
  // The last 22 m on each shore are fully playable. Keep the outer ring
  // road straight and give the low waterfront a different silhouette.
  if(x1>inner)for(const sign of [-1,1]){
    const L=sign<0?x0:inner,R=sign<0?-inner:x1,cx=(L+R)*.5;
    for(let j=1;j<rows.length;j++){
      const z=rows[j-1],Z=rows[j],cz=(z+Z)*.5;
      const seed=(Math.imul(L,16997)^Math.imul(j+39,38561))>>>0;
      const park=(j+(sign>0?1:0))%3!==1;
      street(L,z,R,Z,park);
      lots.push({cx,cz,zone:plan.sector(cx,cz),seed,park,pair:false,twin:false,depth:Z-z,waterfront:true});
    }
  }
  return lots;
}
