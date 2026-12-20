import {fractureData} from './fractureData.js';
import {sameStock} from './seams.js';
import {cleave} from './cleave.js';
import {Refill} from './refill.js';
// A rolled section shears across its web and both flanges together.
// Accept metal fittings and painted skins only on a continuous steel
// member. Leave mixed slabs and the pull-out of 1 x 1 rebar to fracture.
function shear(source,n,d,detail){
 const x=Math.abs(n[0]),y=Math.abs(n[1]),z=Math.abs(n[2]);
 const s=x>=y&&x>=z?0:y>=z?1:2,u=(s+1)%3,v=(s+2)%3;
 if(!(Math.abs(n[s])>=.001&&detail>0)||!Number.isFinite(x+y+z+d+detail))return null;
 let start=Infinity,end=-Infinity,l=Infinity,h=-Infinity,b=Infinity,t=-Infinity,steel=0;
 for(let i=0;i<source.length;i++){
  const a=source[i],m=a[6];
  if(m===11||m===30){
   const dx=a[3]-a[0],dz=a[5]-a[2];
   if(m===11&&a[4]-a[1]===1&&(dx===1||dz===1)&&dx+dz>12)return null;
   steel=Math.max(steel,a[s+3]-a[s]);
  }else if(m!==29&&m!==33&&m!==35&&m!==36&&m!==54&&m!==55)return null;
  for(let k=7;k<a.length&&k<12;k++)if(Number.isNaN(a[k]))return null;
  start=Math.min(start,a[s]);end=Math.max(end,a[s+3]);
  l=Math.min(l,a[u]);h=Math.max(h,a[u+3]);b=Math.min(b,a[v]);t=Math.max(t,a[v+3]);
 }
 const span=end-start,across=Math.max(h-l,t-b);
 if(steel<24||steel<span*.5||span<3*across)return null;
 // Limit work by cross-section, independent of the beam's length.
 // Both faces use the same eighth-cell edge. No steel becomes fines.
 const pitch=Math.ceil(Math.max(detail,across/4)),halves=[[],[]];
 // A slope shallower than half a sample across the entire section
 // makes thin parallel fins. Flatten it about the neutral axis, never
 // about each plate's centre, so a rivet and its seat agree.
 const half=pitch*Math.abs(n[s])*.5,du=Math.abs(n[u])*(h-l),dv=Math.abs(n[v])*(t-b);
 const midU=n[u]*(l+h)*.5,midV=n[v]*(b+t)*.5;
 let flatU=du<half,flatV=dv<half;
 if(source.length>1&&(!flatU||!flatV)){
  // An inclined cut across a change in section can strand a bolt head
  // or the lip of a stiffener on the wrong half. Square off at the
  // same station if a plate ends within the swept plane (plus half a tooth).
  const at=(d-midU-midV)/n[s];
  const rise=((flatU?0:du)+(flatV?0:dv))*.5/Math.abs(n[s])+.0625;
  for(let i=0;i<source.length;i++){
   const a=source[i];
   if(Math.abs(a[s]-at)<=rise||Math.abs(a[s+3]-at)<=rise){flatU=flatV=true;break;}
  }
 }
 if(flatU)d-=midU;
 if(flatV)d-=midV;
 const flat=(flatU?1<<u:0)|(flatV?1<<v:0);
 const nx=flat&1?0:n[0],ny=flat&2?0:n[1],nz=flat&4?0:n[2];
 for(let i=source.length-1;i>=0;i--){
  const a=source[i];
  const inside=d-((a[0]+a[3])*.5*nx+(a[1]+a[4])*.5*ny+(a[2]+a[5])*.5*nz);
  cleave(a,inside,0,nx,ny,nz,pitch,.125,0,halves[1],halves[0]);
 }
 return halves;
}
// One worker owns the scratch. A split, including removal of fines,
// is committed only after the complete pair of pieces fits. A larger
// input uses the general splitter without repeating any side effects.
function load(){
 try{
  const source=atob(fractureData),code=new Uint8Array(source.length);
  for(let i=0;i<source.length;i++)code[i]=source.charCodeAt(i);
  const module=new WebAssembly.Module(code);
  let runs;
  const a=new WebAssembly.Instance(module,{env:{
   stock_match:(i,j)=>+sameStock(runs[i],runs[j])
  }}).exports;
  const mem=a.memory.buffer;
  const spans=new Float64Array(mem,a.STOCK.value,8192*7);
  const input=new Uint32Array(mem,a.STOCK.value,8192*14);
  const values=new Float64Array(mem,a.LOAD.value,32768*7);
  const word=new Uint32Array(mem,a.LOAD.value,32768*14);
  const keys=new Uint32Array(mem,a.KEYS.value,32768);
  const ends=new Uint32Array(mem,a.ENDS.value,3);
  const half=new Refill;
  function take(i,end){
   for(;i<end;i++){
    const j=keys[i]*7,id=word[j*2+13];
    const original=runs[id&1073741823];
    if(id<1073741824){half.push(original);continue;}
    const row=original.slice();
    row[0]=values[j];row[1]=values[j+1];row[2]=values[j+2];
    row[3]=values[j+3];row[4]=values[j+4];row[5]=values[j+5];
    half.push(row);
   }
   return half.take();
  }
  function shed(fines,i,end){
   for(;i<end;i++){
    const j=keys[i]*7,id=word[j*2+13];
    const original=runs[id&1073741823];
    if(id<1073741824)fines.push(original);
    else fines.part(original,values[j],values[j+1],values[j+2],values[j+3],values[j+4],values[j+5]);
   }
  }
  return function divide(source,seed,detail,n,d,p,flat,fines,width){
   const count=source.length;
   let tagged=0;
   for(let i=0,j=0;i<count;i++,j+=7){
    const q=source[i];
    if(q.length>7){
     if(q[7]!==q[7]||q[8]!==q[8]||q[9]!==q[9]||q[10]!==q[10]||q[11]!==q[11])return null;
     tagged=1;
    }
    if((q[6]>>>0)!==q[6])return null;
    spans[j]=q[0];spans[j+1]=q[1];spans[j+2]=q[2];
    spans[j+3]=q[3];spans[j+4]=q[4];spans[j+5]=q[5];
    input[j*2+12]=q[6];input[j*2+13]=i;
   }
   runs=source;
   try{
    if(!a.fracture(count,seed,detail,n[0],n[1],n[2],d,p,+flat,fines?width:0,tagged))return null;
    if(fines)shed(fines,ends[1],ends[2]);
    return [take(0,ends[0]),take(ends[0],ends[1])];
   }finally{runs=null;}
  };
 }catch{return null;}
}
const divide=load();
export function splitStock(source,seed,detail,n,d,p,flat,fines,width){
 if(source.length>8192||!Number.isSafeInteger(seed)||Math.abs(seed)>4296000000)return null;
 if(!flat&&source.length&&source.length<=128){
  const pair=shear(source,n,d,detail);
  if(pair)return pair;
 }
 return divide&&divide(source,seed,detail,n,d,p,flat,fines,width);
}
