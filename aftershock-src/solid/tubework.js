// Stock and tooling for the west-facing workshop and mail trolley.
// Heights and bores travel with the cuttable rows. The shape description
// stays small enough to send through the stone worker after a wall edit.
import {dims} from './runs.js';
import {hash} from './matter.js';
import {cylinder} from './kit.js';
import {courtForm} from './armillary.js';
import {canvasForm} from './marketCanvas.js';
import {bicycleForm} from './bicycle.js';
function centre(stock){
 const a=dims(stock);
 return {x:(a[0]+a[3])/160,y:(a[1]+a[4])/160,z:(a[2]+a[5])/160};
}
// An upright may lean across the rack. A horizontal stub has its open
// end towards the street. The collision stock keeps the bore open too.
export function tube(d,parts,x,y,z,r,h,lean=0,horizontal=false,m=24){
 const stock=[],steps=Math.max(1,Math.ceil(Math.abs(lean)/.025)),pipe=m===24;
 function wall(l,b,k,u,t,f){
  const a=horizontal?d(l,k,b,u,f,t,m):d(l,b,k,u,t,f,m);
  a[8]=pipe?.136:m===37?.42:m===11?.115:.22;stock.push(a);
 }
 const base=horizontal?z:y,w=horizontal?y:z;
 for(let j=0;j<steps;j++){
  const l=x+lean*(j+.5)/steps,b=base+h*j/steps,t=base+h*(j+1)/steps;
  if(pipe){
   const inner=r-.0125;
   wall(l-r,b,w-r,l+r,t,w-inner);wall(l-r,b,w+inner,l+r,t,w+r);
   wall(l-r,b,w-inner,l-inner,t,w+inner);wall(l+inner,b,w-inner,l+r,t,w+inner);
  }else wall(l-r,b,w-r,l+r,t,w+r);
 }
 const a=dims(stock),p=centre(stock);
 if(horizontal)p.x=a[3]/80;
 else{p.y=a[1]/80;p.z-=lean*.5;}
 parts.push({stock,...p,m,r,lean,horizontal,h:(horizontal?a[3]-a[0]:a[4]-a[1])/80});
}
export function hose(d,parts,x,y,z,r,b){
 const stock=[];
 cylinder((l,k,v,u,t,f,m)=>{
  const a=d(l,v,k,u,f,t,m);a[8]=.316;stock.push(a);
 },x,z-b,y,r+b,2*b,32,18,r-b);
 parts.push({stock,...centre(stock),r,b,m:32});
}
const dies=new WeakMap();
export function turnTube(part){
 if(part.die)return part.die;
 // Yacht fairings are already lofted in Miami's worker.
 if(part.marine)return part.marine;
 if(part.cycle!==undefined)return bicycleForm(part);
 if(part.garden)return courtForm(part);
 if(dies.has(part))return dies.get(part);
 if(part.canvas){const form=canvasForm(part);dies.set(part,form);return form;}
 const {r,b,m,h,lean,horizontal}=part,points=[],faces=[];
 const point=(x,y,z,u,v,w)=>points.push([x,y,z,Math.round(127*u),Math.round(127*v),Math.round(127*w)])-1;
 const circle=(n,at)=>Array.from({length:n},(_,i)=>{
  const a=Math.PI*2*i/n;return at(Math.cos(a),Math.sin(a));
 });
 function strip(a,b,m){
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;faces.push([a[i],a[j],b[j],b[i],m]);}
 }
 if(part.opal){
  // The octagonal brass cup and its rolled lip turn half a facet
  // apart. Together they give the visible shoulder sixteen stations,
  // leaving the same twenty vertices for the complete closed fitting.
  const cup=circle(8,(c,s)=>{
   const u=.923879533*c-.382683432*s,v=.382683432*c+.923879533*s;
   return point(u*r,v*h*.5,0,.924*u,.924*v,-.382);
  });
  const lip=circle(8,(c,s)=>point(.992*r*c,.496*h*s,.42*h,.993*c,.993*s,.12));
  const tip=circle(4,(c,s)=>point(.418*r*c,.209*h*s,h,.41*c,.41*s,.912));
  strip(cup,lip,m);
  for(const j of [0,2]){
   const i=2*j;
   faces.push([lip[i],lip[i+1],tip[j+1],tip[j],m],
    [lip[i+2],lip[i+3],tip[j+1],lip[i+1],m],
    [lip[i+3],lip[(i+4)%8],tip[(j+2)%4],tip[j+1],m]);
  }
  faces.push([...tip,m],[cup[0],cup[7],cup[6],cup[5],m],
   [cup[0],cup[5],cup[4],cup[3],m],[cup[0],cup[3],cup[2],cup[1],m]);
 }else if(part.seat){
  // The upholstered shoulder rolls under the piping. A bank keeps
  // three independent blanks, so a cut takes only its own cover off.
  const outline=[[-r,0,-.98,-.18],[r,0,.98,-.18],[r,h-.1,.94,.34],
   [r-.1,h,.34,.94],[.1-r,h,-.34,.94],[-r,h-.1,-.94,.34]];
  let back;
  for(const end of [0,1]){
   const sign=end?1:-1;
   const row=outline.map(([x,y,u,v])=>point(x,y,end*part.depth,u*.98,v*.98,.2*sign));
   if(end)strip(back,row,m);else back=row;
   const cap=outline.map(([x,y,u,v])=>point(x,y,end*part.depth,u*.21,v*.21,.977*sign));
   if(!end)cap.reverse();
   faces.push([cap[0],cap[1],cap[2],cap[5],m],[cap[2],cap[3],cap[4],cap[5],m]);
  }
 }else if(b){
  const rows=circle(24,(c,s)=>circle(6,(u,v)=>point(c*(r+b*u),s*(r+b*u),-b*v,c*u,s*u,-v)));
  for(let i=0;i<rows.length;i++)strip(rows[i],rows[(i+1)%rows.length],m);
 }else{
  const len=Math.hypot(h,lean),dx=lean/len,dy=h/len;
  const n=part.sides||(m===37?12:8);
  // A plane perpendicular to the stock, also on the leaning lengths.
  // The bottom only just touches the bin and the lip is cut square.
  function ring(end,rad,out,along,count=n){
   const lift=Math.abs(dx)*r;
   return circle(count,(c,s)=>horizontal?point(c*rad,s*rad,h*end,out*c,out*s,along):
    point(lean*end+dy*c*rad,lift+(h-2*lift)*end-dx*c*rad,-rad*s,
     out*dy*c+along*dx,along*dy-out*dx*c,-out*s));
  }
  if(m===24){
   // Move two stations from the sheltered heel to the open mouth.
   // Both walls use the same diagonals, including the two fans where
   // the extra segments meet the heel. Reverse only the bore's winding.
   function barrel(a,b,metal,inside){
    const face=(i,j,k,l)=>faces.push(inside?[i,l,k,j,metal]:[i,j,k,l,metal]);
    for(let u=0,v=0;u<8;u+=4,v+=6){
     face(a[u],a[u+1],b[v+1],b[v]);
     face(a[u+1],a[u+2],b[v+2],b[v+1]);
     face(a[u+2],b[v+4],b[v+3],b[v+2]);
     face(a[u+3],b[v+5],b[v+4],a[u+2]);
     face(a[(u+4)%8],b[(v+6)%12],b[v+5],a[u+3]);
    }
   }
   const age=hash(Math.round(part.z*80),Math.round(h*80),Math.round(part.x*80));
   const inner=r-(.0013+r*(.046+.026*age));
   const heel=ring(0,r,1,0,8),mouth=ring(1,r,1,0,12);
   const deep=ring(0,inner,-1,0,8),bore=ring(1,inner,-1,0,12);
   // Roll the highlight across the sawn edge without bending the long
   // wall normals. Vertex tints stay in the stock's frame when lifted.
   const lip=ring(1,r,.53,.848,12),cut=ring(1,inner,-.43,.903,12);
   for(let j=0;j<12;j++){
    const rub=Math.cos(Math.PI*(j/6-2*age));
    if(rub<.38)points[mouth[j]][6]=(24^30)|(age>.62?128:192);
    if(rub>.64)points[lip[j]][6]=55^54;
    points[cut[j]][6]=(55^(rub<-.38?30:24))|192;
    // The black palette entry mutes reflected light inside the bore.
    points[bore[j]][6]=(29^0)|(rub>.31?64:128);
   }
   for(const i of deep)points[i][6]=(29^0)|192;
   barrel(heel,mouth,24,false);barrel(deep,bore,29,true);
   strip(lip,cut,55);
   strip(ring(0,inner,0,-1,8),ring(0,r,0,-1,8),24);
  }else{
   strip(ring(0,r,1,0),ring(1,r,1,0),m);
   for(const end of [0,1]){
    const edge=ring(end,r,0,end?1:-1);
    if(!end)edge.reverse();
    for(let i=1;i<n-2;i+=2)faces.push([edge[0],edge[i],edge[i+1],edge[i+2],m]);
   }
  }
 }
 const die={points,faces};dies.set(part,die);return die;
}
