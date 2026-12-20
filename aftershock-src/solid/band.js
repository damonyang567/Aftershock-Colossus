// A released slab can fail a second time. The least expensive crack
// depends on the concrete and *anchored* bars still crossing each cut,
// rather than on the depth of the beam in the undamaged floor plan.
import {hash} from './matter.js';
import {S,U} from './runs.js';
// Exposed floor bays are still reinforced slabs after their last
// column parts. Keep their bending path through later ground impacts.
export function spanning(unit){
 if(!unit||(unit.kind!=='slab'&&unit.kind!=='plate'))return false;
 if(unit.girder>.44)return true;
 const runs=unit.runs;
 for(let i=0;i<runs.length;i++)if(runs[i][6]===6)return true;
 return false;
}
let profile=new Float64Array(1024);
function crown(bounds,runs){
 if(runs.length===1)return bounds[4];
 const bottom=bounds[1],h=(bounds[4]-bottom)*8;
 if(h>=profile.length)profile=new Float64Array(h+1);
 profile.fill(0,0,h+1);
 let layers=h;
 for(let i=0;i<runs.length;i++){
  const a=runs[i],m=a[6];
  if(m!==5&&m!==6&&m!==11&&m!==43)continue;
  const area=(a[3]-a[0])*(a[5]-a[2]),lo=(a[1]-bottom)*8,hi=(a[4]-bottom)*8;
  layers|=lo|hi;
  profile[lo]+=area;profile[hi]-=area;
 }
 // Between aligned layer boundaries the area cannot change. Take the
 // upper edge of each interval to preserve the highest equal peak.
 const stride=layers&7?1:8;
 let top=0,peak=0;
 for(let sum=0,i=0;i<h;i+=stride){
  sum+=profile[i];
  if(sum>=peak){top=i+stride;peak=sum;}
 }
 return bottom+top*.125;
}
// Sections are evaluated in metres about their own neutral axes.
// The costs represent crushing of the web, hinge rotation and bond
// slip of whatever tension steel is still anchored to both halves.
const atArr=new Float64Array(17),bDiff=new Float64Array(17),bPart=new Float64Array(17);
const areaArr=new Float64Array(17),mArr=new Float64Array(17),m2Arr=new Float64Array(17);
const barsArr=new Float64Array(17),highArr=new Float64Array(17),lowArr=new Float64Array(17);
export function weakest(b){
 const bounds=b.bounds;
 if(bounds[3]-bounds[0]<2.55*U&&bounds[5]-bounds[2]<2.55*U)return null;
 const runs=b.runs,nRuns=runs.length;
 const top=crown(bounds,runs),depth=b.units[0].girder||.44;
 const low=top-Math.round(depth*U);
 const point=b.crack;
 let axis=-1,score=Infinity,bestAt=0,bestArea=0,bestSection=0,bestBars=0,bestNeutral=0,bestSize=0;
 for(let k=0;k<=2;k+=2){
  const start=bounds[k],size=bounds[k+3]-start,j=2-k;
  if(size<2.55*U)continue;
  const origin=(point?(k?point.z:point.x):(k?b.cz:b.cx))*U;
  for(let i=0;i<=16;i++)atArr[i]=Math.floor(start+size*(.1925+i*.0384375))+.5;
  bDiff.fill(0);bPart.fill(0);areaArr.fill(0);mArr.fill(0);m2Arr.fill(0);barsArr.fill(0);
  highArr.fill(1e6);lowArr.fill(-1e6);
  const at0=atArr[0],at16=atArr[16],invStep=1/(size*.0384375);
  for(let r=0;r<nRuns;r++){
   const a=runs[r],lo=a[k],hi=a[k+3];
   if(lo>=at16)continue;
   const dj=a[j+3]-a[j],dy=a[4]-a[1];
   // The nominal stride is at least 7.84 cells. Rounding to the
   // nearest sample absorbs the sub-cell error from flooring each
   // cut. One comparison selects the side, even at an exact tie.
   let i0=0;
   if(lo>=at0){
    i0=((lo-at0)*invStep+.5)|0;
    i0+=Number(atArr[i0]<=lo);
   }
   let i1=17;
   if(hi<=at16){
    if(hi<=atArr[i0]){bDiff[i0]+=(hi-lo)*dj*dy;continue;}
    i1=((hi-at0)*invStep+.5)|0;
    i1+=Number(atArr[i1]<hi);
    bDiff[i1]+=(hi-lo)*dj*dy;
   }
   const faceArea=dj*dy;
   const h0=(top-Math.min(a[4],top))*S,h1=(top-Math.max(a[1],low))*S;
   const mat=a[6];
   const solid=h1>h0&&(mat===11||mat===6||mat===5||mat===43);
   if(solid){
    const h=h1-h0,y=(h1+h0)*.5,w=dj*S*h,wy=w*y,wm2=w*(y*y+h*h/12);
    if(mat===11){
     // If both outer cuts have full anchorage, so does every cut
     // between them. Still sum each bar in original run order.
     if((atArr[i0]-lo)*S>=.34&&(hi-atArr[i1-1])*S>=.34){
      for(let i=i0;i<i1;i++)barsArr[i]+=w;
     }else for(let i=i0;i<i1;i++){
      const at=atArr[i];
      barsArr[i]+=w*Math.min(1,Math.min(at-lo,hi-at)*S/.34);
     }
    }
    for(let i=i0;i<i1;i++){
     bPart[i]+=(atArr[i]-lo)*faceArea;
     areaArr[i]+=w;mArr[i]+=wy;m2Arr[i]+=wm2;
     if(h0<highArr[i])highArr[i]=h0;
     if(h1>lowArr[i])lowArr[i]=h1;
    }
   }else{
    for(let i=i0;i<i1;i++)bPart[i]+=(atArr[i]-lo)*faceArea;
   }
  }
  let cumBefore=0;
  for(let i=0;i<=16;i++){
   cumBefore+=bDiff[i];
   const before=cumBefore+bPart[i],area=areaArr[i];
   const part=before/b.cells;
   if(part<.176||part>.824||area<.00001)continue;
   const at=atArr[i],m=mArr[i],m2=m2Arr[i],bars=barsArr[i];
   const neutral=m/area;
   const section=Math.max(0,m2-neutral*m)/Math.max(.0125,neutral-highArr[i],lowArr[i]-neutral);
   // A deep beam still carries a long confined compression zone.
   // In a thin, unconfined topping, cover spall leaves a short
   // hinge. Pay for crushing, plastic rotation and pull-out of the
   // surviving anchored lengths before separating the pieces.
   const cost=depth>.44?346000*area+15100000*section+143000000*bars:
    6150*area+160000*section+2630000*bars;
   const balance=4*part*(1-part);
   const distance=Math.abs(at-origin)/size;
   const condition=.92+.16*hash(Math.floor(at),top,k);
   const fraction=cost*condition*(1+.78*distance*distance)/(.29+.71*balance);
   if(fraction<score){
    score=fraction;axis=k;bestAt=at;bestArea=area;bestSection=section;
    bestBars=bars;bestNeutral=neutral;bestSize=size;
   }
  }
 }
 return axis<0?null:{axis,at:bestAt,area:bestArea,section:bestSection,bars:bestBars,top,neutral:bestNeutral,
  span:bestSize*S,energy:score,limit:Math.max(depth>.44?13.8:1.29,score/b.kg)};
}
export function ligament(b){
 if(b.band===undefined)b.band=weakest(b);
 return b.band;
}
