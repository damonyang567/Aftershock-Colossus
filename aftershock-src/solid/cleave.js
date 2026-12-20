import {hash} from './matter.js';
// Split a local patch of brick or cast stone across an oblique crack.
// Solve in the steepest direction of the front. Each transverse sample
// gives one interval of sound stock and the complementary interval of
// ejecta. A big untouched interior never sees this finer grid.
const curve=t=>t*t*(3-2*t);
function strand(i,j,seed,u){
 const a=hash(i,j,seed);
 return a+(hash(i+1,j,seed)-a)*u;
}
function patch(a,lane,hx,lo,hi,mid,top,s,u,v){
 const q=a.slice();
 q[s]=lane;q[s+3]=hx;q[u]=lo;q[u+3]=hi;q[v]=mid;q[v+3]=top;return q;
}
export function cleave(a,inside,seed,nx,ny,nz,step,tooth,texture,keep,cut){
 const w=a[3]-a[0],h=a[4]-a[1],d=a[5]-a[2];
 const x=Math.abs(nx),y=Math.abs(ny),z=Math.abs(nz);
 // A blast can open a mortar joint before it chips the brick. These
 // are the three fine pitches of brickCut below 180 lattice units.
 // The seed identifies the bed, stretcher and depth even on a remnant.
 if((step===.5||step===.875||step===1.375)&&texture>=1.27&&a[11]&&(a[6]===7||a[6]===25||a[6]===26)){
  // Take depth out of the course seed for the broad notch. The front
  // and back of a stretcher split together, with a separate bond for
  // each leaf. A clipped remnant cannot lever out a full brick again.
  const sheet=a[11],depth=sheet[3]-sheet[0]>=sheet[5]-sheet[2]?2:0;
  const slip=hash(seed-Math.floor(a[depth]/9),17,137)-.5;
  const span=x*w+y*h+z*d,bond=hash(seed,177,37);
  inside+=slip*Math.min(18,span*2);
  if(bond<.42){
   const offset=(bond-.21)*Math.min(16,2.375*span);
   if(inside>offset){cut.push(a);return w*h*d;}
   keep.push(a);return 0;
  }
  // A broken stretcher leaves a larger sloping facet with a serrated
  // lip. Keep the original fine tooth along its fracture normal.
  step=step<1?step*2:2.25;texture*=1.5;
 }
 const r=(x*w+y*h+z*d)*.5+texture*1.2;
 if(inside>=r){cut.push(a);return w*h*d;}
 if(inside<=-r){keep.push(a);return 0;}
 const s=x>=y&&x>=z?0:y>=z?1:2;
 const normal=s===0?nx:s===1?ny:nz;
 if(Math.abs(normal)<.001){
  if(inside>0){cut.push(a);return w*h*d;}
  keep.push(a);return 0;
 }
 const u=(s+1)%3,v=(s+2)%3;
 const inv=1/normal,positive=inv>0,base=(a[s]+a[s+3])*.5;
 const F=base+inside*inv,du=(s===0?ny:s===1?nz:nx)*inv,dv=(s===0?nz:s===1?nx:ny)*inv;
 const l=a[s],H=a[s+3],top=a[v+3],end=a[u+3];
 const lower=positive?cut:keep,upper=positive?keep:cut;
 const flatU=!texture&&!du,flatV=!texture&&!dv;
 if(flatU&&flatV){
  const edge=Math.round(F/tooth)*tooth;
  if(edge<=l){upper.push(a);return positive?0:w*h*d;}
  if(edge>=H){lower.push(a);return positive?w*h*d:0;}
  const left=a.slice(),right=a.slice();
  left[s+3]=right[s]=edge;lower.push(left);upper.push(right);
  return (positive?edge-l:H-edge)*(end-a[u])*(top-a[v]);
 }
 const centerU=(a[u]+end)*.5,centerV=(a[v]+top)*.5;
 const fine=1/Math.max(1.5,step*3.23),coarse=1/Math.max(4.5,step*6.713);
 const min=l-texture*2,max=H+texture*2,scale=inv*texture;
 // A grazing cut often rounds every sample onto the same outer face.
 // Defer those complete lanes until an edge really enters the patch.
 // An intact or wholly detached patch then needs no temporary rows.
 const oldKeep=keep.length,oldCut=cut.length;
 let removed=0,pending=true,boundary=0;
 for(let low=a[u];low<end;){
  const high=flatU?end:Math.min(end,(Math.floor(low/step)+1)*step),cx=(low+high)*.5;
  const start=F-du*(cx-centerU);
  // Around a lip, several samples share the same two lattice rows.
  // Retain their interpolants in scalars. Keep the original operation
  // order so the staged cut rounds to the same teeth as the worker.
  const x0=cx*coarse,i0=Math.floor(x0),u0=curve(x0-i0);
  const x1=cx*fine,i1=Math.floor(x1),u1=curve(x1-i1),gx=Math.floor(cx*8);
  let j0=NaN,j1=NaN,a0=0,b0=0,a1=0,b1=0;
  let k=a[v],prev=l,at=k;
  while(k<top){
   const next=flatV?top:Math.min(top,(Math.floor(k/step)+1)*step),cy=(k+next)*.5;
   const f=start-dv*(cy-centerV);
   let t=f;
   if(texture&&f>=min&&f<max){
    const y0=cy*coarse,y1=cy*fine,p=Math.floor(y0),q=Math.floor(y1);
    if(j0!==p){
     a0=j0+1===p?b0:strand(i0,p,seed,u0);
     b0=strand(i0,p+1,seed,u0);j0=p;
    }
    if(j1!==q){
     a1=j1+1===q?b1:strand(i1,q,seed+149,u1);
     b1=strand(i1,q+1,seed+149,u1);j1=q;
    }
    const v0=curve(y0-p),v1=curve(y1-q);
    const f0=(1-v0)*a0+v0*b0-.5,f1=(1-v1)*a1+v1*b1-.5;
    const grit=hash(gx,Math.floor(cy*8),seed+321)-.5;
    t+=scale*(1.12*f0+.687*f1+.29*grit);
   }
   const edge=Math.max(l,Math.min(H,Math.round(t/tooth)*tooth));
   if(pending){
    if(low===a[u]&&k===a[v]){
     // At the origin, different lanes may carry different zero signs.
     boundary=edge;pending=edge!==0&&(edge===l||edge===H);
    }else if(edge!==boundary){
     const out=boundary===H?lower:upper;
     for(let t=a[u];t<low;){
      const next=Math.min(low,(Math.floor(t/step)+1)*step);
      out.push(patch(a,l,H,t,next,a[v],top,s,u,v));t=next;
     }
     pending=false;
    }
   }
   if(k>a[v]&&edge!==prev){
    if(prev>l)lower.push(patch(a,l,prev,low,high,at,k,s,u,v));
    if(prev<H)upper.push(patch(a,prev,H,low,high,at,k,s,u,v));
    removed+=(positive?prev-l:H-prev)*(high-low)*(k-at);at=k;
   }
   prev=edge;k=next;
  }
  if(!pending){
   if(prev>l)lower.push(patch(a,l,prev,low,high,at,top,s,u,v));
   if(prev<H)upper.push(patch(a,prev,H,low,high,at,top,s,u,v));
  }
  removed+=(positive?prev-l:H-prev)*(high-low)*(top-at);
  low=high;
 }
 if(pending)(boundary===H?lower:upper).push(a);
 else if(!removed){keep.length=oldKeep;keep.push(a);}
 else if(removed===w*h*d){cut.length=oldCut;cut.push(a);}
 return removed;
}

