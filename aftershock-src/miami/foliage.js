import {pieces} from '../solid/fracture.js';
import {carve} from '../solid/lattice.js';
import {count,distance2,U} from '../solid/runs.js';
import {plant} from '../solid/matter.js';

// A foliage span is the stalk of one spray, not a block of solid wood.
// Refining a nick in a frond as if it were masonry sprouts thousands of
// duplicate fronds. Sever a touched spray whole, as the drill already does.
// Wood, pots and anything else sharing the patch retain their exact cut.
export function sprayCut(runs,point,radius,seed,mode,detail,chaff=null){
 let i=0;
 while(i<runs.length&&!plant(runs[i][6]))i++;
 if(i===runs.length)return null;
 const core=runs.slice(0,i),cut=[],kept=[];
 const [x,y,z]=point,reach=U*radius*(mode===1?1:mode===2?.93:1.18);
 let cells=0;
 for(;i<runs.length;i++){
  const a=runs[i];
  if(!plant(a[6])){core.push(a);continue;}
  if(distance2(a,x*U,y*U,z*U)<reach*reach){cut.push(a);cells+=count(a);}
  else kept.push(a);
 }
 const result=carve(core,point,radius,seed,mode,detail,null,0,false,chaff);
 if(!result.cells&&!cells)return {keep:runs,cut:[],cells:0};
 return {keep:result.keep.concat(kept),cut:result.cut.concat(cut),cells:result.cells+cells};
}

// A detached palm still has one spray per rib interval. When the trunk
// breaks on landing, fracture just the wood. Cutting the air between the
// pins as masonry would grow a fresh bank of leaves on every fragment.
export function palmPieces(runs,amount,seed,pitch,point,fines,strip){
 let i=runs.length-1;
 while(i>=0&&((runs[i][9]>>4)!==102||!plant(runs[i][6])))i--;
 if(i<0)return pieces(runs,amount,seed,pitch,point,fines,strip);
 const core=[],ribs=[];
 for(const a of runs){
  if((a[9]>>4)===102&&plant(a[6]))(ribs[a[9]&15]??=[]).push(a);
  else core.push(a);
 }
 if(!core.length)return [runs];
 const parts=pieces(core,amount,seed,pitch,point,fines,strip);
 if(parts.length<2)return [runs];
 const sizes=parts.map(p=>p.length);
 for(const rib of ribs)if(rib){
  // Sequence bits identify the innermost surviving interval regardless
  // of traversal order. Reconstruct its narrow end inside the 2-cell
  // cutting allowance, then follow the wood nearest that attachment.
  let a=rib[0];
  for(const v of rib)if((v[10]&248)<(a[10]&248))a=v;
  const x=a[10]&1?a[3]-2:a[0]+2,y=a[10]&2?a[4]-2:a[1]+2,z=a[10]&4?a[5]-2:a[2]+2;
  let near=Infinity,slot=0;
  for(let j=0;j<parts.length;j++)for(let k=0;k<sizes[j];k++){
   const d=distance2(parts[j][k],x,y,z);
   if(d<near){near=d;slot=j;}
  }
  for(const v of rib)parts[slot].push(v);
 }
 return parts;
}
