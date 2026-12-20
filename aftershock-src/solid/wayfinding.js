// Names and map positions are shared by the two sides of the enamel
// sheet and by its original, independently breakable lettering.
import {writeRun} from './runs.js';
export const destinations={
 arcade:['EAST','ARCADE',-20.35],ferry:['EAST','FERRY',15.45],library:['CIVIC','LIBRARY',29.9],
 lofts:['WEST','LOFTS',-32.25],market:['HARBOR','MARKET',35.875],lyric:['LYRIC','THEATRE',44],
 sail:['SAIL','LOFT',40.3],copper:['COPPER','WORKS',48.56],king:['KING','STREET',0],
 plaza:['MERIDIAN','PLAZA',43.25],mews:['GARDEN','12-18',70.125],garden:['WINTER','GARDEN',86]
};
export const directories=[
 [53.875,-7.625,'East Arcade',['arcade','ferry','library']],
 [-38.25,-21,'West Lofts',['lofts','market','lyric']],
 [42.625,37.9,'Civic Library',['ferry','library','sail']],
 [-38.25,56,'Theatre Row',['market','lyric','garden']],
 [7.875,59.75,'Garden Market',['plaza','mews','garden']],
 [-67.625,-21.375,'West Avenue',['lofts','king','market']],
 [67.75,42,'East Avenue',['library','sail','copper']]
];

// A stamped plate replaces its raised copy only in the display list.
// Every run in the aiming grid, structural solver and cut journal stays
// untouched. Positive tags identify the carrier, negatives its relief.
// Match each side separately, down to finish, material and both ends.
export function notice(site,node,choose){
 const bank=site.dials??={fixed:new Map(),loose:new Map()};
 const saved=[],role=[],rows=new Map(),need=[];
 const model={print:true,rows,need};
 for(const a of node.peek()){
  const k=choose(a),key=(a[0]+32768)*4294967296+(a[1]+32768)*65536+a[2]+32768;
  if(!bank.loose.has(key))bank.loose.set(key,model);
  if(!k)continue;
  const id=Math.abs(k);
  need[id]=(need[id]||0)+1;
  rows.set(key,saved.length);role.push(k);writeRun(saved,saved.length,a);
 }
 model.saved=new Uint32Array(saved);model.role=new Int8Array(role);
 bank.fixed.set(node.id,model);
}
export function printFaces(p,{saved,role,rows,need}){
 const d=p.data,match=new Int8Array(p.n),left=need.slice(),seen=new Uint8Array(role.length);
 let lost=0;
 for(let i=0;i<p.n;i++){
  const j=4*i;
  if(d[j+1]<1073741824)continue;
  const key=(d[j]&65535)*4294967296+(d[j+1]&65535)*65536+(d[j+2]&65535);
  const k=rows.get(key);
  if(k===undefined||seen[k/4]||saved[k]!==d[j]||saved[k+1]!==d[j+1]||saved[k+2]!==d[j+2]||
     ((saved[k+3]^d[j+3])&0xffe000ff)!==0)continue;
  seen[k/4]=1;match[i]=role[k/4];left[Math.abs(match[i])]--;
 }
 // A hole, a scorched plate or an address torn from its mount must
 // expose the exact surviving stock. Do not reconnect separate bodies.
 for(const k of match)if(k<0&&!left[-k])lost++;
 if(!lost)return;
 const faces=new Uint32Array((p.n-lost)*4);
 for(let i=0,r=0;i<p.n;i++){
  const j=4*i,k=match[i];
  if(k<0&&!left[-k])continue;
  faces[r++]=d[j];faces[r++]=d[j+1];faces[r++]=d[j+2];
  // Use the reserved burn value 63 on the print copy only. The low
  // thirteen body bits still address the same unposed material space.
  faces[r++]=k>0&&!left[k]?57|(d[j+3]&0x1fff00)|((20+(k<=14?(k-1)%7:k-8))<<27)|(63<<21):d[j+3];
 }
 p.faces=faces;p.surface=-4;
}
