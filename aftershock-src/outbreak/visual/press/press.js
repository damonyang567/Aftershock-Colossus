// Each piece keeps its original triangle count and shares the full palette.
import {cabinet,cabinetParts} from "./cabinet.js";
import {decode,expandInto} from "../cases/model.js";
export function pressStream(){
 const data=new Uint32Array(352778),bytes=new Uint8Array(data.buffer);
 const scratch=new Uint8Array(420516);
 for(const [count,stride,offset,source] of cabinet){
  expandInto(count,decode(source),stride,bytes,offset,scratch);
 }
 return data;
}
export function pressSize(d,compact,item){
 let end=0;
 for(let piece=0;piece<4;piece++){
  end+=cabinetParts[piece===0?Number(compact):piece+1][1];
  d[24+piece]=end;
 }
 d[20]=item?.shape.start??0;d[21]=item?.shape.count??0;d[22]=item?.prize??0;d[23]=0;
 return Math.ceil((end+d[21])/96);
}
