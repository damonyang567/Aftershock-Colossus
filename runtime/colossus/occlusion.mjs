// Skyline id 999999 is rendered but deliberately skipped by stage.grid.
// Build a conservative height field for the external camera only. It never
// turns scenic towers into damage targets or supports the player's feet.
import { perimeter } from './perimeter.mjs';
const openSky=()=>false;
const fields=new Map(),side=416,half=side/2;
// Register only the silhouette of a custom scene. The optical guard is
// deliberately separate from the avatar and physics broad phases.
export function setScenicOcclusion(map,guard){fields.set(map,guard);}
export function skylineFor(map){
  if(fields.has(map))return fields.get(map);
  if(map===103)return openSky;
  const top=new Uint8Array(side*side);
  const bucket=v=>Math.floor(v*.5)+half;
  for(const b of perimeter(map)){
    const h=Math.ceil(b[4]/80)+2;
    if(h<5)continue;
    const endX=Math.min(side-1,bucket(b[3]/80)),endZ=Math.min(side-1,bucket(b[5]/80));
    for(let z=Math.max(0,bucket(b[2]/80));z<=endZ;z++){
      for(let x=Math.max(0,bucket(b[0]/80));x<=endX;x++){
        const i=z*side+x;top[i]=Math.max(top[i],h);
      }
    }
  }
  const hit=(eye,ray,distance)=>{
    for(let l=0;l<distance;l+=1.35){
      const x=bucket(eye[0]+ray[0]*l),z=bucket(eye[2]+ray[2]*l);
      if(x>=0&&x<side&&z>=0&&z<side){
        const h=top[z*side+x];if(h&&h>eye[1]+ray[1]*l)return true;
      }
    }
    return false;
  };
  fields.set(map,hit);return hit;
}
