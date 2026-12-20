// Original parcelCase.js enamel sign and west/postModel.js geometry.
import {decode,expand} from '../cases/model.js';
import {postMeshes} from './postData.js';
import {postSigns} from './notices.js';
const cache=[];
export function parcelVertices(i){
 const part=postMeshes[i];
 return cache[i]??=expand(part.count,decode(part.source),part.bytes);
}
export function makeParcel(m){
 for(let i=0;i<2;i++){
  const a=parcelVertices(i);
  for(let j=0;j<a.length;j+=11)m.vertex(a[j]/8,a[j+1]/8,a[j+2]/8,
   a[j+3],a[j+4],a[j+5],a[j+6],a[j+7],a[j+8],a[j+9],a[j+10],i);
 }
}
function paintBadge(pen){
  // Screened enamel on a cast brass tablet. The lettering and maker's
  // rules weather together, but the counter and the offer are separate.
  pen.fillStyle='#887246';pen.fillRect(0,0,768,192);
  pen.fillStyle='#152f28';pen.fillRect(7,7,754,178);
  pen.fillStyle='#e6d8ad';pen.textAlign='center';
  pen.font='bold 112px Georgia, serif';pen.fillText('GALE POST',384,123,665);
  pen.fillStyle='#a9976a';
  for(const y of [25,160])pen.fillRect(37,y,694,3);
  for(let i=0;i<1200;i++){
    pen.fillStyle=i%3?'#60482420':'#edd3af22';
    pen.fillRect(767*(.5+.5*Math.sin(769.79*i)),192*(.5+.5*Math.cos(71.37*i)),i%7+1,1);
  }
}

export const badge=typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(1,1);
let printed;
export function paintSign(){
 if(!badge)return false;
 if(printed&&!printed.isContextLost?.())return true;
 try{
  badge.width=768;badge.height=192;
  const pen=badge.getContext('2d');
  if(!pen||pen.isContextLost?.())return false;
  paintBadge(pen);printed=pen;return true;
 }catch{return false}
}
export function parcelMesh(m){
 makeParcel(m);
 // Share one draw with the two original dispatch panels and seal leaves.
 for(const [id,f] of postSigns.entries()){
  const rgb=f.rgb,uv=f.uv;
  for(let i=0;i<(f.ix?.length??f.p.length/3);i++){
   const j=f.ix?f.ix[i]:i;
   m.vertex(f.p[3*j]/8,f.p[3*j+1]/8,f.p[3*j+2]/8,0,0,1,
    rgb?rgb[3*j]:uv[2*j],rgb?rgb[3*j+1]:uv[2*j+1],rgb?rgb[3*j+2]:0,0,0,id+2);
  }
 }
}
