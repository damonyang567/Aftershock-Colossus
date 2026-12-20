import {linen} from "./cloth.js";

// A single draw for each hinge, axle or cloth. The pleated skirt has
// 7 rows of 24 moving points, while the buttons and painted jaws stay rigid.
export function form(m,part){
  const {xyz,rgb,ids,pleats}=linen(part===0?-1:1);
  const map=new Uint16Array(xyz.length/3);
  if(pleats)for(let i=0;i<pleats.length;i++)map[pleats[i].j]=1+168*part+i;
  for(const i of ids){
    const k=i*3;
    const a=1;
    m.vertex(xyz[k]*.25,xyz[k+1]*.25,xyz[k+2]*.25,
      rgb[k],rgb[k+1],rgb[k+2],a,map[i],part);
  }
}