// Implicit aggregate field and its analytic gradient. Neighbouring
// patches use the same 3-D samples, regardless of each run's bounds.
// A disordered edge is continuous over a corner or across a floor.
export function grainField(out,x,y,z,period,amplitude,seed){
 const step=1/period;
 x*=step;y*=step;z*=step;
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
 x-=i;y-=j;z-=k;
 const f=curve(x),g=curve(y),h=curve(z);
 const a=hash(seed+i,j,k),b=hash(seed+i+1,j,k),c=hash(seed+i,j+1,k),d=hash(seed+i+1,j+1,k);
 const e=hash(seed+i,j,k+1),l=hash(seed+i+1,j,k+1),m=hash(seed+i,j+1,k+1),n=hash(seed+i+1,j+1,k+1);
 const A=a+(b-a)*f,B=c+(d-c)*f,C=e+(l-e)*f,D=m+(n-m)*f;
 const p=A+(B-A)*g,q=C+(D-C)*g;
 const r=(b-a)*(1-g)+(d-c)*g,s=(l-e)*(1-g)+(n-m)*g;
 const t=6*amplitude*step;
 out[0]-=t*x*(1-x)*(r+(s-r)*h);
 out[1]-=t*y*(1-y)*((B-A)*(1-h)+(D-C)*h);
 out[2]-=t*z*(1-z)*(q-p);
 out[3]+=amplitude*(p+(q-p)*h-.5);
}
