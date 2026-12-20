// A crack in a floor starts near the load or the weakest remaining
// section. Trace it once through the full sandwich. Chips, concrete,
// finish and rebar share that trace, even across old tool cuts.
import {U,dims,count} from './runs.js';
import {limit,hash,sequence} from './matter.js';
import {seams} from './seams.js';
import {Refill} from './refill.js';
const near=new Refill,far=new Refill;
function ridge(k,seed,num){
 const j=Math.floor(k),t=k-j;
 const p=hash(j,seed,num),q=hash(j+1,seed,num);
 return (p+(q-p)*t)*2-1;
}
function split(runs,seed,origin,loose,span,band,branch){
 const b=dims(runs),r=sequence(seed);
 const dx=b[3]-b[0],dz=b[5]-b[2];
 const k=band?band.axis:dx>dz?0:2,u=2-k;
 const w=b[k+3]-b[k],v=b[u+3]-b[u];
 const length=Math.min(w,v);
 if(v<21||w<64||length<19)return null;
 const middle=(b[k]+b[k+3])*.5,along=(b[u]+b[u+3])*.5;
 let at=middle+(r()-.5)*.308*w,centre=along;
 if(band)at=band.at;
 else if(origin){
  const m=limit(origin[k]*U,b[k]+w*.21,b[k+3]-.21*w);
  at+=.62*(m-at);
  centre=limit(origin[u]*U,b[u]+v*.21,b[u+3]-.21*v);
 }
 const angle=(r()<.5?1:-1)*(.12+r()*.427)*(band?.44:branch?1.4:1);
 const pitch=Math.max(5,Math.ceil(v/36)),n=Math.ceil(v/pitch);
 const widen=limit(span,1.5,Math.min(w*.044,11.4));
 const bend=(r()-.5)*.71,top=band?band.top:b[4],base=top-11;
 const tooth=Math.min(32,length*(band?.055:.119));
 const grain=7+r()*16;
 const knots=new Float64Array(n*4);
 const margin=Math.max(9,w*(branch?.074:.102));
 let lower=1e8,upper=-1e8;
 for(let i=0;i<n;i++){
  const j=i*4,h=b[u]+(i+.5)*pitch,d=h-centre;
  const a=ridge((h+grain)/83,seed,5),c=ridge(h/26,seed,3);
  const off=d*angle+tooth*(.84*a+.338*c+.151*ridge(h/10,seed,8));
  const m=limit(at+off,b[k]+margin,b[k+3]-margin);
  const broad=ridge(h/34,seed,12),grit=hash(h*3,b[1],seed);
  const gap=widen*(.574+.414*broad+.324*grit);
  const left=gap*(.58+hash(seed,h*5,1)*.965);
  const right=gap*(.58+hash(seed,h*5,2)*.965);
  knots[j]=m;knots[j+1]=left;knots[j+2]=right;
  knots[j+3]=bend+.28*c;
  lower=Math.min(lower,m-left-24);upper=Math.max(upper,m+right+24);
 }
 near.begin();far.begin();
 function slice(q,a,z,i,j,d,f,target){
  if(!(z>a&&j>i&&f>d))return;
  if(target===loose){
   if(k===0)loose.part(q,a,d,i,z,f,j);else loose.part(q,i,d,a,j,f,z);
   return;
  }
  const p=q.slice();p[k]=a;p[k+3]=z;p[u]=i;p[u+3]=j;p[1]=d;p[4]=f;
  target.push(p);
 }
 function trace(q){
  const a=q[k],z=q[k+3],s=q[u],t=q[u+3],d=q[1],f=q[4],m=q[6];
  if(z<=lower){near.push(q);return;}
  if(a>=upper){far.push(q);return;}
  const rod=m===11||m===29||m===24,release=loose&&!rod;
  const start=Math.floor((s-b[u])/pitch),end=Math.min(n,Math.ceil((t-b[u])/pitch));
  if(rod&&z-a>10&&t-s<=2.1&&f-d<2.1){
   // Pull-out is possible only along the rod's axis. Keep the whole
   // projecting length on its parent side, down to the last cell.
   const j=start*4,r=hash(q[0]+seed,q[1],q[2]);
   const mid=knots[j]+knots[j+3]*limit((d+f)*.5-base,-25,16);
   if(mid<=a){far.push(q);return;}
   if(mid>=z){near.push(q);return;}
   const cut=limit(Math.round(mid+(r<.5?-1:1)*(.119+.71*Math.abs(r-.5))*U),a,z);
   slice(q,a,cut,s,t,d,f,near);slice(q,cut,z,s,t,d,f,far);
   return;
  }
  const shatter=release&&m===6&&f-d>17;
  const split=shatter?Math.floor((d+f)*.5):f;
  for(let h=0;h<2;h++){
   const y=h?split:d,y1=h?f:split;
   if(!(y1>y))continue;
   const bevel=limit((y+y1)*.5-base,-25,16);
   const skin=release&&(m!==6||y>=top-4||y1<=top-16);
   const chew=skin?1.39:1;
   let head=s,prevL=0,prevR=0;
   for(let i=start;i<=end;i++){
    const j=4*i,tail=i===end? t:b[u]+i*pitch;
    let l=0,h=0;
    if(i<end){
     const x=knots[j]+bevel*knots[j+3];
     l=limit(Math.round(release?x-knots[j+1]*chew:x),a,z);
     h=limit(Math.round(release?x+knots[j+2]*chew:x),a,z);
    }
    if(i>start&&(l!==prevL||h!==prevR||i===end)){
     slice(q,a,prevL,head,tail,y,y1,near);
     if(prevL<prevR)slice(q,prevL,prevR,head,tail,y,y1,loose);
     slice(q,prevR,z,head,tail,y,y1,far);head=tail;
    }
    prevL=l;prevR=h;
   }
  }
 }
 for(const q of runs)trace(q);
 return [near.take(),far.take()];
}
export function tear(runs,num,seed,point,loose,width,band=null){
 const groups=[runs],weights=[size(runs)];
 for(let j=1;j<num;j++){
  let k=0;
  for(let i=1;i<groups.length;i++)if(weights[i]>weights[k])k=i;
  if(weights[k]<4000)break;
  const start=loose?loose.n:0;
  const pair=split(groups[k],seed+8167*j,j===1?point:null,loose,width*(j===1?1:.76),band,j>1);
  if(!pair)break;
  const a=size(pair[0]),b=size(pair[1]);
  if(Math.min(a,b)<weights[k]*.047||a+b<weights[k]*.731){
   if(loose)loose.back(start);
   break;
  }
  groups[k]=pair[0];groups.push(pair[1]);weights[k]=a;weights.push(b);
 }
 for(let i=0;i<groups.length;i++)if(groups.length>1&&groups[i].length>46)groups[i]=seams(groups[i]);
 return groups;
}
function size(runs){
 let v=0;for(const a of runs)v+=count(a);return v;
}
