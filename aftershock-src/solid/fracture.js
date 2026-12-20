import {splitStock} from './cleaving.js';
import {U,count,dims} from './runs.js';
import {seams} from './seams.js';
import {hash,sequence,transparent} from './matter.js';
// Bisect the local solid against the equidistant plane of a pair of
// displaced fracture sites. Only a run that straddles the plane is
// refined. Both pieces receive complementary cells from a single pass.
export function fracture(runs,seed,detail=4,contact=null,fines=null,strip=0,band=null){
 const b=dims(runs),w=[b[3]-b[0],b[4]-b[1],b[5]-b[2]];
 const axis=w[1]>w[0]&&w[1]>w[2]?1:w[0]>w[2]?0:2;
 const r=sequence(seed),q=(axis+1)%3,u=(axis+2)%3;
 const n=[0,0,0];n[axis]=1;
 n[q]=(r()-.5)*1.08;n[u]=(r()-.5)*1.08;
 const flat=transparent(runs[0][6]),p=flat?1:Math.min(5,Math.max(1,w[axis]/36));
 const c=[b[0]+w[0]*.5,b[1]+w[1]*.5,b[2]+w[2]*.5];
 c[axis]+=w[axis]*(r()-.5)*.34;
 if(contact)for(let k=0;k<3;k++)c[k]+=.52*(Math.min(b[k]+.82*w[k],Math.max(b[k]+.18*w[k],contact[k]*U))-c[k]);
 if(band){
  const k=band.axis,j=2-k;
  n[k]=1;n[j]=(r()-.5)*.199;n[1]=(r()-.5)*.62;
  c[k]=band.at;c[j]=(b[j]+b[j+3])*.5;c[1]=band.top-band.neutral*U;
 }
 const d=n[0]*c[0]+n[1]*c[1]+n[2]*c[2];
 const direct=splitStock&&splitStock(runs,seed,detail,n,d,p,flat,fines,strip);
 if(direct)return direct;
 const halves=[[],[]],stack=runs.slice();
 let iterations=0;
 while(stack.length){
  const a=stack.pop();
  const x=(a[0]+a[3])*.5,y=(a[1]+a[4])*.5,z=(a[2]+a[5])*.5;
  const dx=a[3]-a[0],dy=a[4]-a[1],dz=a[5]-a[2];
  const s=x*n[0]+y*n[1]+z*n[2]-d;
  const wx=Math.abs(dx*n[0]),wy=Math.abs(dy*n[1]),wz=Math.abs(dz*n[2]);
  const width=fines&&a[6]!==11&&a[6]!==29&&a[6]!==24?strip:0;
  const reach=(wx+wy+wz)*.5+p*.77+width*1.66;
  if(a[6]===11&&dy===1&&(dx===1||dz===1)&&dx+dz>12){
   // Tensile steel pulls through a broken face before yielding. Split
   // where it loses purchase. Both pieces retain the whole pull-out.
   const k=dx>dz?0:2;
   const t=hash(a[0]+seed,a[1],a[2]),h=k===0?x:z;
   const cross=Math.abs(n[k])>.01?h-s/n[k]:1e6;
   if(cross>a[k]&&cross<a[k+3]){
    const cut=Math.round(cross+(t<.5?-1:1)*(.123+Math.abs(t-.5)*.893)*U);
    const side=+(n[k]<0);
    if(cut<=a[k])halves[1-side].push(a);
    else if(cut>=a[k+3])halves[side].push(a);
    else{
     const l=a.slice(),r=a.slice();l[k+3]=cut;r[k]=cut;
     halves[side].push(l);halves[1-side].push(r);
    }
    continue;
   }
  }
  if(Math.abs(s)>reach){halves[+(s>0)].push(a);continue;}
  const step=iterations++<5000?detail:detail*3;
  const kx=dx<=step?0:wx,ky=dy<=step?0:wy,kz=dz<=step?0:wz;
  const k=kx>=ky&&kx>=kz?0:ky>=kz?1:2;
  if(kx+ky+kz<step*.18||iterations>18000){
   const noise=flat?0:(hash(seed+(x>>3),y>>3,z>>3)-.5)*p+(hash(x>>1,seed+(y>>1),z>>1)-.5)*.54*p;
   // Crushing breaks off the brittle cover on both sides of a
   // crack. Keep tension steel continuous past the exposed surface.
   // Ejected chips are taken from the solid, never added on top.
   const ridge=.58+hash((x>>4)-seed,y>>3,z>>4)*.87;
   if(width&&Math.abs(s-noise)<width*ridge)fines.push(a);
   else halves[+(s>noise)].push(a);
   continue;
  }
  const at=Math.floor((a[k]+a[k+3])*.5);
  if(at<=a[k]||at>=a[k+3]){halves[+(s>0)].push(a);continue;}
  const l=a.slice(),h=a.slice();l[k+3]=at;h[k]=at;stack.push(l,h);
 }
 for(let i=0;i<2;i++)if(halves[i].length>66)halves[i]=seams(halves[i]);
 return halves;
}
export function pieces(runs,amount,seed,pitch=5,contact=null,fines=null,strip=0){
 const out=[runs];
 const volume=g=>{let t=0;for(const a of g)t+=count(a);return t;};
 const sizes=[volume(runs)];
 for(let i=1;i<amount;i++){
  let k=0;for(let j=1;j<out.length;j++)if(sizes[j]>sizes[k])k=j;
  if(sizes[k]<32)break;
  const before=fines?fines.n:0;
  const [a,b]=fracture(out[k],seed+1459*i,pitch,i===1?contact:null,fines,strip);
  if(!a.length||!b.length){if(fines)fines.back(before);sizes[k]=0;continue;}
  out[k]=a;out.push(b);sizes[k]=volume(a);sizes.push(volume(b));
 }
 return out;
}
